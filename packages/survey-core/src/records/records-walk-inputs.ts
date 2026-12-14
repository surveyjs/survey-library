import { settings } from "../settings";
import type { ExpressionRunnerBase } from "../expressions/expressionRunner";

/* What a walk over the stored records - the expression fields and the record visibility of a question
   that pages (QuestionRecordsModel.rebuildStalePage) - reads besides the survey values, kept when the
   walk ran in full: values the owner lists (the list, its change count, the expressions, the objects
   that exist) and the records by identity. A write replaces the record, so an equal record is the same
   object. While all of it is the same, the walk's result can change only through a survey value, which
   the keys of a value-change pass tell. A walk that returns without running (read-only, no paging, an
   operation in progress) drops what it kept: the values it would have read may change meanwhile.
   isContentKept: the records' text is kept too, and a record whose text differs counts as replaced. The
   value handed out holds the records themselves: code that changes one in place and assigns the value
   back - or sets it to the survey, which leaves the question's records as they are when they are equal -
   keeps the object. */
export class RecordsWalkInputs {
  private values: Array<any>;
  private records: Array<any>;
  private texts: Array<string>;
  constructor(private isContentKept: boolean = false) { }
  /* The records by identity only: the whole walk is skipped in a pass that has no key of the question's
     value (canSkipItemCondition), and a record changed in place reaches the question through an assignment
     of the value, which has that key. The text is for a walk over some of the records (getReplacedRecords). */
  public matches(values: Array<any>, count: number, readRecord: (index: number) => any): boolean {
    if (!this.hasValues(values, count)) return false;
    for (let i = 0; i < count; i++) {
      if (this.records[i] !== readRecord(i)) return false;
    }
    return true;
  }
  // The indexes of the records that are not the kept ones, or undefined when a kept value or the record count differs.
  public getReplacedRecords(values: Array<any>, count: number, readRecord: (index: number) => any): Array<number> {
    if (!this.hasValues(values, count)) return undefined;
    const res: Array<number> = [];
    for (let i = 0; i < count; i++) {
      if (this.isReplaced(i, readRecord(i))) res.push(i);
    }
    return res;
  }
  private isReplaced(index: number, record: any): boolean {
    return this.records[index] !== record || (!!this.texts && this.texts[index] !== getRecordText(record));
  }
  private hasValues(values: Array<any>, count: number): boolean {
    const keptValues = this.values;
    if (!keptValues || keptValues.length !== values.length || this.records.length !== count) return false;
    for (let i = 0; i < values.length; i++) {
      if (keptValues[i] !== values[i]) return false;
    }
    return true;
  }
  public keep(values: Array<any>, count: number, readRecord: (index: number) => any): void {
    const records = new Array<any>(count);
    const texts = this.isContentKept ? new Array<string>(count) : undefined;
    for (let i = 0; i < count; i++) {
      records[i] = readRecord(i);
      if (!!texts) texts[i] = getRecordText(records[i]);
    }
    this.values = values;
    this.records = records;
    this.texts = texts;
  }
  public reset(): void {
    this.values = undefined;
    this.records = undefined;
    this.texts = undefined;
  }
}
function getRecordText(record: any): string {
  return !!record && typeof record === "object" ? JSON.stringify(record) : String(record);
}

/* The names a record item resolves from outside its record: its position among the visible records,
   the objects around it, the matrix's total row - which changes inside a pass, after the cells run -
   the parent panel, and the matrix's data ({matrix}), which leaves out the records the visibility
   condition hides. They change with no key of the pass, so an expression that reads one is never
   skipped. The record ({row.x}, {panel.x}) and its index ({rowIndex}, {panelIndex}) change with the
   records, which are inputs of the walk. */
function getPositionVariableNames(): Array<string> {
  const vars = settings.expressionVariables;
  return [vars.visibleRowIndex, vars.visiblePanelIndex, vars.prevRow, vars.nextRow, vars.prevPanel, vars.nextPanel,
    vars.rowName, vars.rowTitle, vars.rowValue, vars.item, vars.totalRow, vars.parentPanel, vars.matrix]
    .filter((name: string): boolean => !!name).map((name: string): string => name.toLowerCase());
}
/* The names that read a dynamic question's value through its own context: the value ({self}), its record
   count ({length}) and a record by its index ({0.x}). They change with another record or with the value. */
export function readsRecordsValueByPosition(runner: ExpressionRunnerBase): boolean {
  const self = settings.expressionVariables.self.toLowerCase();
  return runner.getVariables().some((name: string): boolean => {
    const first = name.split(/[.[]/)[0].toLowerCase();
    return first === self || first === "length" || /^\d+$/.test(first);
  });
}
export function readsRecordPositionVariable(runner: ExpressionRunnerBase): boolean {
  const names = getPositionVariableNames();
  return runner.getVariables().some((name: string): boolean => {
    const first = name.split(/[.[]/)[0].toLowerCase();
    return names.indexOf(first) > -1;
  });
}
