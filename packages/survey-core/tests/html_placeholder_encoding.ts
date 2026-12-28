import { SurveyModel } from "../src/survey";
import { QuestionHtmlModel } from "../src/question_html";
import { ComponentCollection, QuestionCompositeModel } from "../src/question_custom";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";

const markup = "<img src=x onerror=\"alert('1')\">&";
const encoded = "&lt;img src&#61;x onerror&#61;&quot;alert(&#39;1&#39;)&quot;&gt;&amp;";

function renderHtml(html: string, data: any): string {
  const survey = new SurveyModel({
    elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }, { type: "html", name: "info", html: html }]
  });
  survey.data = data;
  return (<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml;
}
function getHref(html: string): string {
  const el = document.createElement("div");
  el.innerHTML = html;
  return (<HTMLAnchorElement>el.querySelector("a")).protocol;
}

export default QUnit.module("Values inserted into HTML markup are encoded");

QUnit.test("html question: top level, edit and read-only modes", assert => {
  const survey = new SurveyModel({
    elements: [{ type: "text", name: "a" }, { type: "html", name: "info", html: "<b>Hello {a}</b>" }]
  });
  const question = <QuestionHtmlModel>survey.getQuestionByName("info");
  survey.data = { a: markup };
  assert.equal(question.locHtml.renderedHtml, "<b>Hello " + encoded + "</b>");
  assert.equal(question.processedHtml, "<b>Hello " + encoded + "</b>");
  survey.readOnly = true;
  assert.equal(question.locHtml.renderedHtml, "<b>Hello " + encoded + "</b>");
  survey.readOnly = false;
  survey.setValue("a", "<i>");
  assert.equal(question.locHtml.renderedHtml, "<b>Hello &lt;i&gt;</b>");
});
QUnit.test("html question in a panel", assert => {
  const survey = new SurveyModel({
    elements: [{ type: "text", name: "a" }, { type: "panel", name: "p", elements: [{ type: "html", name: "info", html: "{a}" }] }]
  });
  survey.data = { a: markup };
  assert.equal((<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml, encoded);
});
QUnit.test("html question in a dynamic panel", assert => {
  const survey = new SurveyModel({
    elements: [
      { type: "text", name: "a" },
      { type: "paneldynamic", name: "panel", templateElements: [
        { type: "text", name: "name" }, { type: "html", name: "info", html: "<b>{panel.name}|{a}</b>" }] }]
  });
  survey.data = { a: markup, panel: [{ name: markup }] };
  const panel = (<QuestionPanelDynamicModel>survey.getQuestionByName("panel")).panels[0];
  assert.equal((<QuestionHtmlModel>panel.getQuestionByName("info")).locHtml.renderedHtml, "<b>" + encoded + "|" + encoded + "</b>");
});
QUnit.test("html question in a matrix cell and in a detail panel", assert => {
  const survey = new SurveyModel({
    elements: [{
      type: "matrixdynamic", name: "matrix", detailPanelMode: "underRow",
      columns: [{ name: "name", cellType: "text" }, { name: "cell", cellType: "html", html: "<b>{row.name}</b>" }],
      detailElements: [{ type: "html", name: "info", html: "<i>{row.name}</i>" }]
    }]
  });
  survey.data = { matrix: [{ name: markup }] };
  const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("matrix")).visibleRows[0];
  assert.equal((<QuestionHtmlModel>row.cells[1].question).locHtml.renderedHtml, "<b>" + encoded + "</b>");
  row.showDetailPanel();
  assert.equal((<QuestionHtmlModel>row.detailPanel.getQuestionByName("info")).locHtml.renderedHtml, "<i>" + encoded + "</i>");
});
QUnit.test("html question in a composite question", assert => {
  ComponentCollection.Instance.add({
    name: "testhtml",
    elementsJSON: [{ type: "text", name: "name" }, { type: "html", name: "info", html: "<b>{composite.name}|{a}</b>" }]
  });
  const survey = new SurveyModel({ elements: [{ type: "text", name: "a" }, { type: "testhtml", name: "q" }] });
  survey.data = { a: markup, q: { name: markup } };
  const question = <QuestionCompositeModel>survey.getQuestionByName("q");
  assert.equal((<QuestionHtmlModel>question.contentPanel.getQuestionByName("info")).locHtml.renderedHtml, "<b>" + encoded + "|" + encoded + "</b>");
  ComponentCollection.Instance.clear();
});
QUnit.test("calculated values and variables", assert => {
  const survey = new SurveyModel({
    elements: [{ type: "text", name: "a" }, { type: "html", name: "info", html: "{calc}|{v}" }],
    calculatedValues: [{ name: "calc", expression: "{a} + '!'" }]
  });
  survey.setVariable("v", "<b>");
  survey.data = { a: "<i>" };
  assert.equal((<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml, "&lt;i&gt;!|&lt;b&gt;");
});
QUnit.test("survey HTML pages", assert => {
  const survey = new SurveyModel({
    elements: [{ type: "text", name: "a" }],
    completedHtml: "<b>{a}</b>", completedBeforeHtml: "<i>{a}</i>", loadingHtml: "<u>{a}</u>",
    completedHtmlOnCondition: [{ expression: "{a} = 'x<'", html: "<p>{a}</p>" }]
  });
  survey.data = { a: markup };
  assert.equal(survey.processedCompletedHtml, "<b>" + encoded + "</b>");
  assert.equal(survey.processedCompletedBeforeHtml, "<i>" + encoded + "</i>");
  assert.equal(survey.processedLoadingHtml, "<u>" + encoded + "</u>");
  survey.data = { a: "x<" };
  assert.equal(survey.processedCompletedHtml, "<p>x&lt;</p>");
});
QUnit.test("texts that are not HTML are not encoded", assert => {
  const survey = new SurveyModel({
    title: "{a}",
    elements: [{ type: "text", name: "a" }, { type: "text", name: "b", title: "{a}" }]
  });
  survey.data = { a: "R&D <1>" };
  assert.equal(survey.locTitle.renderedHtml, "R&D <1>");
  assert.equal(survey.getQuestionByName("b").locTitle.renderedHtml, "R&D <1>");
});
QUnit.test("markup added in onProcessHtml is kept", assert => {
  const survey = new SurveyModel({ elements: [{ type: "text", name: "a" }], completedHtml: "{a} [link]" });
  survey.onProcessHtml.add((_, options) => { options.html = options.html.replace("[link]", "<a>1</a>"); });
  survey.data = { a: "<i>" };
  assert.equal(survey.processedCompletedHtml, "&lt;i&gt; <a>1</a>");
});
QUnit.test("a value can't make a link run a script", assert => {
  ["javascript:alert(1)", " JavaScript:alert(1)", "java\tscript:alert(1)", "\u0001javascript:alert(1)", "java\nscript\r:alert(1)"].forEach(url => {
    ["<a href=\"{a}\">x</a>", "<a href='{a}'>x</a>", "<a href = {a}>x</a>", "<a href=\" {a}\">x</a>"].forEach(html => {
      assert.notEqual(getHref(renderHtml(html, { a: url })), "javascript:", html + JSON.stringify(url));
    });
  });
  assert.notEqual(getHref(renderHtml("<a href=\"{a}{b}\">x</a>", { a: "java", b: "script:alert(1)" })), "javascript:");
  assert.notEqual(getHref(renderHtml("<a href=\"{b}{a}\">x</a>", { a: "javascript:alert(1)" })), "javascript:");
  assert.notEqual(getHref(renderHtml("<a href=\"{a}:alert(1)\">x</a>", { a: "javascript" })), "javascript:");
  assert.notEqual(getHref(renderHtml("<a href=\"java{a}\">x</a>", { a: "script:alert(1)" })), "javascript:");
});
QUnit.test("ordinary links and the author's own script links are kept", assert => {
  assert.equal(renderHtml("<a href=\"{a}\">x</a>", { a: "https://site.com/?x=1&y=2" }), "<a href=\"https://site.com/?x&#61;1&amp;y&#61;2\">x</a>");
  assert.equal(renderHtml("<img src=\"{a}\">", { a: "data:image/png;base64,AA==" }), "<img src=\"data:image/png;base64,AA&#61;&#61;\">");
  assert.equal(renderHtml("<a href=\"javascript:void({a})\">x</a>", { a: 1 }), "<a href=\"javascript:void(1)\">x</a>");
  assert.equal(renderHtml("<p>{a}</p>", { a: "javascript: a language" }), "<p>javascript: a language</p>");
});
QUnit.test("a value can't add an attribute when the attribute has no quotes", assert => {
  const el = document.createElement("div");
  el.innerHTML = renderHtml("<img alt={a}>", { a: "x onerror=alert(1)" });
  const img = <HTMLElement>el.querySelector("img");
  assert.deepEqual(img.getAttributeNames(), ["alt"]);
  assert.equal(img.getAttribute("alt"), "x onerror=alert(1)");
});
QUnit.test("a value can't add an event handler after a placeholder whose name has a space", assert => {
  const survey = new SurveyModel({
    elements: [
      { type: "text", name: "first name" }, { type: "text", name: "a" },
      { type: "html", name: "info", html: "<img src=x alt={first name}{a}>" }]
  });
  survey.data = { "first name": "J", a: "x onerror=alert(1)" };
  const el = document.createElement("div");
  el.innerHTML = (<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml;
  assert.notOk((<HTMLElement>el.querySelector("img")).getAttribute("onerror"));
});
QUnit.test("a value can't add an event handler when the placeholder is inside a tag", assert => {
  ["autofocus onfocus=alert(1)", "x/autofocus\tonfocus\n=\nalert(1)", "onfocus=\"alert(1)\""].forEach(value => {
    const el = document.createElement("div");
    el.innerHTML = renderHtml("<input type=\"checkbox\" {a}>", { a: value });
    const input = <HTMLElement>el.querySelector("input");
    assert.equal(input.getAttribute("type"), "checkbox");
    assert.notOk(input.getAttribute("onfocus"), JSON.stringify(value));
  });
});
QUnit.test("an encoded \"=\" is read back as it was typed", assert => {
  const el = document.createElement("div");
  el.innerHTML = renderHtml("<a href=\"{a}\">{a}</a>", { a: "https://site.com/?x=1&y=2" });
  const link = <HTMLElement>el.querySelector("a");
  assert.equal(link.getAttribute("href"), "https://site.com/?x=1&y=2");
  assert.equal(link.textContent, "https://site.com/?x=1&y=2");
});
