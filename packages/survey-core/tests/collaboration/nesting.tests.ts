import { describe, test, expect, afterEach, vi } from "vitest";
import { SurveyModel } from "survey-core";
import { CollaborationPlugin } from "../../src/plugins/collaboration/index";
import { ICollabOut } from "../../src/plugins/collaboration/collab-messages";
import { MOUSE_THROTTLE_MS } from "../../src/plugins/collaboration/presence/presence-capture";
import { normalizeOutgoingValue, syncMatrixRowCount } from "../../src/plugins/collaboration/data/value-normalize";
import { createPlugin, disposePlugins } from "./collab-test-helpers";

// Collaboration on questions inside a nesting container: their values travel inside the container's object, under
// its key. Each scenario runs in "auto" and, unchanged, with flat data in "none".

let roots: Array<HTMLElement> = [];
afterEach(() => {
  disposePlugins();
  roots.splice(0).forEach((root) => root.remove());
  document.body.querySelectorAll(".collab-presence-layer").forEach((el) => el.remove());
  vi.useRealTimers();
});

function collect(plugin: CollaborationPlugin): Array<ICollabOut> {
  const sent: Array<ICollabOut> = [];
  plugin.onEvent.add((_sender, o) => sent.push(o.message));
  return sent;
}
function values(sent: Array<ICollabOut>): Array<any> {
  return sent.filter((m) => m.type === "value");
}
function link(from: CollaborationPlugin, to: CollaborationPlugin): void {
  from.onEvent.add((_sender, o) => {
    if (o.message.type === "value") to.apply(o.message);
  });
}

const modes = ["auto", "none"];
function createJson(dataNesting: string): any {
  return {
    dataNesting: dataNesting,
    pages: [
      { name: "p1", elements: [{ type: "text", name: "first" }] },
      {
        name: "p2",
        elements: [{
          type: "panel", name: "order", valueName: "order",
          elements: [
            { type: "text", name: "street", title: "Street" },
            { type: "text", name: "city", title: "City" },
            { type: "matrixdynamic", name: "items", rowCount: 2, columns: [{ name: "c1", cellType: "text" }] },
          ],
        }],
      },
    ],
  };
}
function inner(survey: SurveyModel, name: string): any {
  return survey.getQuestionByName(survey.dataNesting === "none" ? name : "order." + name);
}
// The key an inner question's value travels under, and its value inside the message.
function keyOf(survey: SurveyModel, name: string): string {
  return survey.dataNesting === "none" ? name : "order";
}
function valueOf(survey: SurveyModel, name: string, value: any): any {
  return survey.dataNesting === "none" ? value : (!!value ? value[name] : undefined);
}
function createPair(mode: string): { a: SurveyModel, b: SurveyModel, pluginA: CollaborationPlugin, pluginB: CollaborationPlugin } {
  const a = new SurveyModel(createJson(mode));
  const b = new SurveyModel(createJson(mode));
  const pluginA = createPlugin(a);
  const pluginB = createPlugin(b);
  link(pluginA, pluginB);
  return { a, b, pluginA, pluginB };
}

describe.each(modes)("a matrixdynamic inside a container, dataNesting: %s", (mode) => {
  test("the peers keep their row count when the last filled cell is cleared", () => {
    const { a, b, pluginA } = createPair(mode);
    const matrixA = inner(a, "items");
    matrixA.visibleRows[0].cells[0].question.value = "x";
    expect(inner(b, "items").rowCount).toBe(2);

    const sent = collect(pluginA);
    matrixA.visibleRows[0].cells[0].question.value = undefined;
    const last = values(sent)[values(sent).length - 1];
    expect(last.key).toBe(keyOf(a, "items"));
    expect(valueOf(a, "items", last.value)).toEqual([{}, {}]);
    expect(matrixA.rowCount).toBe(2);
    expect(inner(b, "items").rowCount).toBe(2);
  });
  test("the peers keep their row count when the matrix value is cleared", () => {
    const { a, b, pluginA } = createPair(mode);
    const matrixA = inner(a, "items");
    matrixA.visibleRows[0].cells[0].question.value = "x";

    const sent = collect(pluginA);
    matrixA.clearValue();
    const last = values(sent)[values(sent).length - 1];
    expect(last.key).toBe(keyOf(a, "items"));
    expect(valueOf(a, "items", last.value)).toEqual([{}, {}]);
    expect(matrixA.rowCount).toBe(2);
    expect(inner(b, "items").rowCount).toBe(2);
  });
  test("an added row is keyed by the value's key and reaches the peer", () => {
    const { a, b, pluginA } = createPair(mode);
    const sent = collect(pluginA);
    inner(a, "items").addRow();
    // The empty row writes its record, so the value change and the row event send it twice.
    expect(values(sent)).toHaveLength(2);
    values(sent).forEach((message) => {
      expect(message.key).toBe(keyOf(a, "items"));
      expect(valueOf(a, "items", message.value)).toHaveLength(3);
    });
    expect(inner(b, "items").rowCount).toBe(3);
  });
  test("a removed row reaches the peer", () => {
    const { a, b } = createPair(mode);
    const matrixA = inner(a, "items");
    matrixA.addRow();
    matrixA.addRow();
    expect(inner(b, "items").rowCount).toBe(4);
    matrixA.removeRow(3);
    expect(matrixA.rowCount).toBe(3);
    expect(inner(b, "items").rowCount).toBe(3);
  });
  test("an outgoing value is padded to the matrix's row count", () => {
    const survey = new SurveyModel(createJson(mode));
    const key = keyOf(survey, "items");
    const outgoing = mode === "none" ? [] : { street: "a", items: [] };
    expect(normalizeOutgoingValue(survey, key, outgoing))
      .toEqual(mode === "none" ? [{}, {}] : { street: "a", items: [{}, {}] });
    expect(normalizeOutgoingValue(survey, key, mode === "none" ? undefined : {}), "a value without the matrix")
      .toEqual(mode === "none" ? [{}, {}] : { items: [{}, {}] });
  });
  test("an incoming value sets the matrix's row count", () => {
    const survey = new SurveyModel(createJson(mode));
    syncMatrixRowCount(survey, keyOf(survey, "items"), mode === "none" ? [{}] : { items: [{}] });
    expect(inner(survey, "items").rowCount).toBe(1);
  });
  test("a row filled in reaches the peer and both end in the same data", () => {
    const { a, b } = createPair(mode);
    const matrixA = inner(a, "items");
    matrixA.addRow();
    matrixA.visibleRows[2].cells[0].question.value = "z";
    expect(inner(b, "items").rowCount).toBe(3);
    expect(b.data).toEqual(a.data);
  });
});

describe.each(modes)("history inside a container, dataNesting: %s", (mode) => {
  test("our own edit is recorded under the question that changed", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey);
    inner(survey, "street").value = "Main 5";
    expect(plugin.history.entries.map(e => [e.clientId, e.questionName, e.title, e.text, e.isComment]))
      .toEqual([[null, survey.getElementNamePath(inner(survey, "street")), "Street", "Main 5", false]]);
  });
  test("a peer's edit is recorded the same way on the receiver", () => {
    const { a, b, pluginB } = createPair(mode);
    inner(a, "street").value = "Main 5";
    inner(a, "city").value = "Oslo";
    expect(pluginB.history.entries.map(e => [e.clientId, e.questionName, e.title, e.text]))
      .toEqual([
        ["", b.getElementNamePath(inner(b, "street")), "Street", "Main 5"],
        ["", b.getElementNamePath(inner(b, "city")), "City", "Oslo"],
      ]);
  });
  test("clicking an entry goes to the question it changed", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey);
    plugin.apply({ type: "value", from: "p1", key: keyOf(survey, "street"),
      value: mode === "none" ? "Main 5" : { street: "Main 5" } } as any);
    expect(survey.currentPage.name).toBe("p1");
    plugin.goToQuestion(plugin.history.entries[0].questionName);
    expect(survey.currentPage.name).toBe("p2");
  });
  test("adding an empty row leaves no entry", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey);
    inner(survey, "items").addRow();
    expect(plugin.history.entries).toHaveLength(0);
  });
});

// A rendered question root: [data-name] with the question's own id, as every renderer draws it.
function renderQuestion(parent: HTMLElement, question: any): HTMLElement {
  const node = document.createElement("div");
  node.setAttribute("data-name", question.name);
  node.id = question.renderedId;
  const input = document.createElement("input");
  input.id = question.inputId;
  node.appendChild(input);
  parent.appendChild(node);
  return node;
}
function renderSurvey(survey: SurveyModel, questions: Array<any>): { root: HTMLElement, nodes: Array<HTMLElement> } {
  const root = document.createElement("div");
  const nodes = questions.map(question => renderQuestion(root, question));
  document.body.appendChild(root);
  roots.push(root);
  (survey as any).rootElement = root;
  return { root, nodes };
}

describe.each(modes)("the focused editor inside a container, dataNesting: %s", (mode) => {
  test("an inner text editor commits before a peer's value is applied", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey, { presence: false, bar: false });
    const sent = collect(plugin);
    const street = inner(survey, "street");
    const { nodes } = renderSurvey(survey, [street]);
    const input = nodes[0].querySelector("input") as HTMLInputElement;
    input.value = "Main 5";
    input.focus();

    plugin.apply({ type: "value", key: "first", value: "Ann" });
    expect(street.value).toBe("Main 5");
    expect(values(sent).map(m => [m.key, valueOf(survey, "street", m.value)])).toEqual([[keyOf(survey, "street"), "Main 5"]]);
  });
  test("a peer's edit of another question in the container keeps the text being typed", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey, { presence: false, bar: false });
    const street = inner(survey, "street");
    const { nodes } = renderSurvey(survey, [street]);
    const input = nodes[0].querySelector("input") as HTMLInputElement;
    input.value = "Main 5";
    input.focus();

    plugin.apply({ type: "value", key: keyOf(survey, "city"), value: mode === "none" ? "Oslo" : { city: "Oslo" } });
    expect(street.value).toBe("Main 5");
    expect(inner(survey, "city").value).toBe("Oslo");
  });
});

describe("the focused editor inside a container whose name the survey also has", () => {
  test("the editor of the inner question commits, not the survey's namesake", () => {
    const json = createJson("auto");
    json.pages[0].elements.push({ type: "text", name: "street" });
    const survey = new SurveyModel(json);
    const plugin = createPlugin(survey, { presence: false, bar: false });
    const street = inner(survey, "street");
    const outer = survey.getQuestionByName("street");
    expect(outer).not.toBe(street);
    const { nodes } = renderSurvey(survey, [outer, street]);
    const input = nodes[1].querySelector("input") as HTMLInputElement;
    input.value = "Main 5";
    input.focus();

    plugin.apply({ type: "value", key: "first", value: "Ann" });
    expect(street.value).toBe("Main 5");
    expect(outer.value).toBeUndefined();
  });
});

describe.each(modes)("presence on a question inside a container, dataNesting: %s", (mode) => {
  test("our focus is reported by the question's path of names", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey, { presenceCoalesceMs: 0 });
    const sent = collect(plugin);
    survey.onFocusInQuestion.fire(survey, { question: inner(survey, "street") } as any);
    const presence = sent.filter((m) => m.type === "presence") as Array<any>;
    expect(presence[presence.length - 1].state.focus).toBe(mode === "none" ? "street" : "order.street");
  });
  test("a peer's presence on an inner question scrolls to it", () => {
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey);
    const street = inner(survey, "street");
    const { nodes } = renderSurvey(survey, [street]);
    let scrolled = 0;
    nodes[0].scrollIntoView = () => { scrolled++; };
    plugin.apply({ type: "peer", peer: { clientId: "a", name: "Ann", state: { page: "p2", focus: survey.getElementNamePath(street) } } });
    expect(nodes[0].getAttribute("data-collab-focus"), "the ring is on the inner question").toBe("on");

    expect(survey.currentPage.name).toBe("p1");
    plugin.goToParticipant("a");
    expect(survey.currentPage.name).toBe("p2");
    expect(scrolled).toBe(1);
  });
  test("our cursor over an inner question is anchored to its path of names", () => {
    vi.useFakeTimers();
    const survey = new SurveyModel(createJson(mode));
    const plugin = createPlugin(survey, { presenceCoalesceMs: 0 });
    const { nodes } = renderSurvey(survey, [inner(survey, "street")]);
    nodes[0].getBoundingClientRect = () => <any>{ left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 };
    nodes[0].querySelector("input").dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: 50, clientY: 10 }));
    vi.advanceTimersByTime(MOUSE_THROTTLE_MS + 1);
    expect(plugin.getState(false).cur.n).toBe(mode === "none" ? "street" : "order.street");
  });
});

describe("presence on a question whose namesake in another container is rendered", () => {
  test("neither the ring nor the scroll goes to the namesake", () => {
    const survey = new SurveyModel({
      dataNesting: "auto",
      pages: [
        { name: "p1", elements: [{ type: "panel", name: "billing", valueName: "billing", elements: [{ type: "text", name: "street" }] }] },
        { name: "p2", elements: [{ type: "panel", name: "shipping", valueName: "shipping", elements: [{ type: "text", name: "street" }] }] },
      ],
    });
    const plugin = createPlugin(survey);
    // Only the current page is rendered.
    const { nodes } = renderSurvey(survey, [survey.getQuestionByName("billing.street")]);
    let scrolled = 0;
    nodes[0].scrollIntoView = () => { scrolled++; };
    plugin.apply({ type: "peer", peer: { clientId: "a", name: "Ann", state: { page: "p2", focus: "shipping.street" } } });
    expect(nodes[0].hasAttribute("data-collab-focus")).toBe(false);
    plugin.goToParticipant("a");
    expect(survey.currentPage.name).toBe("p2");
    expect(scrolled).toBe(0);
  });
});

describe("history inside two containers on one key", () => {
  test("an edit is recorded once, as for two questions sharing a value name", () => {
    const survey = new SurveyModel({
      dataNesting: "auto",
      elements: [
        { type: "panel", name: "p1", valueName: "order", elements: [{ type: "text", name: "street" }] },
        { type: "panel", name: "p2", valueName: "order", elements: [{ type: "text", name: "street" }] },
      ],
    });
    const plugin = createPlugin(survey);
    survey.getQuestionByName("p1.street").value = "Main 5";
    expect(plugin.history.entries.map(e => [e.questionName, e.text])).toEqual([["p1.street", "Main 5"]]);
  });
});

describe("presence inside a container whose name the survey also has", () => {
  test("a peer's focus rings the inner question, not the survey's namesake", () => {
    const json = createJson("auto");
    json.pages[1].elements.push({ type: "text", name: "street" });
    const survey = new SurveyModel(json);
    const plugin = createPlugin(survey);
    const street = inner(survey, "street");
    const outer = survey.getQuestionByName("street");
    const { nodes } = renderSurvey(survey, [outer, street]);
    plugin.apply({ type: "peer", peer: { clientId: "a", name: "Ann", state: { page: "p2", focus: "order.street" } } });
    expect(nodes[1].getAttribute("data-collab-focus")).toBe("on");
    expect(nodes[0].hasAttribute("data-collab-focus")).toBe(false);
  });
});
