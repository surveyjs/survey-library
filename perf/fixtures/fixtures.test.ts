import { describe, test, expect } from "vitest";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import * as path from "node:path";
import * as Survey from "survey-core";
import { lintSurvey } from "survey-core/linter";
import { FIXTURE_KEYS, getFixture } from "./index.ts";
import { computeChainStep } from "./calculations.ts";
import type { ChainStep } from "./calculations.ts";
import { runnerRoot } from "../harness/node/build.ts";
import { loadQuietly, countsOf, plannedCounts, choiceCounts } from "./fixture-checks.ts";
import { lostAnswers } from "../scenarios/slot-form.ts";
import { scenarioById } from "../scenarios/index.ts";

// The fixture checks of 01 on the runner's build. fixtures-old.test.ts runs check 7 on an older one.
const sha1 = (text: string): string => createHash("sha1").update(text).digest("hex");

// Every expression of a survey JSON with whether it is a condition: element and item properties, validators,
// triggers, calculated values, completedHtmlOnCondition.
function collectExpressions(json: any): Array<{ path: string, text: string, isCondition: boolean }> {
  const res: Array<{ path: string, text: string, isCondition: boolean }> = [];
  const walk = (obj: any, at: string): void => {
    if (Array.isArray(obj)) {
      obj.forEach((item: any, i: number) => walk(item, at + "[" + i + "]"));
      return;
    }
    if (!obj || typeof obj !== "object") return;
    for (const key of Object.keys(obj)) {
      const value = obj[key];
      if (typeof value === "string" && (/If$/.test(key) || /Expression$/.test(key) || key === "expression" || key === "runExpression")) {
        const isCondition = /If$/.test(key) || (key === "expression" && !obj.name && !obj.type) || (key === "expression" && /trigger|validator|completed/i.test(at)) ||
          (key === "expression" && ["setvalue", "copyvalue", "runexpression"].indexOf(obj.type) > -1);
        res.push({ path: at + "." + key, text: value, isCondition: isCondition && key !== "runExpression" });
      } else if (typeof value === "object") {
        walk(value, at + "." + key);
      }
    }
  };
  walk(json.pages, "pages");
  walk(json.triggers, "triggers");
  walk(json.completedHtmlOnCondition, "completedHtmlOnCondition");
  (json.calculatedValues || []).forEach((cv: any, i: number) => res.push({ path: "calculatedValues[" + i + "]", text: cv.expression, isCondition: false }));
  return res;
}

describe.skipIf(!!process.env.PERF_CORE_DIR)("perf fixtures on the runner's build", () => {
  test("1. determinism: the same seed gives the same output, another seed differs", () => {
    for (const key of FIXTURE_KEYS) {
      const a = getFixture(key);
      const b = getFixture(key);
      expect(JSON.stringify(a.json), key).toBe(JSON.stringify(b.json));
      expect(JSON.stringify(a.data), key + " data").toBe(JSON.stringify(b.data));
      const other = getFixture(key, { seed: 12345 });
      expect(sha1(JSON.stringify(other.json)), key + " another seed").not.toBe(sha1(JSON.stringify(a.json)));
      if (a.data) expect(sha1(JSON.stringify(other.data)), key + " another seed, data").not.toBe(sha1(JSON.stringify(a.data)));
    }
  });
  for (const key of FIXTURE_KEYS) {
    test("2. " + key + " loads with no warning, no jsonErrors and the planned counts", () => {
      const fixture = getFixture(key);
      const { survey, warnings } = loadQuietly(Survey, fixture.json);
      expect(warnings, key).toEqual([]);
      expect(survey.jsonErrors, key).toBeNull();
      expect(countsOf(survey), key).toEqual(plannedCounts(fixture.meta));
      expect(choiceCounts(survey), key + " choice questions").toEqual(fixture.meta.choiceQuestions);
    });
  }
  for (const key of ["records-1k", "records-10k"]) {
    test("3. " + key + ": the matrix and the panel on one valueName, paging, sort, aggregates, choicesFromQuestion", () => {
      const fixture = getFixture(key);
      const { survey } = loadQuietly(Survey, fixture.json);
      survey.data = fixture.data;
      const orders = fixture.data.orders;
      const n = orders.length;
      const matrix = survey.getQuestionByName("orders");
      expect(matrix.rowCount, "orders reports every record").toBe(n);
      expect(matrix.pageCount).toBe(Math.ceil(n / 20));
      const maxTotal = Math.max(...orders.map((o: any) => o.total));
      expect(matrix.visibleRows.length).toBe(20);
      expect(matrix.visibleRows[0].getValue("total"), "the first shown row has the largest total").toBe(maxTotal);
      // The whole first page in sort order (ties in data order): the first record alone may already hold the minimum.
      const byTotal = orders.slice().sort((a: any, b: any) => b.total - a.total);
      expect(matrix.visibleRows.map((r: any) => r.getValue("id"))).toEqual(byTotal.slice(0, 20).map((o: any) => o.id));
      const panel = survey.getQuestionByName("ordersPanel");
      const minQty = Math.min(...orders.map((o: any) => o.qty));
      expect(panel.panelCount).toBe(n);
      expect(panel.panels[0].getQuestionByName("qty").value, "the first panel has the smallest qty").toBe(minQty);
      const byQty = orders.slice().sort((a: any, b: any) => a.qty - b.qty);
      expect(panel.panels.map((p: any) => p.getQuestionByName("id").value)).toEqual(byQty.slice(0, 10).map((o: any) => o.id));
      expect(byQty.slice(0, 10).map((o: any) => o.id), "the sorted page differs from the unsorted one").not.toEqual(orders.slice(0, 10).map((o: any) => o.id));
      const sum = orders.reduce((s: number, o: any) => s + o.total, 0);
      expect(survey.getVariable("ordersTotal")).toBe(sum);
      expect(survey.getVariable("openCount")).toBe(orders.filter((o: any) => o.status === "open").length);
      expect(survey.getQuestionByName("ordersTotalShown").value).toBe(sum);
      expect(survey.getQuestionByName("selectedOrder").visibleChoices.length).toBe(n);
      const bound = survey.getQuestionByName(fixture.meta.boundToTotal);
      expect(bound.isVisible, "a later page's question bound to {ordersTotal} is visible").toBe(true);
      expect(survey.getQuestionByName("cid0Orders").value).toBe(orders.filter((o: any) => o.customer === "cid0").length);
      const customers = survey.getQuestionByName("customers");
      expect(customers.panels[0].getQuestionByName("contactCount").value).toBe(fixture.data.customers[0].contacts.length);
      survey.setValue("orders", []);
      expect(bound.isVisible, "with no orders it is hidden").toBe(false);
    });
  }
  test("3. records-plain: two plain matrices and two plain panels, no calculated values, a distinct id the id header sorts ascending", () => {
    const fixture = getFixture("records-plain");
    // What would make a sort rebuild the rows rather than rebind them, or measure more than the matrix.
    const text = JSON.stringify(fixture.json);
    ["calculatedValues", "detailPanelMode", "detailElements", "defaultValue", "defaultValueExpression", "defaultRowValue",
      "copyDefaultValueFromLastEntry", "showInMultipleColumns", "transposeData", "allowRowReorder"].forEach((key: string) => {
      expect(text, key).not.toContain("\"" + key + "\"");
    });
    const cellTypes = ["text", "comment", "dropdown", "checkbox", "radiogroup", "boolean", "expression", "rating", "tagbox"];
    const { survey } = loadQuietly(Survey, fixture.json);
    survey.data = fixture.data;
    expect(survey.getAllQuestions(false).map((q: any) => q.name)).toEqual(fixture.meta.matrices.concat(fixture.meta.panelQuestions));
    const counts: any = { orders30: [fixture.meta.records, 1], ordersPaged: [fixture.meta.pagedRecords, fixture.meta.pagedRecords / fixture.meta.pageSize] };
    expect(counts.orders30[0]).toBe(30);
    expect(counts.ordersPaged).toEqual([1000, 100]);
    for (const name of fixture.meta.matrices) {
      const q = survey.getQuestionByName(name);
      expect(q.getType()).toBe("matrixdynamic");
      expect(q.allowSort).toBe(true);
      expect(q.columns.length).toBe(9);
      q.columns.forEach((c: any) => expect(cellTypes, c.name).toContain(c.cellType));
      const ids = fixture.data[name].map((r: any) => r.id);
      expect(new Set(ids).size, name + ": distinct ids").toBe(ids.length);
      expect(q.rowCount).toBe(counts[name][0]);
      expect(q.pageCount).toBe(counts[name][1]);
      const size = q.pageSize > 0 ? q.pageSize : ids.length;
      const before = q.visibleRows.map((r: any) => r.getValue("id"));
      expect(before).toEqual(ids.slice(0, size));
      // A click on the id header: ascending first, and the shown rows change.
      const cell = q.renderedTable.headerRow.cells.filter((c: any) => c.column && c.column.name === "id")[0];
      expect(cell.isSortable).toBe(true);
      cell.toggleSort();
      expect(q.sortCriteria.map((c: any) => c.field + " " + c.direction)).toEqual(["id asc"]);
      const after = q.visibleRows.map((r: any) => r.getValue("id"));
      expect(after).toEqual(ids.slice().sort().slice(0, size));
      expect(after).not.toEqual(before);
    }
    // The panels: list mode, the same 9 fields, and nothing that makes a sort or a page move rebuild them.
    const panelCounts: any = { panels30: [fixture.meta.records, 1], panelsPaged: [fixture.meta.pagedRecords, fixture.meta.pagedRecords / fixture.meta.pageSize] };
    for (const name of fixture.meta.panelQuestions) {
      const q = survey.getQuestionByName(name);
      expect(q.getType()).toBe("paneldynamic");
      expect(q.displayMode).toBe("list");
      expect(q.allowSort).toBe(true);
      expect(q.template.questions.length).toBe(9);
      q.template.questions.forEach((t: any) => expect(cellTypes, t.name).toContain(t.getType()));
      const ids = fixture.data[name].map((r: any) => r.id);
      expect(new Set(ids).size, name + ": distinct ids").toBe(ids.length);
      expect(q.panelCount).toBe(panelCounts[name][0]);
      expect(q.pageCount).toBe(panelCounts[name][1]);
      const size = q.pageSize > 0 ? q.pageSize : ids.length;
      expect(q.panels.map((p: any) => p.getQuestionByName("id").value)).toEqual(ids.slice(0, size));
      q.sortCriteria = [{ field: "id", direction: "asc" }];
      expect(q.panels.map((p: any) => p.getQuestionByName("id").value)).toEqual(ids.slice().sort().slice(0, size));
    }
  });
  for (const key of ["expressions", "calculations", "complexLogic", "slotForm"]) {
    test("4. " + key + ": every expression parses and the linter finds nothing unplanned", () => {
      const fixture = getFixture(key);
      const list = collectExpressions(fixture.json);
      expect(list.length).toBeGreaterThan(0);
      const bad = list.filter((e: any) => !(e.isCondition ? new Survey.ConditionRunner(e.text) : new Survey.ExpressionRunner(e.text)).canRun());
      expect(bad.map((e: any) => e.path + ": " + e.text.substring(0, 80))).toEqual([]);
      const findings = lintSurvey(fixture.json).findings.filter((f: any) => f.severity === "error" || f.severity === "warning");
      const expected = fixture.meta.expectedLintFindings;
      expect(findings.map((f: any) => f.ruleId)).toEqual(expected.map((f: any) => f.ruleId));
      expected.forEach((f: any, i: number) => {
        if (f.names) f.names.forEach((name: string) => expect(findings[i].message).toContain("\"" + name + "\""));
      });
    });
  }
  test("5. calculations: the longest chain ends at the value computed by hand, and it is not constant", () => {
    const fixture = getFixture("calculations");
    const { survey } = loadQuietly(Survey, fixture.json);
    const longest = fixture.meta.chains.reduce((a: any, b: any): any => b.steps.length > a.steps.length ? b : a);
    expect(longest.steps.length).toBe(10);
    const last = longest.steps[longest.steps.length - 1].name;
    const atLoad = survey.getVariable(last);
    const values = fixture.meta.startValues;
    Object.keys(values).forEach((name: string) => survey.setValue(name, values[name]));
    let prev = 0;
    longest.steps.forEach((step: ChainStep) => {
      prev = computeChainStep(step, prev, step.kind === "start" || step.kind === "add" ? values[step.arg as string] : 0);
    });
    expect(survey.getVariable(last)).toBeCloseTo(prev, 6);
    expect(survey.getVariable(last), "the chain is not constant").not.toBe(atLoad);
    // The settling cycle settles at 3, 4, 3, off the chains.
    expect([survey.getVariable("cycA"), survey.getVariable("cycB"), survey.getVariable("cycC")]).toEqual([3, 4, 3]);
  });
  for (const key of ["expressions", "complexLogic"]) {
    test("6. " + key + ": the first answer changes the visibility of at least the planned elements", () => {
      const fixture = getFixture(key);
      const { survey } = loadQuietly(Survey, fixture.json);
      // Elements: questions and panels (a planned element may be a panel).
      const elements = (): Array<any> => survey.getAllQuestions(false).concat(survey.getAllPanels());
      const before = new Map<string, boolean>();
      elements().forEach((el: any) => before.set(el.name, el.isVisible));
      survey.setValue(fixture.meta.firstAnswer.name, fixture.meta.firstAnswer.value);
      let changed = 0;
      elements().forEach((el: any) => { if (before.get(el.name) !== el.isVisible) changed++; });
      const planned = fixture.meta.planned[0].hides;
      expect(planned).toBeGreaterThan(0);
      expect(changed).toBeGreaterThanOrEqual(planned);
      fixture.meta.plannedElements.forEach((name: string) => {
        const el = survey.getQuestionByName(name) || survey.getPanelByName(name);
        expect(el.isVisible, name).toBe(false);
      });
    });
  }
  test("9. slotForm: the counts of its mechanisms are the ones meta plans", () => {
    const fixture = getFixture("slotForm");
    const json = fixture.json;
    const meta = fixture.meta;
    const m = meta.mechanisms;
    const refsOf = (text: string): Array<string> => (text.match(/\{[^}]+\}/g) || []).map((r: string) => r.slice(1, -1));
    const values = json.calculatedValues;
    const names = new Set<string>(values.map((cv: any) => cv.name));
    // M1: calculated values that read calculated values, up to five levels.
    expect(values.length).toBe(m.calculatedValues);
    const reads: { [name: string]: Array<string> } = {};
    values.forEach((cv: any) => { reads[cv.name] = Array.from(new Set(refsOf(cv.expression).filter((r: string) => names.has(r)))); });
    expect(Object.keys(reads).reduce((n: number, k: string) => n + reads[k].length, 0)).toBe(m.valueReferences);
    const depth: { [name: string]: number } = {};
    const depthOf = (name: string): number => {
      if (depth[name] === undefined) depth[name] = reads[name].reduce((d: number, r: string) => Math.max(d, 1 + depthOf(r)), 0);
      return depth[name];
    };
    const byDepth: { [d: number]: number } = {};
    values.forEach((cv: any) => { byDepth[depthOf(cv.name)] = (byDepth[depthOf(cv.name)] || 0) + 1; });
    expect(byDepth).toEqual(m.depths);
    expect(Math.max(...Object.keys(byDepth).map(Number))).toBeGreaterThanOrEqual(4);
    // M2: long nested iif expressions.
    const lengths = values.map((cv: any) => cv.expression.length).sort((a: number, b: number) => a - b);
    expect([lengths[Math.floor((lengths.length - 1) / 2)], lengths[Math.floor((lengths.length - 1) * 0.9)], lengths[lengths.length - 1]]).toEqual([m.medianLength, m.p90Length, m.maxLength]);
    expect(lengths.filter((l: number) => l > 10000).length).toBe(m.over10k);
    expect(m.maxLength).toBeGreaterThan(50000);
    // M3: a dynamic panel of fixed keyed slots, shown by their "on" values.
    const slots = json.pages.reduce((a: Array<any>, p: any) => a.concat(p.elements), []).filter((e: any) => e.name === "slots")[0];
    expect([slots.keyName, slots.valueName, slots.defaultValue.map((r: any) => r[slots.keyName])]).toEqual([meta.slotKey, "slotValues", meta.slots]);
    meta.slotActive.forEach((name: string) => expect(slots.templateVisibleIf).toContain("{" + name + "} = true"));
    // M4: six nested dynamic panels and six nested matrices per slot, one item at least.
    const nestedOf = (els: Array<any>): Array<any> => els.reduce((a: Array<any>, e: any) => a.concat(e.type === "panel" ? nestedOf(e.elements) :
      (e.type === "paneldynamic" || e.type === "matrixdynamic" ? [e] : [])), []);
    const nested = nestedOf(slots.templateElements);
    expect(nested.filter((e: any) => e.type === "paneldynamic" && e.panelCount === 1 && e.minPanelCount === 1).length).toBe(m.nestedPanels);
    expect(nested.filter((e: any) => e.type === "matrixdynamic" && e.rowCount === 1 && e.minRowCount === 1).length).toBe(m.nestedMatrices);
    nested.filter((e: any) => e.type === "paneldynamic").forEach((e: any) =>
      expect(e.templateElements.filter((t: any) => t.expression === "{parentPanel." + meta.slotKey + "}").length, e.name).toBe(1));
    // M5: values that read indexed paths, nested items included, and keyed grid cells.
    expect(values.filter((cv: any) => refsOf(cv.expression).some((r: string) => r.indexOf("slotValues[") === 0)).length).toBe(m.indexedReaders);
    expect(values.filter((cv: any) => refsOf(cv.expression).some((r: string) => /^slotValues\[\d+\]\.nest[A-F]\[0\]\./.test(r))).length).toBeGreaterThan(meta.slots.length);
    expect(values.filter((cv: any) => refsOf(cv.expression).some((r: string) => r.indexOf("grid.") === 0)).length).toBe(m.keyedReaders);
    expect(values.filter((cv: any) => /sumInArray\(\{slotValues\[/.test(cv.expression)).length).toBeGreaterThan(0);
    expect(values.filter((cv: any) => /countInArray\(\{slotValues\[/.test(cv.expression)).length).toBeGreaterThan(0);
    // M6: "who" checkboxes that set the first slot when one slot is on, one choice per slot.
    const top = json.pages.reduce((a: Array<any>, p: any) => a.concat(p.elements), []);
    const whos = top.filter((e: any) => meta.whos.indexOf(e.name) > -1);
    expect(top.filter((e: any) => !!e.setValueIf).length).toBe(m.setValueIf);
    whos.forEach((w: any) => {
      expect(w.setValueIf).toMatch(new RegExp("^\\{" + meta.count + "\\} = 1 and "));
      expect(w.setValueExpression).toBe("['k0']");
      expect(w.choices.map((ch: any) => ch.value)).toEqual(meta.slots);
    });
    // M7: a keyed grid of the same slots, rows shown by the count answers, columns copied or locked by row.
    const grid = top.filter((e: any) => e.name === "grid")[0];
    expect(grid.rows.map((r: any) => r.value)).toEqual(meta.slots);
    expect(grid.rows.filter((r: any) => !!r.visibleIf).length).toBe(m.gridRows - 1);
    expect(grid.columns.filter((c: any) => c.setValueIf === "{rowName} = 'k0'").length).toBe(2);
    expect(grid.columns.filter((c: any) => c.enableIf === "{rowName} <> 'k0'").length).toBe(3);
    // M8: every keystroke is a value change.
    expect(json.textUpdateMode).toBe(m.textUpdateMode);
  });
  test("10. slotForm: a data load keeps every loaded answer", () => {
    const fixture = getFixture("slotForm");
    const meta = fixture.meta;
    const { survey } = loadQuietly(Survey, fixture.json);
    survey.data = JSON.parse(JSON.stringify(fixture.data));
    expect(survey.getVariable(meta.count), "the slots on after the load").toBe(meta.activeSlots);
    // A nested item's write-back during the load used to run a pass of its own while one slot was counted, and the
    // setValueIf of a "who" whose screen choice the data selects wrote ['k0'] over its loaded answer.
    expect(meta.whosSetOnOneSlot.length).toBe(18);
    meta.whos.forEach((name: string) => expect(survey.getValue(name), name).toEqual(fixture.data[name]));
    expect(lostAnswers(<any>{ Survey: Survey, fixture: fixture }, survey), "the loaded answers that the survey does not hold").toEqual([]);
  });
  test("11. records-walk: N panels and N rows, every template and column question has the trigger, and the data the scenarios start from", () => {
    const fixture = getFixture("records-walk");
    const meta = fixture.meta;
    expect(meta.n).toBe(50);
    const { survey } = loadQuietly(Survey, fixture.json);
    survey.data = JSON.parse(JSON.stringify(fixture.data));
    const dp = survey.getQuestionByName(meta.panelQuestion);
    expect(dp.panels.length).toBe(meta.n);
    const panelStart = fixture.data[meta.panelSource];
    dp.panels.forEach((panel: any, i: number) => {
      const q = panel.getQuestionByName(meta.field);
      expect(q.setValueIf).toBe("{" + meta.panelSource + "} notempty");
      expect(q.setValueExpression).toBe("{" + meta.panelSource + "} + '-' + {panelIndex}");
      expect(q.value).toBe(panelStart + "-" + i);
    });
    const rows = survey.getQuestionByName(meta.grid).visibleRows;
    expect(rows.length).toBe(meta.n);
    const rowStart = fixture.data[meta.rowSource];
    rows.forEach((row: any) => {
      const q = row.getQuestionByColumnName(meta.field);
      expect(q.setValueIf).toBe("{" + meta.rowSource + "} notempty");
      expect(q.setValueExpression).toBe("{" + meta.rowSource + "} + '-' + {rowName}");
      expect(q.value).toBe(rowStart + "-" + row.rowName);
    });
    // The two walks have their own sources: setting one starts one walk.
    expect(panelStart).not.toBe(meta.newValue);
    expect(rowStart).not.toBe(meta.newValue);
    survey.dispose();
  });
  test("11. records-walk: both scenario checks pass on the runner's build, and fail without the run", async() => {
    const f = getFixture("records-walk");
    const ctx: any = { Survey: Survey, fixture: { key: f.key, json: f.json, text: JSON.stringify(f.json), data: f.data, meta: f.meta }, platform: "node",
      now: (): number => 0, cache: {} };
    for (const id of ["records-walk/answer/panels", "records-walk/answer/rows"]) {
      const s = scenarioById(id) as any;
      expect(s, id).toBeTruthy();
      const skipped = await s.setup(ctx);
      expect(() => s.check(ctx, skipped), id + " without the run").toThrow(/check failed/);
      s.teardown(ctx, skipped);
      const state = await s.setup(ctx);
      await s.run(ctx, state);
      s.check(ctx, state);
      s.teardown(ctx, state);
    }
  });
  test("8. TypeScript loading: node runs the smoke entry, esbuild bundles the fixtures for the browser", async() => {
    const res = spawnSync(process.execPath, [path.join(runnerRoot, "perf", "fixtures", "smoke.ts")], { encoding: "utf8" });
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
    expect(res.stdout.trim().split("\n").map((line: string) => line.split(" ")[0])).toEqual([...FIXTURE_KEYS]);
    const esbuild = await import("esbuild");
    const out = await esbuild.build({ entryPoints: [path.join(runnerRoot, "perf", "fixtures", "index.ts")], bundle: true, platform: "browser",
      format: "iife", write: false, logLevel: "silent" });
    expect(out.errors).toEqual([]);
    expect(out.outputFiles[0].text).not.toMatch(/require\("node:|from "node:/);
  });
});

describe("PERF_EXTRA_JSON", () => {
  test("reads ;-separated paths with spaces, strips a BOM, names a duplicate basename -2, reports the path of a parse error", async() => {
    const fs = await import("node:fs");
    const os = await import("node:os");
    const { getExtraFixtures } = await import("./extra.ts");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf extra ("));
    fs.mkdirSync(path.join(dir, "b"));
    const a = path.join(dir, "My Survey (v2).json");
    const b = path.join(dir, "b", "My Survey (v2).json");
    fs.writeFileSync(a, String.fromCharCode(0xfeff) + JSON.stringify({ pages: [] }));
    fs.writeFileSync(b, JSON.stringify({ title: "x" }));
    const list = getExtraFixtures(a + ";" + b);
    expect(list.map((f: any) => f.key)).toEqual(["extra/My Survey (v2)", "extra/My Survey (v2)-2"]);
    expect(list[0].json).toEqual({ pages: [] });
    const bad = path.join(dir, "bad.json");
    fs.writeFileSync(bad, "{");
    expect(() => getExtraFixtures(bad)).toThrow(bad);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
