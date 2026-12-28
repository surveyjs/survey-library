import { SurveyModel } from "../src/survey";
import { QuestionHtmlModel } from "../src/question_html";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { describe, test, expect } from "vitest";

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

describe("Values inserted into HTML markup are encoded", () => {
  test("html question: top level, edit and read-only modes", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "html", name: "info", html: "<b>Hello {a}</b>" }]
    });
    const question = <QuestionHtmlModel>survey.getQuestionByName("info");
    survey.data = { a: markup };
    expect(question.locHtml.renderedHtml).toBe("<b>Hello " + encoded + "</b>");
    expect(question.processedHtml).toBe("<b>Hello " + encoded + "</b>");
    survey.readOnly = true;
    expect(question.locHtml.renderedHtml).toBe("<b>Hello " + encoded + "</b>");
    survey.readOnly = false;
    survey.setValue("a", "<i>");
    expect(question.locHtml.renderedHtml).toBe("<b>Hello &lt;i&gt;</b>");
  });
  test("html question in a panel", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "panel", name: "p", elements: [{ type: "html", name: "info", html: "{a}" }] }]
    });
    survey.data = { a: markup };
    expect((<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml).toBe(encoded);
  });
  test("html question in a dynamic panel", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "paneldynamic", name: "panel", templateElements: [
          { type: "text", name: "name" }, { type: "html", name: "info", html: "<b>{panel.name}|{a}</b>" }] }]
    });
    survey.data = { a: markup, panel: [{ name: markup }] };
    const panel = (<QuestionPanelDynamicModel>survey.getQuestionByName("panel")).panels[0];
    expect((<QuestionHtmlModel>panel.getQuestionByName("info")).locHtml.renderedHtml).toBe("<b>" + encoded + "|" + encoded + "</b>");
  });
  test("html question in a matrix cell and in a detail panel", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "matrixdynamic", name: "matrix", detailPanelMode: "underRow",
        columns: [{ name: "name", cellType: "text" }, { name: "cell", cellType: "html", html: "<b>{row.name}</b>" }],
        detailElements: [{ type: "html", name: "info", html: "<i>{row.name}</i>" }]
      }]
    });
    survey.data = { matrix: [{ name: markup }] };
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("matrix")).visibleRows[0];
    expect((<QuestionHtmlModel>row.cells[1].question).locHtml.renderedHtml).toBe("<b>" + encoded + "</b>");
    row.showDetailPanel();
    expect((<QuestionHtmlModel>row.detailPanel.getQuestionByName("info")).locHtml.renderedHtml).toBe("<i>" + encoded + "</i>");
  });
  test("calculated values and variables", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "html", name: "info", html: "{calc}|{v}" }],
      calculatedValues: [{ name: "calc", expression: "{a} + '!'" }]
    });
    survey.setVariable("v", "<b>");
    survey.data = { a: "<i>" };
    expect((<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml).toBe("&lt;i&gt;!|&lt;b&gt;");
  });
  test("survey HTML pages", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }],
      completedHtml: "<b>{a}</b>", completedBeforeHtml: "<i>{a}</i>", loadingHtml: "<u>{a}</u>",
      completedHtmlOnCondition: [{ expression: "{a} = 'x<'", html: "<p>{a}</p>" }]
    });
    survey.data = { a: markup };
    expect(survey.processedCompletedHtml).toBe("<b>" + encoded + "</b>");
    expect(survey.processedCompletedBeforeHtml).toBe("<i>" + encoded + "</i>");
    expect(survey.processedLoadingHtml).toBe("<u>" + encoded + "</u>");
    survey.data = { a: "x<" };
    expect(survey.processedCompletedHtml).toBe("<p>x&lt;</p>");
  });
  test("texts that are not HTML are not encoded", () => {
    const survey = new SurveyModel({
      title: "{a}",
      elements: [{ type: "text", name: "a" }, { type: "text", name: "b", title: "{a}" }]
    });
    survey.data = { a: "R&D <1>" };
    expect(survey.locTitle.renderedHtml).toBe("R&D <1>");
    expect(survey.getQuestionByName("b").locTitle.renderedHtml).toBe("R&D <1>");
  });
  test("markup added in onProcessHtml is kept", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "a" }], completedHtml: "{a} [link]" });
    survey.onProcessHtml.add((_, options) => { options.html = options.html.replace("[link]", "<a>1</a>"); });
    survey.data = { a: "<i>" };
    expect(survey.processedCompletedHtml).toBe("&lt;i&gt; <a>1</a>");
  });
  test("a value can't make a link run a script", () => {
    ["javascript:alert(1)", " JavaScript:alert(1)", "java\tscript:alert(1)", "\u0001javascript:alert(1)", "java\nscript\r:alert(1)"].forEach(url => {
      ["<a href=\"{a}\">x</a>", "<a href='{a}'>x</a>", "<a href = {a}>x</a>", "<a href=\" {a}\">x</a>"].forEach(html => {
        expect(getHref(renderHtml(html, { a: url })), html + JSON.stringify(url)).not.toBe("javascript:");
      });
    });
    expect(getHref(renderHtml("<a href=\"{a}{b}\">x</a>", { a: "java", b: "script:alert(1)" }))).not.toBe("javascript:");
    expect(getHref(renderHtml("<a href=\"{b}{a}\">x</a>", { a: "javascript:alert(1)" }))).not.toBe("javascript:");
    expect(getHref(renderHtml("<a href=\"{a}:alert(1)\">x</a>", { a: "javascript" }))).not.toBe("javascript:");
    expect(getHref(renderHtml("<a href=\"java{a}\">x</a>", { a: "script:alert(1)" }))).not.toBe("javascript:");
  });
  test("ordinary links and the author's own script links are kept", () => {
    expect(renderHtml("<a href=\"{a}\">x</a>", { a: "https://site.com/?x=1&y=2" })).toBe("<a href=\"https://site.com/?x&#61;1&amp;y&#61;2\">x</a>");
    expect(renderHtml("<img src=\"{a}\">", { a: "data:image/png;base64,AA==" })).toBe("<img src=\"data:image/png;base64,AA&#61;&#61;\">");
    expect(renderHtml("<a href=\"javascript:void({a})\">x</a>", { a: 1 })).toBe("<a href=\"javascript:void(1)\">x</a>");
    expect(renderHtml("<p>{a}</p>", { a: "javascript: a language" })).toBe("<p>javascript: a language</p>");
  });
  test("a value can't add an attribute when the attribute has no quotes", () => {
    const el = document.createElement("div");
    el.innerHTML = renderHtml("<img alt={a}>", { a: "x onerror=alert(1)" });
    const img = <HTMLElement>el.querySelector("img");
    expect(img.getAttributeNames()).toEqual(["alt"]);
    expect(img.getAttribute("alt")).toBe("x onerror=alert(1)");
  });
  test("a value can't add an event handler after a placeholder whose name has a space", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "first name" }, { type: "text", name: "a" },
        { type: "html", name: "info", html: "<img src=x alt={first name}{a}>" }]
    });
    survey.data = { "first name": "J", a: "x onerror=alert(1)" };
    const el = document.createElement("div");
    el.innerHTML = (<QuestionHtmlModel>survey.getQuestionByName("info")).locHtml.renderedHtml;
    expect((<HTMLElement>el.querySelector("img")).getAttribute("onerror")).toBeFalsy();
  });
  test("a value can't add an event handler when the placeholder is inside a tag", () => {
    ["autofocus onfocus=alert(1)", "x/autofocus\tonfocus\n=\nalert(1)", "onfocus=\"alert(1)\""].forEach(value => {
      const el = document.createElement("div");
      el.innerHTML = renderHtml("<input type=\"checkbox\" {a}>", { a: value });
      const input = <HTMLElement>el.querySelector("input");
      expect(input.getAttribute("type")).toBe("checkbox");
      expect(input.getAttribute("onfocus"), JSON.stringify(value)).toBeFalsy();
    });
  });
  test("an encoded \"=\" is read back as it was typed", () => {
    const el = document.createElement("div");
    el.innerHTML = renderHtml("<a href=\"{a}\">{a}</a>", { a: "https://site.com/?x=1&y=2" });
    const link = <HTMLElement>el.querySelector("a");
    expect(link.getAttribute("href")).toBe("https://site.com/?x=1&y=2");
    expect(link.textContent).toBe("https://site.com/?x=1&y=2");
  });
});
