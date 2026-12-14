import { createRng } from "./random.ts";

// The trigger walk of a records question alone: a dynamic panel of N panels whose template question copies a source
// text through setValueIf/setValueExpression ({panelIndex}), and a matrixdropdown of N rows whose column does the
// same ({rowName}). Each walk has its own source, so one answer starts one walk: a change of the source writes N
// panel or row values, each of which may write the question's value to the survey and start a conditions cycle.
export interface RecordsWalkOptions {
  seed?: number;
  // The panels and the rows.
  n?: number;
}

export const recordsWalkDefaults = { seed: 4000, n: 50 };

export function generateRecordsWalk(options?: RecordsWalkOptions): { json: any, data: any, meta: any } {
  const o = Object.assign({}, recordsWalkDefaults, options || {});
  const rng = createRng(o.seed);
  const rows: Array<string> = [];
  for (let i = 0; i < o.n; i++) rows.push("r" + i);
  const copyOf = (source: string, index: string): any => ({ setValueIf: "{" + source + "} notempty", setValueExpression: "{" + source + "} + '-' + {" + index + "}" });
  const json = {
    title: rng.words(2),
    pages: [{
      name: "page1",
      elements: [
        { type: "text", name: "srcPanels", title: rng.words(2) },
        { type: "text", name: "srcRows", title: rng.words(2) },
        { type: "paneldynamic", name: "panels", title: rng.words(2), panelCount: o.n,
          templateElements: [Object.assign({ type: "text", name: "item" }, copyOf("srcPanels", "panelIndex"))] },
        { type: "matrixdropdown", name: "grid", title: rng.words(2), rows: rows,
          columns: [Object.assign({ name: "item", cellType: "text" }, copyOf("srcRows", "rowName"))] }
      ]
    }]
  };
  // The scenarios start from the values the walks wrote for the sources' first values.
  const panelStart = rng.word(3, 8);
  const rowStart = rng.word(3, 8);
  const data: any = { srcPanels: panelStart, srcRows: rowStart, panels: [], grid: {} };
  for (let i = 0; i < o.n; i++) data.panels.push({ item: panelStart + "-" + i });
  rows.forEach((r: string) => { data.grid[r] = { item: rowStart + "-" + r }; });
  const meta = {
    n: o.n,
    panelSource: "srcPanels",
    rowSource: "srcRows",
    panelQuestion: "panels",
    grid: "grid",
    field: "item",
    // The generator's words alternate consonants and vowels, so no start value is this one.
    newValue: "changed",
    pages: 1,
    panels: 0,
    // The four questions, the question of each panel and the cell of each row.
    questionsWithCells: 4 + 2 * o.n,
    questions: 4,
    visibleQuestions: 4,
    calculatedValues: 0,
    expectedLintFindings: []
  };
  return { json: json, data: data, meta: meta };
}
