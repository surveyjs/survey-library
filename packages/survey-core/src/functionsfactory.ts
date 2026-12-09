import { HashTable, Helpers, createDate } from "./helpers";
import { settings } from "./settings";
import { ConsoleWarnings } from "./console-warnings";
import { getQuestionErrorText } from "./expressions/expressionError";
import { ConditionRunner } from "./conditions/conditionRunner";
import { IValueGetterContext, IValueGetterItem, ValueGetter, VariableGetterContext, parseValuePath } from "./conditions/conditionProcessValue";
import type { ExpressionRunner } from "./expressions/expressionRunner";
import { findQuestionFromData } from "./nested-data/name-scope";

// A function registered without resultDependsOn, or with "elements", may read element state
export function canFunctionReadElements(name: string): boolean {
  const dependsOn = FunctionFactory.Instance.getResultDependsOn(name);
  return dependsOn !== "parameters" && dependsOn !== "survey";
}
// The expression calls a registered, non-async function that may read element state (a matrix row's
// isVisible). The survey runs such an expression once more when a visibility changed in its conditions
// pass (Bug#12284, Bug#12316). An unknown function is left out, it only warns, and so is an async one:
// a second run sends a second request.
export function isExpressionReadingElements(runner: ExpressionRunner): boolean {
  if (!runner.hasFunction() || runner.isAsync) return false;
  const functionNames = runner.getFunctionNames();
  if (!functionNames) return false;
  for (let i = 0; i < functionNames.length; i++) {
    const name = functionNames[i];
    if (FunctionFactory.Instance.hasFunction(name) && canFunctionReadElements(name)) return true;
  }
  return false;
}

export interface IFunctionCachedResult {
  result: any;
}
// The parameters declared exactly "string" (Bug#12502): a variable there gets the text it read, not the number
// or boolean the text converts to. A rest parameter declared "string" covers every value from restFrom on.
interface IFunctionTextParams {
  indexes: Array<number>;
  restFrom: number;
}
function createTextParams(parameters: Array<IFunctionParameter>): IFunctionTextParams | undefined {
  if (!Array.isArray(parameters)) return undefined;
  const res: IFunctionTextParams = { indexes: [], restFrom: -1 };
  for (let i = 0; i < parameters.length; i++) {
    if (parameters[i]?.type !== "string") continue;
    if (parameters[i].isRest) {
      res.restFrom = i;
    } else {
      res.indexes.push(i);
    }
  }
  return res.indexes.length > 0 || res.restFrom > -1 ? res : undefined;
}
export function isFunctionTextParam(textParams: IFunctionTextParams | undefined, index: number): boolean {
  if (!textParams) return false;
  return textParams.indexes.indexOf(index) > -1 || textParams.restFrom > -1 && index >= textParams.restFrom;
}
let getTextParams: (factory: FunctionFactory, name: string) => IFunctionTextParams | undefined;
// Not exported from the entries. A new object on every register, so a caller can compare it with the one it
// read before to know that the registration changed.
export function getFunctionTextParams(name: string): IFunctionTextParams | undefined {
  return getTextParams(FunctionFactory.Instance, name);
}

interface IFunctionInfo {
  func: (params: any[], originalParams: any[]) => any;
  name: string;
  isAsync: boolean;
  useCache: boolean;
  originalValueParams?: Array<number>;
  textParams?: IFunctionTextParams;
  description?: string;
  parameters?: Array<IFunctionParameter>;
  returnType?: string;
  resultDependsOn?: "parameters" | "survey" | "elements";
  isObsolete?: boolean;
}
interface IFunctionCachedSurveyValue {
  name: string;
  value: any;
  isVariable: boolean;
}
interface IFunctionCachedObjectValue {
  obj: any;
  name: string;
  value: any;
}
interface IFunctionCachedInfo {
  parameters: any[];
  surveyValues: IFunctionCachedSurveyValue[];
  objectValues: IFunctionCachedObjectValue[];
  result: any;
}
export class FunctionFactory {
  public static Instance: FunctionFactory = new FunctionFactory();
  private functionHash: HashTable<IFunctionInfo> = {};
  private functionCache: HashTable<Array<IFunctionCachedInfo>> = {};
  static {
    getTextParams = (factory: FunctionFactory, name: string): IFunctionTextParams | undefined => factory.functionHash[name]?.textParams;
  }

  public register(info: IFunctionRegistration): void;
  public register(name: string, func: (params: any[], originalParams?: any[]) => any, isAsync?: boolean, useCache?: boolean): void;
  public register(nameOrInfo: string | IFunctionRegistration, func?: (params: any[], originalParams?: any[]) => any, isAsync?: boolean, useCache?: boolean): void {
    const info: IFunctionRegistration = typeof nameOrInfo === "object" ? nameOrInfo : { name: nameOrInfo, func: func!, isAsync: isAsync, useCache: useCache };
    let useCacheValue = info.useCache;
    if (info.isAsync && useCacheValue === undefined) {
      useCacheValue = true;
    }
    this.clearCache(info.name);
    this.functionHash[info.name] = {
      name: info.name, func: info.func, isAsync: !!info.isAsync, useCache: !!useCacheValue, originalValueParams: info.originalValueParams,
      description: info.description, parameters: info.parameters, returnType: info.returnType,
      resultDependsOn: info.resultDependsOn, textParams: createTextParams(info.parameters), isObsolete: info.isObsolete,
    };
  }
  // Returns the indexes of the parameters that must receive the original (unfiltered) value.
  public getOriginalValueParams(name: string): Array<number> {
    const funcInfo = this.functionHash[name];
    return !!funcInfo && Array.isArray(funcInfo.originalValueParams) ? funcInfo.originalValueParams : [];
  }
  public unregister(name: string): void {
    delete this.functionHash[name];
  }
  public hasFunction(name: string): boolean {
    return !!this.functionHash[name];
  }
  public isAsyncFunction(name: string): boolean {
    const funcInfo = this.functionHash[name];
    return !!funcInfo && funcInfo.isAsync;
  }
  public getResultDependsOn(name: string): "parameters" | "survey" | "elements" {
    const funcInfo = this.functionHash[name];
    return !!funcInfo ? funcInfo.resultDependsOn : undefined;
  }
  public clear(): void {
    this.functionHash = {};
    this.clearCache();
  }
  public clearCache(functionName?: string): void {
    if (functionName) {
      delete this.functionCache[functionName];
    } else {
      this.functionCache = {};
    }
  }
  public getAll(): Array<string> {
    var result = [];
    for (var key in this.functionHash) {
      result.push(key);
    }
    return result.sort();
  }
  public getRegistrations(): Array<IFunctionRegistration> {
    return this.getAll().map((name: string): IFunctionRegistration => {
      const info = this.functionHash[name];
      const res: IFunctionRegistration = {
        name: info.name, func: info.func, isAsync: info.isAsync, useCache: info.useCache,
      };
      if (Array.isArray(info.originalValueParams)) {
        res.originalValueParams = info.originalValueParams.slice();
      }
      if (info.description !== undefined) res.description = info.description;
      if (Array.isArray(info.parameters)) res.parameters = info.parameters.map(param => ({ ...param }));
      if (info.returnType !== undefined) res.returnType = info.returnType;
      if (info.resultDependsOn !== undefined) res.resultDependsOn = info.resultDependsOn;
      if (info.isObsolete) res.isObsolete = true;
      return res;
    });
  }
  // expressionContext: the values the expression runs on (the survey's, a panel's or row's, or those
  // passed to runValues); the function reads it as this.expressionContext.
  public run(name: string, params: any[], properties: HashTable<any>, originalParams: any[], expressionContext?: IValueGetterContext): any {
    if (!properties) {
      properties = {};
    }
    const funcInfo = this.functionHash[name];
    if (!funcInfo) {
      ConsoleWarnings.warn(this.getUnknownFunctionErrorText(name, properties));
      return null;
    }
    const cachedRes = this.getCachedValue(funcInfo, params, properties.survey);
    if (cachedRes) {
      const res = cachedRes.result;
      if (!!properties.returnResult) {
        properties.returnResult(res);
      }
      return res;
    }
    const classRunner = { func: funcInfo.func };
    for (var key in properties) {
      if (key === "returnResult" && funcInfo.useCache) {
        const self = this;
        classRunner[key] = (res: any) => {
          self.addToCache(funcInfo, params, properties, res);
          properties.returnResult(res);
        };
      } else {
        (<any>classRunner)[key] = properties[key];
      }
    }
    if (!!expressionContext) {
      (<any>classRunner).expressionContext = expressionContext;
    }
    this.surveyCachedValues = funcInfo.useCache ? [] : undefined;
    this.objsCachedValues = funcInfo.useCache ? [] : undefined;
    const res = classRunner.func(params, originalParams);
    properties.surveyCachedValues = this.surveyCachedValues;
    properties.objsCachedValues = this.objsCachedValues;
    this.surveyCachedValues = undefined;
    this.objsCachedValues = undefined;
    if (!funcInfo.isAsync) {
      this.addToCache(funcInfo, params, properties, res);
    }
    return res;
  }
  public addSurveyCachedValue(name: string, value: any, isVariable?: boolean): void {
    if (!this.surveyCachedValues) return;
    this.surveyCachedValues.push({ name, value, isVariable: !!isVariable });
  }
  public addObjectCachedValue(obj: any, name: string, value: any): void {
    if (!this.objsCachedValues) return;
    if (!this.isSurveyObjectValue(value)) {
      this.objsCachedValues.push({ obj, name, value });
    }
  }
  private isSurveyObjectValue(value: any): boolean {
    const checkedValue = Array.isArray(value) && value.length > 0 ? value[0] : value;
    return !!checkedValue && typeof checkedValue === "object" && typeof checkedValue.getType === "function";
  }
  private surveyCachedValues: IFunctionCachedSurveyValue[];
  private objsCachedValues: IFunctionCachedObjectValue[];
  private addToCache(funcInfo: IFunctionInfo, params: any[], properties: HashTable<any>, result: any): void {
    if (!funcInfo.useCache) return;
    const surveyValues = properties.surveyCachedValues;
    const objectValues = properties.objsCachedValues;
    if (!Array.isArray(surveyValues) || !Array.isArray(objectValues)) return;
    if (params.length === 0 && surveyValues.length === 0 && objectValues.length === 0) return;
    let cachedList = this.functionCache[funcInfo.name];
    if (!Array.isArray(cachedList)) {
      cachedList = [];
      this.functionCache[funcInfo.name] = cachedList;
    }
    cachedList.push({ parameters: params, result: result, surveyValues: surveyValues, objectValues: objectValues });
  }
  private getCachedValue(funcInfo: IFunctionInfo, params: any[], survey: any): IFunctionCachedResult | undefined {
    if (funcInfo && !funcInfo.useCache) return undefined;
    const cachedList = this.functionCache[funcInfo.name];
    if (!Array.isArray(cachedList)) return undefined;
    for (let i = cachedList.length - 1; i >= 0; i--) {
      const item = cachedList[i];
      if (this.hasDisposedObj(item.objectValues)) {
        cachedList.splice(i, 1);
        continue;
      }
      if (this.isCachedItemValid(item, params, survey)) {
        return { result: item.result };
      }
    }
    return undefined;
  }
  private isCachedItemValid(item: IFunctionCachedInfo, params: any[], survey: any): boolean {
    if (!Helpers.isTwoValueEquals(item.parameters, params)) return false;
    const sValues = item.surveyValues;
    if (Array.isArray(sValues) && sValues.length > 0) {
      if (!survey) return false;
      for (let i = 0; i < sValues.length; i++) {
        const item = sValues[i];
        const name = item.name;
        const value = item.value;
        const newValue = item.isVariable ? survey.getVariable(name) : survey.getValue(name);
        if (!Helpers.isTwoValueEquals(newValue, value)) return false;
      }
    }
    const objsValues = item.objectValues;
    if (Array.isArray(objsValues) && objsValues.length > 0) {
      for (let i = 0; i < objsValues.length; i++) {
        const item = objsValues[i];
        const obj = item.obj;
        const name = item.name;
        const newValue = obj.getPropertyValueWithoutDefault(name);
        if (!Helpers.isTwoValueEquals(newValue, item.value) &&
          (item.value !== undefined || newValue !== obj.getDefaultPropertyValue(name))) return false;
      }
    }
    return true;
  }
  private hasDisposedObj(objectValues: IFunctionCachedObjectValue[]): boolean {
    if (!Array.isArray(objectValues)) return false;
    for (let i = 0; i < objectValues.length; i++) {
      const obj = objectValues[i].obj;
      if (obj.isDisposed === true) return true;
    }
    return false;
  }
  private getUnknownFunctionErrorText(name: string, properties: HashTable<any>): string {
    return "Unknown function name: '" + name + "'." + getQuestionErrorText(properties);
  }
}
export interface IFunctionRegistration {
  name: string;
  func: (params: any[], originalParams: any[]) => any;
  isAsync?: boolean;
  useCache?: boolean;
  // Indexes of the parameters that must receive the original (unfiltered) value instead of the
  // default unwrapped value - e.g. the *InArray functions operate on the array of objects.
  originalValueParams?: Array<number>;
  // What the function does, its parameters and the type it returns, for tools that explain expressions
  // or write them - documentation, an AI assistant in Survey Creator. Types are "number", "string",
  // "boolean", "date", "array", "condition" (an expression evaluated as a filter), "any", or several
  // joined by "|". The runtime reads one thing: a variable in a parameter declared exactly "string"
  // gets the text it read, not a number or boolean ("123" stays "123").
  description?: string;
  parameters?: Array<IFunctionParameter>;
  returnType?: string;
  // What the result depends on besides the code of the function: "parameters" - its arguments only;
  // "survey" - also survey state that a conditions pass does not change unless a value changes (the
  // clock, the display mode, a comment); "elements" - also element state that the conditions of the
  // same pass change (visibility, readiness, visible choices, display texts). Not set means unknown,
  // and it is treated as "elements".
  resultDependsOn?: "parameters" | "survey" | "elements";
  // The function is kept for the expressions that already call it, and it runs as before; a newer
  // function or syntax replaces it. Tools that offer functions to write new expressions with leave it out:
  // Survey Creator's expression editor does not list it.
  isObsolete?: boolean;
}
export interface IFunctionParameter {
  name: string;
  type?: string;
  optional?: boolean;
  // the parameter takes any number of values: sum(1, 2, 3)
  isRest?: boolean;
  description?: string;
}
export function registerFunction(info: IFunctionRegistration): void {
  FunctionFactory.Instance.register(info);
}

function getParamsAsArray(value: any, arr: any[]) {
  if (value === undefined || value === null) return;
  if (Array.isArray(value)) {
    for (var i = 0; i < value.length; i++) {
      getParamsAsArray(value[i], arr);
    }
  } else {
    if (Helpers.isNumber(value)) {
      value = Helpers.getNumber(value);
    }
    arr.push(value);
  }
}

function sum(params: any[]): any {
  var arr: any[] = [];
  getParamsAsArray(params, arr);
  var res = 0;
  for (var i = 0; i < arr.length; i++) {
    res = Helpers.correctAfterPlusMinis(res, arr[i], res + arr[i]);
  }
  return res;
}
FunctionFactory.Instance.register({
  name: "sum", func: sum,
  description: "Adds numbers from individual arguments and arrays, including nested arrays.",
  parameters: [
    { name: "values", type: "number|array", description: "Individual numbers or arrays of numbers to add.", isRest: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

function min_max(params: any[], isMin: boolean): any {
  var arr: any[] = [];
  getParamsAsArray(params, arr);
  var res = undefined;
  for (var i = 0; i < arr.length; i++) {
    if (res === undefined) {
      res = arr[i];
    }
    if (isMin) {
      if (res > arr[i]) res = arr[i];
    } else {
      if (res < arr[i]) res = arr[i];
    }
  }
  return res;
}

function min(params: any[]): any {
  return min_max(params, true);
}
FunctionFactory.Instance.register({
  name: "min", func: min,
  description: "Finds the smallest number among individual arguments and array items.",
  parameters: [
    { name: "values", type: "number|array", description: "Individual numbers or arrays of numbers to compare.", isRest: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

function max(params: any[]): any {
  return min_max(params, false);
}
FunctionFactory.Instance.register({
  name: "max", func: max,
  description: "Finds the largest number among individual arguments and array items.",
  parameters: [
    { name: "values", type: "number|array", description: "Individual numbers or arrays of numbers to compare.", isRest: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

function count(params: any[]): any {
  var arr: any[] = [];
  getParamsAsArray(params, arr);
  return arr.length;
}
FunctionFactory.Instance.register({
  name: "count", func: count,
  description: "Counts individual values and array items together, including items in nested arrays. Skips `null` and `undefined`.",
  parameters: [
    { name: "values", type: "any", description: "Individual values or arrays of values to count.", isRest: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

function avg(params: any[]): any {
  var arr: any[] = [];
  getParamsAsArray(params, arr);
  const res = sum(params);
  return arr.length > 0 ? res / arr.length : 0;
}
FunctionFactory.Instance.register({
  name: "avg", func: avg,
  description: "Calculates the average of numbers provided individually or in arrays.",
  parameters: [
    { name: "values", type: "number|array", description: "Individual numbers or arrays of numbers to average.", isRest: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

function round(params: any[]): any {
  var arr: any[] = [];
  getParamsAsArray(params, arr);
  if (arr.length > 0) {
    const num = arr[0];
    const precision = arr[1] || 0;
    if (Helpers.isNumber(num) && Helpers.isNumber(precision)) {
      const p = Math.pow(10, precision);
      const n = (num * p) * (1 + Number.EPSILON);
      return Math.round(n) / p;
    }
  }
  return NaN;
}
FunctionFactory.Instance.register({
  name: "round", func: round,
  description: "Rounds a number to the nearest value at the specified precision.",
  parameters: [
    { name: "num", type: "number", description: "The number to round." },
    { name: "precision", type: "number", description: "Number of decimal places. Defaults to 0 for rounding to a whole number.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

// A number as a decimal string: toString() writes a number below 1e-6 in exponent notation (1e-7),
// and trunc() reads the digits of the string.
function numberToDecimalString(num: number): string {
  const str = num.toString();
  const match = /^(-?)(\d)(?:\.(\d+))?e-(\d+)$/.exec(str);
  if (!match) return str;
  return match[1] + "0." + "0".repeat(Number(match[4]) - 1) + match[2] + (match[3] || "");
}
function trunc(params: any[]): any {
  var arr: any[] = [];
  getParamsAsArray(params, arr);
  if (arr.length > 0) {
    const num = arr[0];
    const precision = arr[1] || -1;
    if (Helpers.isNumber(num) && Helpers.isNumber(precision)) {
      const value = Helpers.getNumber(num);
      // a number written as 1e21 or larger has no fraction part
      if (Math.abs(value) >= 1e21) return value;
      const regexp = new RegExp("^-?\\d+(?:.\\d{0," + precision + "})?");
      return Number(numberToDecimalString(value).match(regexp)[0]);
    }
  }
  return NaN;
}
FunctionFactory.Instance.register({
  name: "trunc", func: trunc,
  description: "Discards digits beyond the specified number of decimal places.",
  parameters: [
    { name: "num", type: "number", description: "The number to truncate." },
    { name: "precision", type: "number", description: "Number of decimal places to keep. Defaults to 0 to keep only the integer part.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

// Whether the third argument of an inArray function names a column rather than being the
// condition: exported so that a tool reading the JSON splits the arguments the way the
// runtime does (survey-core/linter).
export function isReturnColumnParam(param: string, operand: any): boolean {
  if (!operand || !operand.getType || operand.getType() !== "const") return false;
  return typeof param === "string" && !/[{}><=!]/.test(param);
}
function getInArrayParams(params: any[], originalParams: any[]): any {
  if (params.length < 2 || params.length > 4) return null;
  const arr = params[0];
  if (!arr) return null;
  if (!Array.isArray(arr) && !Array.isArray(Object.keys(arr))) return null;
  const name = params[1];
  if (typeof name !== "string" && !(name instanceof String)) return null;
  let returnName: string = name as string;
  let expressionIndex = 2;
  if (params.length > 2) {
    const operand = Array.isArray(originalParams) && originalParams.length > 2 ? originalParams[2] : undefined;
    if (isReturnColumnParam(params[2], operand)) {
      returnName = params[2] as string;
      expressionIndex = 3;
    }
  }
  let expression = params.length > expressionIndex ? params[expressionIndex] : undefined;
  if (typeof expression !== "string" && !(expression instanceof String)) {
    expression = undefined;
  }
  if (!expression) {
    const operand = Array.isArray(originalParams) && originalParams.length > expressionIndex ? originalParams[expressionIndex] : undefined;
    if (operand && !!operand.toString()) {
      expression = operand.toString();
    }
  }
  return { data: arr, name: name, expression: expression, returnName: returnName, variable: getArrayVariableName(originalParams) };
}
// The name the array is read by, when the first argument is a reference: {matrix}.
function getArrayVariableName(originalParams: any[]): string {
  const operand = Array.isArray(originalParams) ? originalParams[0] : undefined;
  return !!operand && typeof operand.getType === "function" && operand.getType() === "variable" ? operand.variable : undefined;
}

function convertToNumber(val: any): number {
  if (typeof val === "string") return Helpers.isNumber(val) ? Helpers.getNumber(val) : undefined;
  return val;
}
// The converter of the field, from the context {matrix} is read through (getFieldValueConverter).
function getFieldValueConverter(v: any, properties: any): (val: any) => any {
  if (!v.variable || !properties.context) return null;
  const res = new ValueGetter().getValueInfo({ name: v.variable, context: properties.context });
  const context: IValueGetterContext = res.isFound ? res.context : undefined;
  return !!context && !!context.getFieldValueConverter ? context.getFieldValueConverter(v.name) || null : null;
}
/* An item's field as a number. A string goes through the field's converter, so the question that
   stores the field converts it: a text question that saves its masked value ("1,234") gives the
   unmasked one (Bug#12122). The converter is looked up once, on the first string. */
function getItemNumber(v: any, key: string | number, properties: any): number {
  let val = v.data[key][v.name];
  if (typeof val === "string") {
    if (v.converter === undefined) {
      v.converter = getFieldValueConverter(v, properties);
    }
    const converted = !!v.converter ? v.converter(val) : undefined;
    if (!Helpers.isValueEmpty(converted)) {
      val = converted;
    }
  }
  return convertToNumber(val);
}
function processItemInArray(v: any, key: string | number, res: number,
  func: (res: number, val: number) => number, needToConvert: boolean, condition: ConditionRunner, properties: any): number {
  const item = v.data[key];
  if (!item || Helpers.isValueEmpty(item[v.name])) return res;
  if (condition && !condition.runValues(item, properties)) return res;
  const val = needToConvert ? getItemNumber(v, key, properties) : 1;
  return func(res, val);
}
function calcInArray(properties: any,
  params: any[], originalParams: any[],
  func: (res: number, val: number) => number, needToConvert: boolean = true
): any {
  var v = getInArrayParams(params, originalParams);
  if (!v) return undefined;
  let condition = !!v.expression ? new ConditionRunner(v.expression) : undefined;
  if (condition && condition.isAsync) {
    condition = undefined;
  }
  var res = undefined;
  if (Array.isArray(v.data)) {
    for (var i = 0; i < v.data.length; i++) {
      res = processItemInArray(v, i, res, func, needToConvert, condition, properties);
    }
  } else {
    for (var key in v.data) {
      res = processItemInArray(v, key, res, func, needToConvert, condition, properties);
    }
  }
  return res;
}
function getProperties(self: any): any {
  return {
    survey: self.survey,
    question: self.question,
    context: self.survey?.getValueGetterContext()
  };
}
function sumInArray(params: any[], originalParams: any[]): any {
  var res = calcInArray(getProperties(this), params, originalParams, function(res: number, val: number): number {
    if (res == undefined) res = 0;
    if (val == undefined || val == null) return res;
    return Helpers.correctAfterPlusMinis(res, val, res + val);
  });
  return res !== undefined ? res : 0;
}
FunctionFactory.Instance.register({
  name: "sumInArray", func: sumInArray,
  originalValueParams: [0],
  description: "Adds the numbers from a specified data field in a collection of items.",
  parameters: [
    { name: "question", type: "array", description: "The collection of items to read, such as a Multi-Select Matrix, Dynamic Matrix, or Dynamic Panel answer referenced as `{orders}`." },
    { name: "dataFieldName", type: "string", description: "The quoted name of the data field to sum, such as a matrix column or panel question named `'total'`." },
    { name: "filter", type: "condition", description: "An expression that selects items by their field values, such as `{price} > 0`.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function calcMinMaxInArray(properties: any, params: any[], originalParams: any[],
  isMin: boolean
): any {
  var v = getInArrayParams(params, originalParams);
  if (!v) return undefined;
  let condition = !!v.expression ? new ConditionRunner(v.expression) : undefined;
  if (condition && condition.isAsync) {
    condition = undefined;
  }
  var bestVal: number = undefined;
  var bestItem: any = undefined;
  const keys: Array<string | number> = Array.isArray(v.data) ? v.data.map((_: any, index: number) => index) : Object.keys(v.data);
  for (var i = 0; i < keys.length; i++) {
    const item = v.data[keys[i]];
    if (!item || Helpers.isValueEmpty(item[v.name])) continue;
    if (condition && !condition.runValues(item, properties)) continue;
    const val = getItemNumber(v, keys[i], properties);
    if (val == undefined || val == null) continue;
    if (bestVal == undefined || (isMin ? val < bestVal : val > bestVal)) {
      bestVal = val;
      bestItem = item;
    }
  }
  if (!bestItem) return undefined;
  if (v.returnName !== v.name) return bestItem[v.returnName];
  return bestVal;
}

function minInArray(params: any[], originalParams: any[]): any {
  return calcMinMaxInArray(getProperties(this), params, originalParams, true);
}
FunctionFactory.Instance.register({
  name: "minInArray", func: minInArray,
  originalValueParams: [0],
  description: "Finds the smallest number in a data field. Returns that number or a value from another field in the same item.",
  parameters: [
    { name: "question", type: "array", description: "The collection of items to read, such as a Multi-Select Matrix, Dynamic Matrix, or Dynamic Panel answer referenced as `{orders}`." },
    { name: "valueField", type: "string", description: "The quoted name of the data field to compare, such as a matrix column or panel question named `'price'`." },
    { name: "returnFieldOrFilter", type: "string|condition", description: "A quoted data field name or a filter expression. If you pass a field name, the result comes from the item with the smallest number.", optional: true },
    { name: "filter", type: "condition", description: "An expression that selects items by their field values, such as `{price} > 0`. Use this parameter when `returnFieldOrFilter` specifies a data field.", optional: true },
  ],
  returnType: "number|string",
  resultDependsOn: "survey",
});

function maxInArray(params: any[], originalParams: any[]): any {
  return calcMinMaxInArray(getProperties(this), params, originalParams, false);
}
FunctionFactory.Instance.register({
  name: "maxInArray", func: maxInArray,
  originalValueParams: [0],
  description: "Finds the largest number in a data field. Returns that number or a value from another field in the same item.",
  parameters: [
    { name: "question", type: "array", description: "The collection of items to read, such as a Multi-Select Matrix, Dynamic Matrix, or Dynamic Panel answer referenced as `{orders}`." },
    { name: "valueField", type: "string", description: "The quoted name of the data field to compare, such as a matrix column or panel question named `'price'`." },
    { name: "returnFieldOrFilter", type: "string|condition", description: "A quoted data field name or a filter expression. If you pass a field name, the result comes from the item with the largest number.", optional: true },
    { name: "filter", type: "condition", description: "An expression that selects items by their field values, such as `{price} > 0`. Use this parameter when `returnFieldOrFilter` specifies a data field.", optional: true },
  ],
  returnType: "number|string",
  resultDependsOn: "survey",
});

function countInArray(params: any[], originalParams: any[]): any {
  var res = calcInArray(getProperties(this), params, originalParams, function(res: number, val: number): number {
    if (res == undefined) res = 0;
    if (val == undefined || val == null) return res;
    return res + 1;
  }, false);
  return res !== undefined ? res : 0;
}
FunctionFactory.Instance.register({
  name: "countInArray", func: countInArray,
  originalValueParams: [0],
  description: "Counts how many items have a nonempty value in the specified data field.",
  parameters: [
    { name: "question", type: "array", description: "The collection of items to read, such as a Multi-Select Matrix, Dynamic Matrix, or Dynamic Panel answer referenced as `{orders}`." },
    { name: "valueField", type: "string", description: "The quoted name of the data field to check for a value, such as a matrix column or panel question named `'quantity'`." },
    { name: "filter", type: "condition", description: "An expression that selects items by their field values, such as `{price} > 0`.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function avgInArray(params: any[], originalParams: any[]): any {
  const properties = getProperties(this);
  const funcCall = (name: string): any => FunctionFactory.Instance.run(name, params, properties, originalParams);
  const count = funcCall("countInArray");
  if (count == 0) return 0;
  return funcCall("sumInArray") / count;
}
FunctionFactory.Instance.register({
  name: "avgInArray", func: avgInArray,
  originalValueParams: [0],
  description: "Calculates the average of the numbers from a specified data field in a collection of items.",
  parameters: [
    { name: "question", type: "array", description: "The collection of items to read, such as a Multi-Select Matrix, Dynamic Matrix, or Dynamic Panel answer referenced as `{orders}`." },
    { name: "valueField", type: "string", description: "The quoted name of the data field to average, such as a matrix column or panel question named `'quantity'`." },
    { name: "filter", type: "condition", description: "An expression that selects items by their field values, such as `{price} > 0`.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function iif(params: any[]): any {
  if (!Array.isArray(params) || params.length < 2) return null;
  const va2 = params.length > 2 ? params[2] : undefined;
  return params[0] ? params[1] : va2;
}
FunctionFactory.Instance.register({
  name: "iif", func: iif,
  description: "Chooses between two values based on a condition.",
  parameters: [
    { name: "condition", type: "condition", description: "An expression that determines which value to return." },
    { name: "valueIfTrue", type: "any", description: "The result when the condition is truthy." },
    { name: "valueIfFalse", type: "any", description: "The result when the condition is falsy." },
  ],
  returnType: "any",
  resultDependsOn: "parameters",
});

function getDate(params: any[]): any {
  if (!Array.isArray(params) || params.length < 1 || !params[0]) return null;
  return createDate("function-getDate", params[0]);
}
FunctionFactory.Instance.register({
  name: "getDate", func: getDate,
  description: "Converts a value to a JavaScript Date.",
  parameters: [
    { name: "value", type: "any", description: "A date question's answer or a date string, such as '2026-01-15'." },
  ],
  returnType: "date",
  resultDependsOn: "parameters",
});

// owner carries the clock of the survey the expression belongs to: an age() with one parameter
// measures it against the current moment, and that moment is the survey's, not the machine's.
function dateDiffMonths(date1Param: any, date2Param: any, type: string, owner?: any): number {
  if (type === "days") return diffDays([date1Param, date2Param]);
  const date1 = createDate("function-dateDiffMonths", date1Param, owner);
  const date2 = createDate("function-dateDiffMonths", date2Param, owner);
  const age = date2.getFullYear() - date1.getFullYear();
  type = type || "years";
  let ageInMonths = age * 12 + date2.getMonth() - date1.getMonth();
  if (date2.getDate() < date1.getDate()) {
    ageInMonths -= 1;
  }
  return type === "months" ? ageInMonths : ~~(ageInMonths / 12);
}
function age(params: any[]): number {
  if (!Array.isArray(params) || params.length < 1 || !params[0]) return null;
  return dateDiffMonths(params[0], undefined, (params.length > 1 ? params[1] : "") || "years", this?.survey);
}
FunctionFactory.Instance.register({
  name: "age", func: age,
  description: "Calculates the number of full years since a birth date.",
  parameters: [
    { name: "birthdate", type: "date", description: "The date of birth, usually read from a question such as {birthdate}." },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function dateDiff(params: any[]): any {
  if (!Array.isArray(params) || params.length < 2 || !params[0] || !params[1]) return null;
  const type = (params.length > 2 ? params[2] : "") || "days";
  if (type === "hours" || type === "minutes" || type === "seconds") {
    const date1: any = createDate("function-dateDiffMonths", params[0], this?.survey);
    const date2: any = createDate("function-dateDiffMonths", params[1], this?.survey);
    const diffMs = Math.abs(date2 - date1);
    if (type === "hours") return Math.ceil(diffMs / (1000 * 60 * 60));
    if (type === "minutes") return Math.ceil(diffMs / (1000 * 60));
    return Math.ceil(diffMs / 1000);
  }
  return dateDiffMonths(params[0], params[1], type, this?.survey);
}
FunctionFactory.Instance.register({
  name: "dateDiff", func: dateDiff,
  description: "Measures the difference between two dates in the requested unit.",
  parameters: [
    { name: "fromDate", type: "date", description: "The start date for the comparison." },
    { name: "toDate", type: "date", description: "The end date for the comparison." },
    { name: "interval", type: "string", description: "Unit of the result. Use 'days' (default), 'hours', 'minutes', 'seconds', 'months', or 'years'.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function dateAdd(params: any[]): any {
  if (!Array.isArray(params) || params.length < 2 || !params[0]) return null;
  // 0 is a valid amount, so check for a number instead of a truthy value
  // (getNumber gives NaN for an empty amount); a string amount ("1") must be added as a number, not concatenated.
  const valToAdd = Helpers.getNumber(params[1]);
  if (isNaN(valToAdd)) return null;
  const date = createDate("function-dateAdd", params[0]);
  const interval = params[2] || "days";
  if (interval === "days") {
    date.setDate(date.getDate() + valToAdd);
  }
  if (interval === "months") {
    date.setMonth(date.getMonth() + valToAdd);
  }
  if (interval === "years") {
    date.setFullYear(date.getFullYear() + valToAdd);
  }
  if (interval === "hours") {
    date.setHours(date.getHours() + valToAdd);
  }
  if (interval === "minutes") {
    date.setMinutes(date.getMinutes() + valToAdd);
  }
  if (interval === "seconds") {
    date.setSeconds(date.getSeconds() + valToAdd);
  }
  return date;
}

FunctionFactory.Instance.register({
  name: "dateAdd", func: dateAdd,
  description: "Shifts a date by a given number of time units.",
  parameters: [
    { name: "date", type: "date", description: "The date to shift." },
    { name: "numberToAdd", type: "number", description: "Number of units to add. Use a negative number to subtract." },
    { name: "interval", type: "string", description: "Unit to add or subtract. Use 'days' (default), 'hours', 'minutes', 'seconds', 'months', or 'years'.", optional: true },
  ],
  returnType: "date",
  resultDependsOn: "parameters",
});

function isContainerReadyCore(container: any): boolean {
  if (!container) return false;
  var questions = container.questions;
  for (var i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (Array.isArray(q.panels)) {
      for (let j = 0; j < q.panels.length; j++) {
        if (!isContainerReadyCore(q.panels[j])) return false;
      }
    } else {
      if (!q.validate(false)) return false;
    }
  }
  return true;
}
function isContainerReady(params: any[]): any {
  if (!params && params.length < 1) return false;
  if (!params[0] || !this.survey) return false;
  const name = params[0];
  let container = this.survey.getPageByName(name);
  if (!container) container = this.survey.getPanelByName(name);
  if (!container) {
    const question = this.survey.getQuestionByName(name);
    if (!question || !Array.isArray(question.panels)) return false;
    if (params.length > 1) {
      if (params[1] < question.panels.length) {
        container = question.panels[params[1]];
      }
    } else {
      for (let i = 0; i < question.panels.length; i ++) {
        if (!isContainerReadyCore(question.panels[i])) return false;
      }
      return true;
    }
  }
  return isContainerReadyCore(container);
}
FunctionFactory.Instance.register({
  name: "isContainerReady", func: isContainerReady,
  description: "Returns true if every question in the specified page or panel passes validation.",
  parameters: [
    { name: "nameOfPanelOrPage", type: "string", description: "The quoted name of the page or panel to validate, such as 'page1'." },
  ],
  returnType: "boolean",
  resultDependsOn: "elements",
});

function isDisplayMode() {
  return this.survey && this.survey.isDisplayMode;
}
FunctionFactory.Instance.register({
  name: "isDisplayMode", func: isDisplayMode,
  description: "Returns true when the survey is in read-only display mode or preview mode.",
  parameters: [],
  returnType: "boolean",
  resultDependsOn: "survey",
});

// The functions that mean "now" read the clock of the survey the expression runs in. this.survey is
// the same object isDisplayMode() and isContainerReady() read, and it is absent only when an
// expression is run outside a survey - then the machine clock answers, as it always did.
function currentDate() {
  return createDate("function-currentDate", undefined, this?.survey);
}
FunctionFactory.Instance.register({
  name: "currentDate", func: currentDate,
  description: "Returns the current date and time.",
  parameters: [],
  returnType: "date",
  resultDependsOn: "survey",
});

function today(params: any[]) {
  var res = createDate("function-today", undefined, this?.survey);
  if (!settings.storeUtcDates) {
    res.setHours(0, 0, 0, 0);
  } else {
    res.setUTCHours(0, 0, 0, 0);
  }
  if (Array.isArray(params) && params.length == 1) {
    res.setDate(res.getDate() + params[0]);
  }
  return res;
}
FunctionFactory.Instance.register({
  name: "today", func: today,
  description: "Returns today's date with the time set to `00:00:00.000`. You can add or subtract days.",
  parameters: [
    { name: "daysToAdd", type: "number", description: "Days to shift from today. Defaults to 0. Use -1 for yesterday.", optional: true },
  ],
  returnType: "date",
  resultDependsOn: "survey",
});

function getYear(params: any[]) {
  if (params.length !== 1 || !params[0]) return undefined;
  return createDate("function-getYear", params[0]).getFullYear();
}
FunctionFactory.Instance.register({
  name: "getYear", func: getYear,
  description: "Obsolete. Use the year() function instead.",
  parameters: [
    { name: "date", type: "date" },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
});

function currentYear() {
  return createDate("function-currentYear", undefined, this?.survey).getFullYear();
}
FunctionFactory.Instance.register({
  name: "currentYear", func: currentYear,
  description: "Obsolete. Use the year() function instead.",
  parameters: [],
  returnType: "number",
  resultDependsOn: "survey",
});

function diffDays(params: any[]) {
  if (!Array.isArray(params) || params.length !== 2) return 0;
  if (!params[0] || !params[1]) return 0;
  const date1: any = createDate("function-diffDays", params[0]);
  const date2: any = createDate("function-diffDays", params[1]);
  const utc1 = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
  const utc2 = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());
  return Math.ceil(Math.abs(utc2 - utc1) / (1000 * 60 * 60 * 24));
}
FunctionFactory.Instance.register({
  name: "diffDays", func: diffDays,
  description: "Obsolete. Use the diffDays() function instead.",
  parameters: [
    { name: "fromDate", type: "date" },
    { name: "toDate", type: "date" },
  ],
  returnType: "number",
  resultDependsOn: "parameters",
  // dateDiff({fromDate}, {toDate}, 'days') replaces it
  isObsolete: true,
});

// Called through .call() so that the survey the function is running in reaches today(): a plain call
// would lose it, and year() with no parameter means "the current year of this survey".
function dateFromFirstParameterOrToday(name: string, params: any[]) {
  let date = today.call(this, undefined);
  if (params && params[0]) {
    date = createDate("function-" + name, params[0], this?.survey);
  }
  return date;
}

function year(params: any[]): any {
  let date = dateFromFirstParameterOrToday.call(this, "year", params);
  return date.getFullYear();
}
FunctionFactory.Instance.register({
  name: "year", func: year,
  description: "Extracts the calendar year from a date.",
  parameters: [
    { name: "date", type: "date", description: "A date value, such as {startDate}. Uses today's date if omitted or empty.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function month(params: any[]): any {
  let date = dateFromFirstParameterOrToday.call(this, "month", params);
  return date.getMonth() + 1;
}
FunctionFactory.Instance.register({
  name: "month", func: month,
  description: "Extracts the month from a date as a number from 1 (January) to 12 (December).",
  parameters: [
    { name: "date", type: "date", description: "A date value, such as {startDate}. Uses today's date if omitted or empty.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function day(params: any[]): any {
  let date = dateFromFirstParameterOrToday.call(this, "day", params);
  return date.getDate();
}
FunctionFactory.Instance.register({
  name: "day", func: day,
  description: "Extracts the day of the month from a date as a number from 1 to 31.",
  parameters: [
    { name: "date", type: "date", description: "A date value, such as {startDate}. Uses today's date if omitted or empty.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

function weekday(params: any[]): any {
  let date = dateFromFirstParameterOrToday.call(this, "weekday", params);
  return date.getDay();
}
FunctionFactory.Instance.register({
  name: "weekday", func: weekday,
  description: "Extracts the day of the week from a date as a number from 0 (Sunday) to 6 (Saturday).",
  parameters: [
    { name: "date", type: "date", description: "A date value, such as {startDate}. Uses today's date if omitted or empty.", optional: true },
  ],
  returnType: "number",
  resultDependsOn: "survey",
});

// In a nesting mode a bare name resolves from the expression's owner outwards: its own scope, then the scopes
// around it.
function findQuestionFromOwner(context: any, name: string): any {
  return findQuestionFromData(context.question?.data, context.survey, name);
}
function getQuestionValueByContext(context: any, name: string): any {
  if (!context || !name) return undefined;
  let q = context.question;
  while(q && q.parent) {
    const res = q.parent.getQuestionByName(name);
    if (!!res) return res;
    q = q.parentQuestion;
  }
  const keys = ["row", "panel", "survey"];
  for (let i = 0; i < keys.length; i ++) {
    const ctx = context[keys[i]];
    if (ctx && ctx.getQuestionByName) {
      const res = keys[i] === "survey" ? findQuestionFromOwner(context, name) : ctx.getQuestionByName(name);
      if (res) return res;
    }
  }
  return null;
}
function getDisplayValueReturnResult(q: any, params: any[]): string {
  if (params.length > 1 && !Helpers.isValueEmpty(params[1])) return q.getDisplayValue(true, params[1]);
  return q.displayValue;
}
function displayValue(params: any[]): any {
  const q = getQuestionValueByContext(this, params[0]);
  if (!q) {
    this.returnResult(undefined);
    return undefined;
  }
  if (q.isReady) {
    this.returnResult(getDisplayValueReturnResult(q, params));
  } else {
    const displayValueOnReadyChanged = (sender: any, options: any) => {
      if (sender.isReady) {
        sender.onReadyChanged.remove(displayValueOnReadyChanged);
        this.returnResult(getDisplayValueReturnResult(sender, params));
      }
    };
    q.onReadyChanged.add(displayValueOnReadyChanged);
  }
  return undefined;
}
FunctionFactory.Instance.register({
  name: "displayValue", func: displayValue,
  isAsync: true, useCache: false,
  description: "Looks up the display text for a question's answer.",
  parameters: [
    { name: "questionName", type: "string", description: "The quoted name of the question, such as 'q1'." },
    { name: "value", type: "any", description: "The answer to look up, such as a choice's stored value. Uses the current answer if omitted or empty.", optional: true },
  ],
  returnType: "any",
  resultDependsOn: "elements",
});

function propertyValue(params: any[]): any {
  if (params.length !== 2 || !params[0] || !params[1]) return undefined;
  const q = getQuestionValueByContext(this, params[0]);
  return q ? q[params[1]] : undefined;
}
FunctionFactory.Instance.register({
  name: "propertyValue", func: propertyValue,
  description: "Obsolete. Use a property reference such as `{$q1.visible}` instead.",
  parameters: [
    { name: "questionName", type: "string", description: "The quoted name of the question, such as 'q1'." },
    { name: "propertyName", type: "string", description: "The quoted name of the property to read, such as 'visible'." },
  ],
  returnType: "any",
  resultDependsOn: "elements",
  isObsolete: true,
});
function substring_(params: any[]): any {
  if (params.length < 2) return "";
  // A number (a numeric answer, a function or iif result) is read as its text: substring(12345, 0, 3) is "123"
  const s = typeof params[0] === "number" && isFinite(params[0]) ? String(params[0]) : params[0];
  if (!s || typeof s !== "string") return "";
  const start = params[1];
  if (!Helpers.isNumber(start)) return "";
  const end = params.length > 2 ? params[2] : undefined;
  if (!Helpers.isNumber(end)) return s.substring(start);
  return s.substring(start, end);
}
FunctionFactory.Instance.register({
  name: "substring", func: substring_,
  description: "Extracts a portion of text using zero-based character positions.",
  parameters: [
    { name: "text", type: "string", description: "The text to extract from. Numbers are converted to strings before characters are extracted." },
    { name: "start", type: "number", description: "Zero-based position of the first character to include." },
    { name: "end", type: "number", description: "Zero-based position of the first character to leave out. Defaults to the end of the text.", optional: true },
  ],
  returnType: "string",
  resultDependsOn: "parameters",
});

function getComment(params: any[]): any {
  if (params.length < 1 || !params[0] || !this.survey) return undefined;
  const question = findQuestionFromOwner(this, params[0]);
  if (!question) return "";
  const val = params.length > 1 ? params[1] : undefined;
  if (val !== undefined && val !== null) {
    const item = question.getItemByValue(val);
    return !!item ? question.getCommentValue(item) : undefined;
  }
  return question.getCommentValue(question.otherItem) || question.comment;
}
FunctionFactory.Instance.register({
  name: "getComment", func: getComment,
  description: "Returns the comment a respondent entered for a question: the one of a given choice, or of the 'Other' item and the question comment.",
  parameters: [
    { name: "questionName", type: "string", description: "Quoted: 'q1'" },
    { name: "choiceValue", type: "any", optional: true },
  ],
  returnType: "string",
  resultDependsOn: "survey",
});

function isRecordItemOf(obj: any, prefix: string): boolean {
  return !!obj && typeof obj.getAllValues === "function" && typeof obj.getVariableName === "function" &&
    String(obj.getVariableName()).toLowerCase() === prefix;
}
// The dynamic panel item or matrix row the expression runs in when the name starts with its variable
// ('panel.q', 'row.col'). The properties hold it under that variable: the row itself, or the panel
// whose data is the item (runPanelsCondition). 'panel[0].q' names a question "panel", not the item.
// The item's own getter context is not reused: it answers template questions whatever the data holds.
function getRecordItemByPrefix(self: any, path: Array<IValueGetterItem>): any {
  if (path.length < 2 || path[0].index !== undefined) return undefined;
  const prefix = path[0].name.toLowerCase();
  for (const key in self) {
    if (key.toLowerCase() !== prefix) continue;
    const obj = self[key];
    if (isRecordItemOf(obj, prefix)) return obj;
    if (!!obj && isRecordItemOf(obj.data, prefix)) return obj.data;
  }
  return undefined;
}
// Whether the data holds the key, even with an empty value ("", null, {}, []): {q} empty cannot tell
// such a key from a missing one. In a survey the stored data answers - not a question, a variable or a
// calculated value; with no survey, the values passed to runValues. The name is a path as in {...}.
function hasValue(params: any[]): boolean {
  const name = Array.isArray(params) ? params[0] : undefined;
  if (typeof name !== "string" || !name) return false;
  const path = parseValuePath(name);
  const item = getRecordItemByPrefix(this, path);
  let context: IValueGetterContext;
  if (!!item) {
    path.shift();
    context = new VariableGetterContext(item.getAllValues());
  } else if (!!this.survey && typeof this.survey.getDataValueGetterContext === "function") {
    context = this.survey.getDataValueGetterContext();
  } else {
    context = this.expressionContext;
  }
  const res = !!context ? context.getValue({ path: path, isRoot: true, index: -1 }) : undefined;
  return !!res && res.isFound === true;
}
FunctionFactory.Instance.register({
  name: "hasValue", func: hasValue,
  description: "Returns true when the survey data holds the key, even when its value is empty (\"\", null, {} or []), and false when the key is missing.",
  parameters: [
    { name: "name", type: "string", description: "A value name or a path, quoted: 'q1', 'panel.q1', 'matrix.row1.col1'" },
  ],
  returnType: "boolean",
  resultDependsOn: "survey",
});

export function expressionSurveyCachedValue(name: string, value: any, isVariable?: boolean): void {
  FunctionFactory.Instance.addSurveyCachedValue(name, value, isVariable);
}
export function expressionObjectCachedValue(obj: any, name: string, value: any): void {
  FunctionFactory.Instance.addObjectCachedValue(obj, name, value);
}
// For internal use: true while expressionObjectCachedValue records object property reads for a running useCache function
export function isExpressionObjectCacheCollecting(): boolean {
  return !!FunctionFactory.Instance["objsCachedValues"];
}
