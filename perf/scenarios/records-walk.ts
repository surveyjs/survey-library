import type { PerfContext, PerfScenario } from "../harness/scenario.ts";
import { expectEqual } from "../harness/scenario.ts";
import { loadSurvey, releaseSurvey } from "./helpers.ts";
import { copyValue } from "./slot-form.ts";

// The trigger walk of a records question alone (fixtures/records-walk.ts): one answer to a source text, and every
// panel or row copies it. A fresh model with the data assigned each sample (untimed).

// The walk's value for one panel or row.
export function walkValue(ctx: PerfContext, index: any): string {
  return ctx.fixture.meta.newValue + "-" + index;
}

// The rows are built in the untimed setup: the matrix walks the rows it has.
export function buildWalkRows(ctx: PerfContext, survey: any): void {
  expectEqual(survey.getQuestionByName(ctx.fixture.meta.grid).visibleRows.length, ctx.fixture.meta.n, "the rows built");
}

export function setPanelSource(ctx: PerfContext, s: any): void {
  s.survey.setValue(ctx.fixture.meta.panelSource, ctx.fixture.meta.newValue);
}

export function setRowSource(ctx: PerfContext, s: any): void {
  s.survey.setValue(ctx.fixture.meta.rowSource, ctx.fixture.meta.newValue);
}

// Every panel's question and the survey's value hold the walk's value.
export function checkPanelsWalked(ctx: PerfContext, s: any): void {
  const meta = ctx.fixture.meta;
  const panels = s.survey.getQuestionByName(meta.panelQuestion).panels;
  const value = s.survey.getValue(meta.panelQuestion);
  expectEqual(panels.length, meta.n, "the panels");
  panels.forEach((panel: any, i: number) => {
    expectEqual(panel.getQuestionByName(meta.field).value, walkValue(ctx, i), "panel " + i);
    expectEqual(value[i][meta.field], walkValue(ctx, i), "the survey's value of panel " + i);
  });
}

export function checkRowsWalked(ctx: PerfContext, s: any): void {
  const meta = ctx.fixture.meta;
  const rows = s.survey.getQuestionByName(meta.grid).visibleRows;
  const value = s.survey.getValue(meta.grid);
  expectEqual(rows.length, meta.n, "the rows");
  rows.forEach((row: any) => {
    expectEqual(row.getValue(meta.field), walkValue(ctx, row.rowName), "row " + row.rowName);
    expectEqual(value[row.rowName][meta.field], walkValue(ctx, row.rowName), "the survey's value of row " + row.rowName);
  });
}

interface WalkOp {
  op: string;
  before?: (ctx: PerfContext, survey: any) => void;
  run: (ctx: PerfContext, s: any) => void;
  check: (ctx: PerfContext, s: any) => void;
  uses: Array<string>;
}

export function walkScenario(a: WalkOp): PerfScenario {
  return {
    id: "records-walk/answer/" + a.op, rev: 1, fixture: "records-walk", kind: "action", uses: ["loadSurvey", "releaseSurvey", "copyValue"].concat(a.uses),
    setup: async(ctx: PerfContext): Promise<any> => ({
      survey: await loadSurvey(ctx, (survey: any) => {
        survey.data = copyValue(ctx.fixture.data);
        if (a.before) a.before(ctx, survey);
      })
    }),
    run: a.run,
    check: a.check,
    teardown: (ctx: PerfContext, s: any): void => releaseSurvey(ctx, s.survey)
  };
}

export function recordsWalkScenarios(): Array<PerfScenario> {
  return [
    walkScenario({ op: "panels", run: setPanelSource, check: checkPanelsWalked, uses: ["setPanelSource", "checkPanelsWalked", "walkValue"] }),
    walkScenario({ op: "rows", before: buildWalkRows, run: setRowSource, check: checkRowsWalked, uses: ["buildWalkRows", "setRowSource", "checkRowsWalked", "walkValue"] })
  ];
}
