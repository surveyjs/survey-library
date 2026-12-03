import { settings } from "../settings";
import type { ExpressionRunnerBase } from "../expressions/expressionRunner";

/* What a walk over the stored records - the expression fields and the record visibility of a question
   that pages (QuestionRecordsModel.rebuildStalePage) - reads besides the survey values, kept when the
   walk ran in full: values the owner lists (the list, its change count, the expressions, the objects
   that exist) and the records by identity. A record is replaced, never changed in place, on every write,
   so an equal record is the same object. While all of it is the same, the walk's result can change only
   through a survey value, which the keys of a value-change pass tell. A walk that returns without
   running (read-only, no paging, an operation in progress) drops what it kept: the values it would
   have read may change meanwhile. */
export class RecordsWalkInputs {
  private values: Array<any>;
  private records: Array<any>;
  public matches(values: Array<any>, count: number, readRecord: (index: number) => any): boolean {
    const keptValues = this.values;
    const keptRecords = this.records;
    if (!keptValues || keptValues.length !== values.length || keptRecords.length !== count) return false;
    for (let i = 0; i < values.length; i++) {
      if (keptValues[i] !== values[i]) return false;
    }
    for (let i = 0; i < count; i++) {
      if (keptRecords[i] !== readRecord(i)) return false;
    }
    return true;
  }
  public keep(values: Array<any>, count: number, readRecord: (index: number) => any): void {
    const records = new Array<any>(count);
    for (let i = 0; i < count; i++) {
      records[i] = readRecord(i);
    }
    this.values = values;
    this.records = records;
  }
  public reset(): void {
    this.values = undefined;
    this.records = undefined;
  }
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
export function readsRecordPositionVariable(runner: ExpressionRunnerBase): boolean {
  const names = getPositionVariableNames();
  return runner.getVariables().some((name: string): boolean => {
    const first = name.split(/[.[]/)[0].toLowerCase();
    return names.indexOf(first) > -1;
  });
}
