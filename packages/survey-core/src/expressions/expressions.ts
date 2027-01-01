import { HashTable, Helpers, createDate } from "../helpers";
import { FunctionFactory, getFunctionTextParams, isFunctionTextParam } from "../functionsfactory";
import { ProcessValue } from "../conditions/conditionProcessValue";
import { settings } from "../settings";
import { ISurveyRuntimeSettings, getRuntimeSetting } from "../survey-settings";
import { ExpressionErrorType, IExpressionError } from "./expressionError";

// Bug#12502: a variable that is the result of the expression - its root, or a branch of an iif that is itself
// the result - keeps a text that would convert to a number ("123456789" stays a text). Called once per parsed
// expression. Operators and function parameters are not result positions: "iif({c}, {x}, 0) + 1" adds numbers.
export function markResultVariables(op: Operand): void {
  if (op instanceof Variable) {
    op.setKeepsNumberText(true);
  } else if (op instanceof FunctionOperand && op.functionName === "iif") {
    const params = op.paramValues;
    for (let i = 1; i < params.length && i < 3; i++) {
      markResultVariables(params[i]);
    }
  }
}

export interface AsyncFunctionItem {
  operand?: FunctionOperand;
  parent?: AsyncFunctionItem;
  children?: Array<AsyncFunctionItem>;
}

// Hooks for Operand.toString. A hook that returns undefined or "" keeps the default text.
// operandToString is called first for every node and replaces the whole node, as the toString(func) callback does.
export interface IOperandToStringContext {
  operandToString?(op: Operand): string;
  variableToString?(op: Variable): string;
  // comparedWith is the variable on the other side of a comparison, for a const that is the comparison's direct
  // operand or an item of an array that is. Elsewhere (function parameters, arithmetic) it is undefined.
  constToString?(op: Const, comparedWith: Variable): string;
  operatorToString?(operatorName: string, op: Operand): string;
  skipRootBrackets?: boolean;
}

// Set by static blocks in Operand and ArrayOperand: a node renders its children through these. A static block can call
// the protected toStringCore (and ArrayOperand's private itemsToString) of another instance, so the traversal stays out
// of the public API. Its state (the root, the compared variable) is passed as arguments and never stored on the
// context, so one context object can be reused, also by a hook that renders another expression in the middle of a
// traversal.
let renderOperand: (op: Operand, context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable) => string;
let renderArrayItems: (op: ArrayOperand, context: IOperandToStringContext) => string;

const emptyToStringContext: IOperandToStringContext = {};
function toOperandToStringContext(func: ((op: Operand) => string) | IOperandToStringContext): IOperandToStringContext {
  if (!func) return emptyToStringContext;
  // the callback is called as a plain function, as before
  if (typeof func === "function") return { operandToString: (op: Operand) => func(op) };
  return func;
}
function operatorText(context: IOperandToStringContext, operatorName: string, op: Operand): string {
  const res = !!context.operatorToString ? context.operatorToString(operatorName, op) : undefined;
  return !!res ? res : OperandMaker.operatorToString(operatorName);
}

export abstract class Operand {
  private static counter = 1;
  private _id: number = Operand.counter ++;
  static {
    renderOperand = (op: Operand, context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string => {
      if (!!context.operandToString) {
        const res = context.operandToString(op);
        if (!!res) return res;
      }
      return op.toStringCore(context, isRoot, comparedWith);
    };
  }
  public get id(): number { return this._id; }
  public toString(func?: ((op: Operand) => string) | IOperandToStringContext): string {
    return renderOperand(this, toOperandToStringContext(func), true, undefined);
  }
  // Renders the node itself: the context's operandToString has already been asked and kept the default.
  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    return "";
  }
  public abstract getType(): string;
  public abstract evaluate(processValue?: ProcessValue): any;
  public abstract setVariables(variables: Array<string>): any;
  public hasFunction(noParamsOnly?: boolean): boolean {
    return false;
  }
  public hasAsyncFunction(): boolean { return false; }
  public addToAsyncList(list: Array<AsyncFunctionItem>): void {}
  public addOperandsToList(list: Array<Operand>): void {
    list.push(this);
    this.addChildrenToList(list);
  }
  public isEqual(op: Operand): boolean {
    return !!op && op.getType() === this.getType() && this.isContentEqual(op);
  }
  public isConstant(): boolean {
    return false;
  }
  // Validates the operand as the entire condition. The result of a condition built from constants only
  // is known upfront, a single boolean constant ("true"/"false") is the one meaningful case.
  public addConditionSemanticErrors(errors: Array<IExpressionError>): void {
    if (this.isConstant()) {
      if (!this.isBooleanConstant()) {
        this.addSemanticError(errors);
      }
    } else {
      this.addConditionErrors(errors);
    }
  }
  // Validates the operand as a part of a condition. Reports fragments whose result is known upfront:
  // a constant branch in and/or, a comparison of two constants and an operand compared with itself.
  // Function parameters are not inspected - a constant argument there can be intentional.
  public addConditionErrors(errors: Array<IExpressionError>): void {}
  protected abstract isContentEqual(op: Operand): boolean;
  protected areOperatorsEquals(op1: Operand, op2: Operand): boolean {
    return !op1 && !op2 || !!op1 && op1.isEqual(op2);
  }
  protected addChildrenToList(list: Array<Operand>): void {}
  protected isBooleanConstant(): boolean {
    return false;
  }
  protected isOperandConstant(op: Operand): boolean {
    // a null operand is the "null"/"undefined" literal
    return !op || op.isConstant();
  }
  protected addSemanticError(errors: Array<IExpressionError>): void {
    errors.push({ errorType: ExpressionErrorType.SemanticError });
  }
}

// The operators that compare a variable's text with a quoted literal. A negative operator is the
// exact negation of its positive counterpart.
const textCompareOperators: HashTable<"positive" | "negative"> = {
  equal: "positive", contains: "positive", anyof: "positive", allof: "positive",
  notequal: "negative", notcontains: "negative", noneof: "negative"
};

// The operator "const op {question}" turns into once the sides are swapped - a row names the question
// first - or undefined when no operator says the same thing that way. The swap is its own inverse, so a
// value-first row is written back with it too. Equality reads the same both ways and an ordering
// operator is mirrored. contains, notcontains and allof have no mirror, and
// anyof / noneof read an empty value differently on each side ("['a'] anyof {q1}" is true for an
// empty q1, "{q1} anyof ['a']" is false), so such a text stays text, as does any operator added to
// the language later. The swap keeps the meaning for strings, numbers, booleans, arrays and dates.
export function getSwappedOperator(operator: string): string {
  switch(operator) {
    case "equal":
    case "notequal":
      return operator;
    case "less":
      return "greater";
    case "greater":
      return "less";
    case "lessorequal":
      return "greaterorequal";
    case "greaterorequal":
      return "lessorequal";
    default:
      return undefined;
  }
}

export class BinaryOperand extends Operand {
  private consumer: Function;
  // Set for a comparison with a literal on the left: "'2026-12-30' >= {start}" is run as "{start} <= '2026-12-30'"
  // when {start} is a date, so the date is read with the precision of the literal in both orders
  private swappedConsumer: Function;
  private isArithmeticValue: boolean;
  private isTextCompare: boolean;
  private textVariable: Variable;
  constructor(
    private operatorName: string,
    private left: any = null,
    private right: any = null,
    isArithmeticOp: boolean = false
  ) {
    super();
    this.isArithmeticValue = isArithmeticOp;
    if (isArithmeticOp) {
      this.consumer = OperandMaker.binaryFunctions["arithmeticOp"](
        operatorName
      );
    } else {
      this.consumer = getBinaryOperatorFunc(operatorName);
    }

    if (this.consumer == null) {
      OperandMaker.throwInvalidOperatorError(operatorName);
    }
    this.isTextCompare = !isArithmeticOp && Object.prototype.hasOwnProperty.call(textCompareOperators, operatorName);
    if (this.isTextCompare) {
      this.textVariable = this.getTextVariable(this.left, this.right) || this.getTextVariable(this.right, this.left);
    }
    if (this.left instanceof Const && this.left.getType() === "const") {
      this.swappedConsumer = getBinaryOperatorFunc(getSwappedOperator(operatorName));
    }
  }
  // A variable compared with a quoted literal: its text is compared before the converted value.
  private getTextVariable(op: Operand, other: Operand): Variable {
    if (!(op instanceof Variable) || !other) return undefined;
    if (other instanceof ArrayOperand) {
      return other.values.some(val => this.isQuotedLiteral(val)) ? op : undefined;
    }
    return this.isQuotedLiteral(other) ? op : undefined;
  }
  private isQuotedLiteral(op: Operand): boolean {
    return op instanceof Const && op.getType() === "const" && op.isQuotedTextLiteral();
  }
  private get requireStrictCompare(): boolean {
    return this.getIsOperandRequireStrict(this.left) ||
    this.getIsOperandRequireStrict(this.right);
  }
  private getIsOperandRequireStrict(op: any): boolean {
    return !!op && op.requireStrictCompare;
  }
  public getType(): string {
    return "binary";
  }
  public get isArithmetic(): boolean {
    return this.isArithmeticValue;
  }
  public get isConjunction(): boolean {
    return this.operatorName == "or" || this.operatorName == "and";
  }
  public get conjunction(): string {
    return this.isConjunction ? this.operatorName : "";
  }
  public get operator(): string {
    return this.operatorName;
  }
  public get leftOperand() {
    return this.left;
  }
  public get rightOperand() {
    return this.right;
  }
  protected isContentEqual(op: Operand): boolean {
    const bOp = <BinaryOperand>op;
    return bOp.operator === this.operator &&
      this.areOperatorsEquals(this.left, bOp.left) &&
      this.areOperatorsEquals(this.right, bOp.right);
  }
  private evaluateParam(x: any, processValue?: ProcessValue): any {
    return x == null ? null : x.evaluate(processValue);
  }

  // The text a variable operand read as a number in its last evaluate; undefined otherwise
  private getNumericText(op: Operand, value: any): string | undefined {
    if (!this.isTextCompare || typeof value !== "number" || !(op instanceof Variable)) return undefined;
    return op.getTextBeforeConversion();
  }
  // A text, a variable's text read as a number or a boolean ("true"), or an array with a text item:
  // not an actual number (comparator.numericStringsAsText)
  private static isTextSide(op: Operand, value: any, numericText: string | undefined): boolean {
    if (numericText !== undefined || typeof value === "string") return true;
    if (op instanceof Variable && op.getTextBeforeConversion() !== undefined) return true;
    return Array.isArray(value) && value.some((item: any) => typeof item === "string");
  }
  // In an array compared with a restored text, a number item equal to the text's number is an actual number:
  // it becomes the text, so it still matches ("1,5" and [1.5, "x"]). A copy: the array may be the survey's data.
  private static numberItemsToText(value: any, num: number, text: string): any {
    if (!Array.isArray(value) || value.indexOf(num) < 0) return value;
    return value.map((item: any) => item === num ? text : item);
  }

  public evaluate(processValue?: ProcessValue): any {
    let left = this.evaluateParam(this.left, processValue);
    let leftText = this.textVariable === this.left ? this.textVariable.getTextBeforeConversion() : undefined;
    const leftNumericText = this.getNumericText(this.left, left);
    let right = this.evaluateParam(this.right, processValue);
    let rightText = this.textVariable === this.right ? this.textVariable.getTextBeforeConversion() : undefined;
    const rightNumericText = this.getNumericText(this.right, right);
    const strictCompare = this.requireStrictCompare;
    const runtimeSettings = processValue?.settings;
    if ((leftNumericText !== undefined || rightNumericText !== undefined) &&
      getRuntimeSetting(runtimeSettings, "comparator", "numericStringsAsText")) {
      // A variable's text read as a number goes back to the text when the other side is a text too, so the
      // operator compares texts (under the comparator's case and trim rules). Against an actual number
      // (a number literal, a numeric value) the converted value stays. Both sides are decided before either changes.
      const restoreLeft = leftNumericText !== undefined && BinaryOperand.isTextSide(this.right, right, rightNumericText);
      const restoreRight = rightNumericText !== undefined && BinaryOperand.isTextSide(this.left, left, leftNumericText);
      if (restoreLeft) {
        right = BinaryOperand.numberItemsToText(right, left, leftNumericText);
        left = leftNumericText;
        leftText = undefined;
      }
      if (restoreRight) {
        left = BinaryOperand.numberItemsToText(left, right, rightNumericText);
        right = rightNumericText;
        rightText = undefined;
      }
    }
    if (leftText !== undefined || rightText !== undefined) {
      // The variable's text was converted ("1,000" reads as 1), while a quoted literal never is.
      // Compare the text first: only when that comparison fails, compare the converted value.
      const textRes = this.consumer.call(this,
        leftText !== undefined ? leftText : left,
        rightText !== undefined ? rightText : right,
        strictCompare, runtimeSettings);
      const isPositive = textCompareOperators[this.operatorName] === "positive";
      if (textRes === isPositive) return textRes;
    }
    if (this.isArithmetic && !this.isConjunction) {
      // "({q} || 10) + 1": the "0" text an or returned (see below) is a number again
      left = BinaryOperand.zeroTextToNumber(this.left, left);
      right = BinaryOperand.zeroTextToNumber(this.right, right);
    }
    // "{q} || 'fallback'", "{q} or {r} = 0": a variable's text that converts to false or 0 ("false", "0") is an
    // entered value, like any other text, so the operator returns the text. Against true it stays a logical or.
    if (this.operatorName === "or" && right !== true) {
      let text = BinaryOperand.getFalsyText(this.left, left);
      if (text === undefined && !left) text = BinaryOperand.getFalsyText(this.right, right);
      if (text !== undefined) return text;
    }
    if (!!this.swappedConsumer && typeof left === "string" && right instanceof Date) {
      return this.swappedConsumer.call(this, right, left, strictCompare, runtimeSettings);
    }
    return this.consumer.call(this, left, right, strictCompare, runtimeSettings);
  }
  private static zeroTextToNumber(op: Operand, value: any): any {
    if (!(op instanceof BinaryOperand) || op.operatorName !== "or" || typeof value !== "string") return value;
    return Helpers.isNumber(value) && Helpers.getNumber(value) === 0 ? 0 : value;
  }
  // Read right after the operand's evaluate: the variable's value was a text before it became false or 0
  private static getFalsyText(op: Operand, value: any): string | undefined {
    if (!(op instanceof Variable)) return undefined;
    if (typeof value === "boolean" && !value || typeof value === "number" && value === 0) return op.getTextBeforeConversion();
    return undefined;
  }

  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    const opText = operatorText(context, this.operatorName, this);
    const isComparison = !this.isArithmetic && !this.isConjunction;
    const text = this.childToString(this.left, context, isComparison ? this.right : undefined) + " " + opText + " " +
      this.childToString(this.right, context, isComparison ? this.left : undefined);
    return isRoot && context.skipRootBrackets ? text : "(" + text + ")";
  }
  // other is the operand on the other side of a comparison: a variable there is what a const child is compared with
  private childToString(op: Operand, context: IOperandToStringContext, other: Operand): string {
    if (!op) return "";
    return renderOperand(op, context, false, !!other && other.getType() === "variable" ? <Variable>other : undefined);
  }

  public setVariables(variables: Array<string>) {
    if (this.left != null)this.left.setVariables(variables);
    if (this.right != null)this.right.setVariables(variables);
  }
  public hasFunction(noParamsOnly?: boolean): boolean {
    return (
      (!!this.left && this.left.hasFunction(noParamsOnly)) ||
      (!!this.right && this.right.hasFunction(noParamsOnly))
    );
  }
  protected addChildrenToList(list: Array<Operand>): void {
    if (!!this.left)this.left.addOperandsToList(list);
    if (!!this.right)this.right.addOperandsToList(list);
  }
  public hasAsyncFunction(): boolean {
    return (
      (!!this.left && this.left.hasAsyncFunction()) ||
      (!!this.right && this.right.hasAsyncFunction())
    );
  }
  public addToAsyncList(list: Array<AsyncFunctionItem>) {
    if (!!this.left)this.left.addToAsyncList(list);
    if (!!this.right)this.right.addToAsyncList(list);
  }
  public isConstant(): boolean {
    return this.isOperandConstant(this.left) && this.isOperandConstant(this.right);
  }
  public addConditionSemanticErrors(errors: Array<IExpressionError>): void {
    super.addConditionSemanticErrors(errors);
    // pure arithmetic at the root ({q1} + 1) never produces a boolean result
    if (this.isArithmetic && !this.isConjunction && !this.isConstant()) {
      this.addSemanticError(errors);
    }
  }
  public addConditionErrors(errors: Array<IExpressionError>): void {
    const left: Operand = this.left;
    const right: Operand = this.right;
    if (this.isConjunction) {
      [left, right].forEach((side: Operand) => {
        if (this.isOperandConstant(side)) {
          this.addSemanticError(errors);
        } else {
          side.addConditionErrors(errors);
        }
      });
    } else if (!this.isArithmetic) {
      if (this.isOperandConstant(left) && this.isOperandConstant(right)) {
        this.addSemanticError(errors);
      } else if (!!left && !!right && left.isEqual(right) && !left.hasFunction()) {
        this.addSemanticError(errors);
      } else {
        this.addOperandsConditionErrors(errors);
      }
    } else {
      this.addOperandsConditionErrors(errors);
    }
  }
  private addOperandsConditionErrors(errors: Array<IExpressionError>): void {
    if (!!this.left)this.left.addConditionErrors(errors);
    if (!!this.right)this.right.addConditionErrors(errors);
  }
}

export class UnaryOperand extends Operand {
  private consumer: Function;
  constructor(private expressionValue: Operand, private operatorName: string) {
    super();
    this.consumer = getUnaryOperatorFunc(operatorName);
    if (this.consumer == null) {
      OperandMaker.throwInvalidOperatorError(operatorName);
    }
  }
  public get operator(): string {
    return this.operatorName;
  }
  public get expression(): Operand {
    return this.expressionValue;
  }
  public getType(): string {
    return "unary";
  }
  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    const opName = operatorText(context, this.operator, this);
    // a null operand is the "null"/"undefined" literal
    const exp = !!this.expression ? renderOperand(this.expression, context, false, undefined) : "null";
    return this.isRigtOperator ? exp + " " + opName : opName + " " + exp;
  }
  private get isRigtOperator(): boolean {
    const st = this.operatorName.toLowerCase();
    return st === "notempty" || st === "empty";
  }
  protected isContentEqual(op: Operand): boolean {
    const uOp = <UnaryOperand>op;
    return uOp.operator == this.operator && this.areOperatorsEquals(this.expression, uOp.expression);
  }
  public hasFunction(noParamsOnly?: boolean): boolean {
    return !!this.expression && this.expression.hasFunction(noParamsOnly);
  }
  protected addChildrenToList(list: Array<Operand>): void {
    if (!!this.expression)this.expression.addOperandsToList(list);
  }
  public hasAsyncFunction(): boolean {
    return !!this.expression && this.expression.hasAsyncFunction();
  }
  public addToAsyncList(list: Array<AsyncFunctionItem>): void {
    if (!!this.expression)this.expression.addToAsyncList(list);
  }
  public evaluate(processValue?: ProcessValue): boolean {
    const value = this.expression == null ? null : this.expression.evaluate(processValue);
    return this.consumer.call(this, value);
  }
  public setVariables(variables: Array<string>) {
    if (!!this.expression)this.expression.setVariables(variables);
  }
  public isConstant(): boolean {
    return this.isOperandConstant(this.expression);
  }
  public addConditionErrors(errors: Array<IExpressionError>): void {
    if (this.isOperandConstant(this.expression)) {
      this.addSemanticError(errors);
    } else {
      this.expression.addConditionErrors(errors);
    }
  }
}

export class ArrayOperand extends Operand {
  constructor(public values: Array<Operand>) {
    super();
  }
  public getType(): string {
    return "array";
  }
  static {
    // Function parameters: the items without the brackets
    renderArrayItems = (op: ArrayOperand, context: IOperandToStringContext): string => {
      if (!!context.operandToString) {
        const res = context.operandToString(op);
        if (!!res) return res;
      }
      return op.itemsToString(context, undefined);
    };
  }
  public toString(func?: ((op: Operand) => string) | IOperandToStringContext, noBrackets?: boolean): string {
    return noBrackets ? renderArrayItems(this, toOperandToStringContext(func)) : super.toString(func);
  }
  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    return "[" + this.itemsToString(context, comparedWith) + "]";
  }
  private itemsToString(context: IOperandToStringContext, comparedWith: Variable): string {
    // a null item is the "null"/"undefined" literal; only a const item is compared with the variable
    return this.values
      .map((el: Operand) => el == null ? "null" : renderOperand(el, context, false, el.getType() === "const" ? comparedWith : undefined))
      .join(", ");
  }

  public evaluate(processValue?: ProcessValue): Array<any> {
    return this.values.map(function(el: Operand) {
      return el == null ? null : el.evaluate(processValue);
    });
  }

  public setVariables(variables: Array<string>) {
    this.values.forEach((el) => {
      if (!!el) el.setVariables(variables);
    });
  }

  public hasFunction(noParamsOnly?: boolean): boolean {
    return this.values.some((operand) => !!operand && operand.hasFunction(noParamsOnly));
  }
  protected addChildrenToList(list: Array<Operand>): void {
    this.values.forEach((el) => {
      if (!!el) el.addOperandsToList(list);
    });
  }
  public hasAsyncFunction(): boolean {
    return this.values.some((operand) => !!operand && operand.hasAsyncFunction());
  }
  public addToAsyncList(list: Array<AsyncFunctionItem>): void {
    this.values.forEach((operand) => {
      if (!!operand) operand.addToAsyncList(list);
    });
  }
  protected isContentEqual(op: Operand): boolean {
    const aOp = <ArrayOperand>op;
    if (aOp.values.length !== this.values.length) return false;
    for (var i = 0; i < this.values.length; i ++) {
      if (!this.areOperatorsEquals(aOp.values[i], this.values[i])) return false;
    }
    return true;
  }
  public isConstant(): boolean {
    return this.values.every((val: Operand) => this.isOperandConstant(val));
  }
  public addConditionErrors(errors: Array<IExpressionError>): void {
    this.values.forEach((val: Operand) => {
      if (!!val) {
        val.addConditionErrors(errors);
      }
    });
  }
}

export class Const extends Operand {
  constructor(private value: any) {
    super();
  }
  public getType(): string {
    return "const";
  }
  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    if (!!context.constToString) {
      const res = context.constToString(this, comparedWith);
      if (!!res) return res;
    }
    if (this.value === "") return "''";
    if (this.isQuotedTextLiteral()) {
      // The parser stores a string literal in single quotes with its escapes removed: put them back, so the text parses again.
      // Backslashes stay as is: the grammar has no "\\" escape, a backslash escapes only a following quote and is literal otherwise.
      // Escaping backslashes too would change the value parsed back ("a\b" -> "a\\b").
      return "'" + this.value.substring(1, this.value.length - 1).replace(/['"]/g, (quote: string) => "\\" + quote) + "'";
    }
    return this.value.toString();
  }
  public get correctValue(): any {
    return this.getCorrectValue(this.value);
  }
  public get requireStrictCompare(): boolean { return false; }
  public evaluate(): any {
    return this.getCorrectValue(this.value);
  }

  public setVariables(variables: Array<string>): void {}
  protected getCorrectValue(value: any, keepNumberText?: boolean): any {
    if (!value || typeof value != "string") return value;
    if (OperandMaker.isBooleanValue(value)) return value.toLowerCase() === "true";
    if (
      value.length > 1 &&
      this.isQuote(value[0]) &&
      this.isQuote(value[value.length - 1])
    )
      return value.substring(1, value.length - 1);
    if (Helpers.isNumber(value)) {
      if (keepNumberText) return value;
      if (value[0] === "0" && value.indexOf("0x") != 0) {
        const len = value.length;
        const hasPoint = len > 1 && (value[1] === "." || value[1] === ",");
        if (!hasPoint && len > 1 || hasPoint && len < 2) return value;
      }
      return Helpers.getNumber(value);
    }
    return value;
  }
  public isBoolean(): boolean {
    if (!this.value || typeof this.value != "string") return this.value === true || this.value === false;
    return OperandMaker.isBooleanValue(this.value);
  }
  public isConstant(): boolean {
    return true;
  }
  protected isBooleanConstant(): boolean {
    return this.isBoolean();
  }
  protected isContentEqual(op: Operand): boolean {
    const cOp = <Const>op;
    return cOp.value == this.value;
  }
  private isQuote(ch: string): boolean {
    return ch == "'" || ch == '"';
  }
  // A text literal in single quotes, as the parser stores it
  public isQuotedTextLiteral(): boolean {
    const val = this.value;
    return typeof val === "string" && val.length > 1 && val[0] === "'" && val[val.length - 1] === "'";
  }
}

export class Variable extends Const {
  public static get DisableConversionChar(): string { return settings.expressionDisableConversionChar; }
  public static set DisableConversionChar(val: string) { settings.expressionDisableConversionChar = val; }
  private valueInfo: any = {};
  private useValueAsItIs: boolean = false;
  private returnOriginalValue: boolean = false;
  // The text the last evaluate converted to another value (a number, a boolean, a text without its quotes);
  // undefined when the value was not a text or was returned as is.
  private textBeforeConversion: string | undefined;
  // Bug#12502. Set by the function on each run: the parameter is declared as a text, so the value is read as is.
  private readAsText: boolean = false;
  // Bug#12502. Set once per parsed expression: the variable is the result, so a number text stays a text.
  // A separate field: the iif that holds it clears readAsText on its branches on each run.
  private keepsNumberText: boolean = false;
  constructor(private variableName: string) {
    super(variableName);
    if (
      !!this.variableName &&
      this.variableName.length > 1 &&
      this.variableName[0] === Variable.DisableConversionChar
    ) {
      this.variableName = this.variableName.substring(1);
      this.useValueAsItIs = true;
    }
  }
  public get requireStrictCompare(): boolean {
    return this.valueInfo.strictCompare === true;
  }
  public getType(): string {
    return "variable";
  }
  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    if (!!context.variableToString) {
      const res = context.variableToString(this);
      if (!!res) return res;
    }
    var prefix = this.useValueAsItIs ? Variable.DisableConversionChar : "";
    return settings.expressionVariableDelimiters.start + prefix + this.variableName + settings.expressionVariableDelimiters.end;
  }
  public get variable(): string {
    return this.variableName;
  }
  // Requests the original (unfiltered) value from the process value context, bypassing the
  // default unwrapping applied to questions like a checkbox with valuePropertyName.
  public setReturnOriginalValue(val: boolean): void {
    this.returnOriginalValue = val;
  }
  // The text the last evaluate converted to another value; read it right after the evaluate.
  public getTextBeforeConversion(): string | undefined {
    return this.textBeforeConversion;
  }
  // Reads the value as is, as {#x} does. A function sets it on each run for a parameter declared as a text.
  public setReadAsText(val: boolean): void {
    this.readAsText = val;
  }
  // Keeps a text that would convert to a number. Set once per parsed expression for a variable that is the result.
  public setKeepsNumberText(val: boolean): void {
    this.keepsNumberText = val;
  }
  public evaluate(processValue?: ProcessValue): any {
    this.textBeforeConversion = undefined;
    this.valueInfo.name = this.variableName;
    this.valueInfo.isOriginalValue = this.returnOriginalValue;
    processValue.getValueInfo(this.valueInfo);
    if (!this.valueInfo.hasValue) {
      return this.returnJSONObject(this.variableName);
    }
    let val = this.valueInfo.value;
    if (this.valueInfo.onProcessValue) {
      val = this.valueInfo.onProcessValue(val);
    }
    const res = this.getCorrectValue(val);
    if (typeof val === "string" && res !== val) {
      this.textBeforeConversion = val;
    }
    return res;
  }
  public setVariables(variables: Array<string>) {
    variables.push(this.variableName);
  }
  public isConstant(): boolean {
    return false;
  }
  protected isBooleanConstant(): boolean {
    return false;
  }
  protected getCorrectValue(value: any): any {
    if (this.useValueAsItIs || this.readAsText) return value;
    return super.getCorrectValue(value, this.keepsNumberText);
  }
  protected isContentEqual(op: Operand): boolean {
    const vOp = <Variable>op;
    return vOp.variable == this.variable;
  }
  private returnJSONObject(name: string): any {
    if (!name || name.length < 2 || name.indexOf(":") < 1) return null;
    try {
      return JSON.parse("{" + name + "}");
    } catch{
      return null;
    }
  }
}

export class FunctionOperand extends Operand {
  constructor(private originalValue: string, private parameters: ArrayOperand) {
    super();
    if (Array.isArray(parameters) && parameters.length === 0) {
      this.parameters = new ArrayOperand([]);
    }
  }
  public getType(): string {
    return "function";
  }
  public get functionName(): string {
    return this.originalValue;
  }
  public get paramValues(): Array<Operand> {
    return this.parameters.values;
  }
  public evaluate(processValue?: ProcessValue): any {
    const asyncVal = this.getAsynValue(processValue);
    if (!!asyncVal) return asyncVal.value;
    return this.evaluateCore(processValue);
  }
  // The text parameters the variables were last set for; null before the first run.
  private textParamsKey: any = null;
  // Bug#12502: a variable in a parameter declared as a text reads its value as is. Looked up on each run, so a
  // function registered again with other parameters takes effect; the variables change only when it did.
  private markTextParams(): void {
    const textParams = getFunctionTextParams(this.functionName);
    if (textParams === this.textParamsKey) return;
    this.textParamsKey = textParams;
    const values = this.parameters.values;
    for (let i = 0; i < values.length; i++) {
      const op = values[i];
      if (op instanceof Variable) {
        op.setReadAsText(isFunctionTextParam(textParams, i));
      }
    }
  }
  private markOriginalValueParams(): void {
    const indexes = FunctionFactory.Instance.getOriginalValueParams(this.functionName);
    if (!Array.isArray(indexes) || indexes.length === 0) return;
    const values = this.parameters.values;
    for (let i = 0; i < indexes.length; i++) {
      const operand: any = values[indexes[i]];
      if (operand && typeof operand.setReturnOriginalValue === "function") {
        operand.setReturnOriginalValue(true);
      }
    }
  }
  private evaluateCore(processValue?: ProcessValue): any {
    let properties = processValue.properties;
    this.markOriginalValueParams();
    this.markTextParams();
    const parameters = this.parameters.evaluate(processValue);
    if (this.isAsyncFunction()) {
      const id = this.id;
      const asyncValues = processValue.asyncValues;
      const onComplete = processValue.onCompleteAsyncFunc;
      if (!!asyncValues && !!onComplete) {
        const item = this;
        properties = Helpers.createCopy(processValue.properties);
        properties.returnResult = (result: any) => {
          asyncValues[id] = { value: result };
          onComplete(item);
        };
      }
    }
    const res = FunctionFactory.Instance.run(this.functionName, parameters, properties, this.parameters.values, processValue.context);
    if (res instanceof Promise) {
      res.then((value) => {
        properties.returnResult(value);
      });
      return undefined;
    }
    return res;
  }
  protected toStringCore(context: IOperandToStringContext, isRoot: boolean, comparedWith: Variable): string {
    return this.originalValue + "(" + renderArrayItems(this.parameters, context) + ")";
  }
  public setVariables(variables: Array<string>): void {
    this.parameters.setVariables(variables);
  }
  public isReady(proccessValue: ProcessValue): boolean {
    return !!this.getAsynValue(proccessValue);
  }
  protected addChildrenToList(list: Array<Operand>): void {
    this.parameters.addOperandsToList(list);
  }
  private getAsynValue(proccessValue: ProcessValue): any {
    return proccessValue.asyncValues[this.id];
  }
  public hasFunction(noParamsOnly?: boolean): boolean {
    if (noParamsOnly === true) {
      if (this.paramValues.length === 0) return true;
      const paramVars: string[] = [];
      this.parameters.setVariables(paramVars);
      if (paramVars.length === 0) return true;
      // A function with constant parameters nested in another call ("iif({a} = 1, readQ('src'), 0)")
      // may read any value, so no changed key tells its result changed: the whole expression must run
      return this.parameters.hasFunction(true);
    }
    return true;
  }
  public hasAsyncFunction(): boolean {
    return this.isAsyncFunction() || this.parameters.hasAsyncFunction();
  }
  private isAsyncFunction(): boolean {
    return FunctionFactory.Instance.isAsyncFunction(this.originalValue);
  }
  public addToAsyncList(list: Array<AsyncFunctionItem>): void {
    let item: AsyncFunctionItem = undefined;
    if (this.isAsyncFunction()) {
      item = { operand: this };
    }
    if (this.parameters.hasAsyncFunction()) {
      const children = new Array<AsyncFunctionItem>();
      this.parameters.addToAsyncList(children);
      children.forEach(child => child.parent = item);
      if (!item) {
        item = {};
      }
      item.children = children;
    }
    if (item) {
      list.push(item);
    }
  }
  protected isContentEqual(op: Operand): boolean {
    const fOp = <FunctionOperand>op;
    return fOp.originalValue == this.originalValue && this.areOperatorsEquals(fOp.parameters, this.parameters);
  }
}

export class OperandMaker {
  static throwInvalidOperatorError(op: string): void {
    throw new Error("Invalid operator: '" + op + "'");
  }

  static toOperandString(value: any): any {
    if (
      !!value &&
      !Helpers.isNumber(value) &&
      !OperandMaker.isBooleanValue(value)
    )
      value = "'" + value + "'";
    return value;
  }
  // Takes any value, not only a string: a legacy trigger may carry a real boolean
  // in its "value", and quoting it would change the expression it runs.
  static isBooleanValue(value: any): boolean {
    if (typeof value === "boolean") return true;
    if (typeof value !== "string") return false;
    const lower = value.toLowerCase();
    return lower === "true" || lower === "false";
  }

  static unaryFunctions: HashTable<Function> = {
    empty: function(value: any): boolean {
      return Helpers.isValueEmpty(value);
    },
    notempty: function(value: any): boolean {
      return !OperandMaker.unaryFunctions.empty(value);
    },
    negate: function(value: boolean): boolean {
      return !value;
    },
  };

  static binaryFunctions: HashTable<Function> = {
    arithmeticOp(operatorName: string) {
      const convertForArithmeticOp = (val: any, second: any): any => {
        if (!Helpers.isValueEmpty(val)) return val;
        if (typeof second === "number") return 0;
        if (typeof val === "string") return val;
        if (typeof second === "string") return "";
        if (Array.isArray(second)) return [];
        return 0;
      };
      return function(a: any, b: any): any {
        a = convertForArithmeticOp(a, b);
        b = convertForArithmeticOp(b, a);
        let consumer = getBinaryOperatorFunc(operatorName);
        return consumer == null ? null : consumer.call(this, a, b);
      };
    },
    and: function(a: boolean, b: boolean): boolean {
      return a && b;
    },
    or: function(a: boolean, b: boolean): boolean {
      return a || b;
    },
    plus: function(a: any, b: any): any {
      return Helpers.sumAnyValues(a, b);
    },
    minus: function(a: number, b: number): number {
      return Helpers.correctAfterPlusMinis(a, b, a - b);
    },
    mul: function(a: number, b: number): number {
      return Helpers.correctAfterMultiple(a, b, a * b);
    },
    div: function(a: number, b: number): number {
      if (!b) return null;
      return a / b;
    },
    mod: function(a: number, b: number): number {
      if (!b) return null;
      return a % b;
    },
    power: function(a: number, b: number): number {
      return Math.pow(a, b);
    },
    greater: function(left: any, right: any): boolean {
      if (left == null || right == null) return false;
      [left, right] = OperandMaker.convertOperandsForDateCompare(left, right);
      return left > right;
    },
    less: function(left: any, right: any): boolean {
      if (left == null || right == null) return false;
      [left, right] = OperandMaker.convertOperandsForDateCompare(left, right);
      return left < right;
    },
    // A comparing operator takes the run's survey settings as the 4th argument (undefined: the global settings)
    greaterorequal: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      if (OperandMaker.binaryFunctions.equal(left, right, undefined, runtimeSettings)) return true;
      return OperandMaker.binaryFunctions.greater(left, right);
    },
    lessorequal: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      if (OperandMaker.binaryFunctions.equal(left, right, undefined, runtimeSettings)) return true;
      return OperandMaker.binaryFunctions.less(left, right);
    },
    equal: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      [left, right] = OperandMaker.convertOperandsForDateCompare(left, right);
      return OperandMaker.isTwoValueEquals(left, right, strictCompare !== true, runtimeSettings);
    },
    notequal: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      return !OperandMaker.binaryFunctions.equal(left, right, strictCompare, runtimeSettings);
    },
    contains: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      return OperandMaker.binaryFunctions.containsCore(left, right, true, runtimeSettings);
    },
    notcontains: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      if (!left && !Helpers.isValueEmpty(right)) return true;
      return OperandMaker.binaryFunctions.containsCore(left, right, false, runtimeSettings);
    },
    anyof: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      if (Helpers.isValueEmpty(left) && Helpers.isValueEmpty(right))
        return true;
      if (
        Helpers.isValueEmpty(left) ||
        (!Array.isArray(left) && left.length === 0)
      )
        return false;
      if (Helpers.isValueEmpty(right)) return true;
      if (!Array.isArray(left))
        return OperandMaker.binaryFunctions.contains(right, left, undefined, runtimeSettings);
      if (!Array.isArray(right))
        return OperandMaker.binaryFunctions.contains(left, right, undefined, runtimeSettings);
      for (var i = 0; i < right.length; i++) {
        if (OperandMaker.binaryFunctions.contains(left, right[i], undefined, runtimeSettings)) return true;
      }
      return false;
    },
    noneof: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      return !OperandMaker.binaryFunctions.anyof(left, right, undefined, runtimeSettings);
    },
    allof: function(left: any, right: any, strictCompare?: boolean, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      if (!left && !Helpers.isValueEmpty(right)) return false;
      if (!Array.isArray(right))
        return OperandMaker.binaryFunctions.contains(left, right, undefined, runtimeSettings);
      for (var i = 0; i < right.length; i++) {
        if (!OperandMaker.binaryFunctions.contains(left, right[i], undefined, runtimeSettings))
          return false;
      }
      return true;
    },
    containsCore: function(left: any, right: any, isContains: any, runtimeSettings?: ISurveyRuntimeSettings): boolean {
      if (Array.isArray(left) && !left.length) return !isContains;
      if (!left && left !== 0 && left !== false) return false;
      if (!left.length) {
        left = left.toString();
      }
      if (typeof left === "string" || left instanceof String) {
        if (!right) return false;
        right = right.toString();
        if (!getRuntimeSetting(runtimeSettings, "comparator", "caseSensitive")) {
          left = left.toLowerCase();
          right = right.toLowerCase();
        }
        var found = left.indexOf(right) > -1;
        return isContains ? found : !found;
      }
      var rightArray = Array.isArray(right) ? right : [right];
      for (var rIndex = 0; rIndex < rightArray.length; rIndex++) {
        var i = 0;
        right = rightArray[rIndex];
        for (; i < left.length; i++) {
          if (OperandMaker.isTwoValueEquals(left[i], right, true, runtimeSettings)) break;
        }
        if (i == left.length) return !isContains;
      }
      return isContains;
    },
  };

  static isTwoValueEquals(x: any, y: any, ignoreOrder: boolean = true, runtimeSettings?: ISurveyRuntimeSettings): boolean {
    if (x === "undefined") x = undefined;
    if (y === "undefined") y = undefined;
    return Helpers.checkIfValuesEqual(x, y, { ignoreOrder: ignoreOrder, settings: runtimeSettings });
  }
  static operatorToString(operatorName: string): string {
    let opStr = OperandMaker.signs[operatorName];
    return opStr == null ? operatorName : opStr;
  }
  // convertValForDateCompare trims a date in place, so it gets copies: an operand can be a stored value
  private static convertOperandsForDateCompare(left: any, right: any): Array<any> {
    if (left instanceof Date && typeof right === "string") {
      const date = OperandMaker.convertValForDateCompare(new Date(left.getTime()), right);
      // A date at midnight is the whole day. A date that only becomes midnight without its seconds is not
      const origin = OperandMaker.getTimeInText(right) ? new Date(left.getTime()) : date;
      return [date, OperandMaker.convertValForDateCompare(right, origin)];
    }
    // A question with a date string keeps the time of the date on the right: "{date} < currentDate()"
    if (right instanceof Date && typeof left === "string") {
      right = new Date(right.getTime());
      left = OperandMaker.convertValForDateCompare(left, right);
    }
    return [left, right];
  }
  // "9:35" or "9:35:20" (the seconds are the first group); null for a text that is a date only
  private static getTimeInText(text: string): RegExpMatchArray {
    return text.match(/\d{1,2}:\d{2}(:\d{2})?/);
  }
  // createDate reads such a text as UTC midnight
  private static isUtcDay(text: string): boolean {
    return settings.storeUtcDates && /^\d{4}-\d{2}-\d{2}$/.test(text);
  }
  static convertValForDateCompare(val: any, second: any): any {
    if (second instanceof Date && typeof val === "string") {
      const res = createDate("expression-operand", val);
      second.setMilliseconds(0);
      if (OperandMaker.isUtcDay(val) || second.getHours() > 0 || second.getMinutes() > 0 || second.getSeconds() > 0) return res;
      res.setHours(0, 0, 0);
      return res;
    }
    if (typeof second === "string" && val instanceof Date) {
      const time = OperandMaker.getTimeInText(second);
      if (OperandMaker.isUtcDay(second)) {
        val.setUTCHours(0, 0, 0, 0);
      } else if (!time) {
        val.setHours(0, 0, 0, 0);
      } else if (!time[1]) {
        val.setSeconds(0, 0);
      }
    }
    return val;
  }
  static signs: HashTable<string> = {
    less: "<",
    lessorequal: "<=",
    greater: ">",
    greaterorequal: ">=",
    equal: "==",
    notequal: "!=",
    plus: "+",
    minus: "-",
    mul: "*",
    div: "/",
    and: "and",
    or: "or",
    power: "^",
    mod: "%",
    negate: "!",
  };
}

// binaryFunctions carries two internal helpers next to the operators themselves:
// "arithmeticOp" builds an operator function, "containsCore" is shared by
// contains/notcontains. Neither is a condition operator and neither is reachable
// through the functions below.
const internalBinaryFunctionNames = ["arithmeticOp", "containsCore"];

// The operators the grammar parses as arithmetic (grammar.pegjs builds these with
// isArithmeticOp = true, see BinaryOperand). They run through the "arithmeticOp"
// wrapper, which normalizes empty operands before applying the function - calling
// the raw function instead would silently disagree with the runtime.
const arithmeticOperatorNames = ["and", "or", "plus", "minus", "mul", "div", "mod", "power"];

function getBinaryOperatorFunc(operatorName: string): Function {
  if (!operatorName || typeof operatorName !== "string") return undefined;
  if (internalBinaryFunctionNames.indexOf(operatorName) > -1) return undefined;
  // binaryFunctions is an object literal, so an operator name taken from JSON must
  // not resolve through Object.prototype ("constructor", ...)
  if (!Object.prototype.hasOwnProperty.call(OperandMaker.binaryFunctions, operatorName)) return undefined;
  const res = OperandMaker.binaryFunctions[operatorName];
  return typeof res === "function" ? res : undefined;
}

function getUnaryOperatorFunc(operatorName: string): Function {
  if (!operatorName || typeof operatorName !== "string") return undefined;
  if (!Object.prototype.hasOwnProperty.call(OperandMaker.unaryFunctions, operatorName)) return undefined;
  const res = OperandMaker.unaryFunctions[operatorName];
  return typeof res === "function" ? res : undefined;
}

// Applies a condition operator exactly as the expression runtime does, without
// building an expression. Arithmetic operators return their computed value, the
// rest return a boolean. Throws on an unknown operator, like BinaryOperand does.
export function runBinaryOperator(operatorName: string, left: any, right: any): any {
  const func = getBinaryOperatorFunc(operatorName);
  if (!func) {
    OperandMaker.throwInvalidOperatorError(operatorName);
  }
  if (arithmeticOperatorNames.indexOf(operatorName) > -1) {
    return OperandMaker.binaryFunctions.arithmeticOp(operatorName)(left, right);
  }
  return func(left, right);
}