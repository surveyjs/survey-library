import { afterEach, describe, expect, test } from "vitest";
import "../../src/question_checkbox";
import "../../src/question_radiogroup";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { ComponentCollection } from "../../src/question_custom";
import { clearContainers, containerNames, ContainerName, createContainer, fixedNames, IContainer, plain, titles } from "./container-kit";

// Issue #12661: a question inside a choice stores its answer next to the answer of the select question that owns it.

const number = (props?: any): any => Object.assign({ type: "text", name: "number" }, props);
const contact = (nested: any = number()): any =>
  ({ type: "radiogroup", name: "contact", choices: [{ value: "phone", elements: [nested] }, "none"] });
const nestedOf = (q: any, name: string = "number"): Question => (q.contentQuestion || q).choices[0].panel.getQuestionByName(name);

afterEach(() => clearContainers());

type RecordsType = "dynamicPanel" | "matrixCell" | "matrixDetail" | "matrixDropdown" | "composites";
const recordsTypes: Array<RecordsType> = ["dynamicPanel", "matrixCell", "matrixDetail", "matrixDropdown", "composites"];
interface IRecords { survey: SurveyModel, contact(index: number): Question, wrap(records: Array<any>): any }
// Two records of a type, the select question in each
function createRecords(type: RecordsType, inner: any = contact(), outer: Array<any> = [], data?: any): IRecords {
  const column = Object.assign({}, inner, { cellType: inner.type, type: undefined });
  const elements: { [index: string]: Array<any> } = {
    dynamicPanel: [{ type: "paneldynamic", name: "q", panelCount: 2, templateElements: [inner] }],
    matrixCell: [{ type: "matrixdynamic", name: "q", rowCount: 2, columns: [column] }],
    matrixDetail: [{ type: "matrixdynamic", name: "q", rowCount: 2, columns: [{ name: "col1", cellType: "text" }], detailPanelMode: "underRow", detailElements: [inner] }],
    matrixDropdown: [{ type: "matrixdropdown", name: "q", rows: ["r1", "r2"], columns: [column] }],
    composites: [{ type: "contactcomposite", name: "r1" }, { type: "contactcomposite", name: "r2" }]
  };
  if (type === "composites" && !ComponentCollection.Instance.getCustomQuestionByName("contactcomposite")) {
    ComponentCollection.Instance.add({ name: "contactcomposite", elementsJSON: [inner] });
  }
  const survey = new SurveyModel(plain({ elements: outer.concat(elements[type]) }));
  if (data !== undefined) survey.data = data;
  const get = (index: number): any => {
    if (type === "composites") return (<any>survey.getQuestionByName("r" + (index + 1))).contentPanel.getQuestionByName("contact");
    const q = <any>survey.getQuestionByName("q");
    if (type === "dynamicPanel") return q.panels[index].getQuestionByName("contact");
    const row = q.visibleRows[index];
    if (type === "matrixDetail") row.showDetailPanel();
    return row.getQuestionByName("contact");
  };
  const isKeyed = type === "matrixDropdown";
  return { survey, contact: get, wrap: records => {
    const keyed: any = {};
    records.forEach((record, index) => { if (record !== undefined) keyed["r" + (index + 1)] = record; });
    return type === "composites" ? keyed : { q: isKeyed ? keyed : records };
  } };
}
function answerBoth(records: IRecords): void {
  ["111", "222"].forEach((val, index) => {
    records.contact(index).value = "phone";
    nestedOf(records.contact(index)).value = val;
  });
}
const answers = [{ contact: "phone", number: "111" }, { contact: "phone", number: "222" }];

describe("Every record stores the answers of the questions inside its choices, #12661", () => {
  recordsTypes.forEach(type => {
    test(`${type}: the answers go into their records`, () => {
      const records = createRecords(type);
      answerBoth(records);
      expect(records.survey.data).toStrictEqual(records.wrap(answers));
    });
    test(`${type}: the assigned data is shown by its record`, () => {
      const records = createRecords(type, undefined, undefined, createRecords(type).wrap(answers));
      expect([0, 1].map(i => nestedOf(records.contact(i)).value)).toStrictEqual(["111", "222"]);
      records.survey.data = records.wrap([answers[1], answers[0]]);
      expect([0, 1].map(i => nestedOf(records.contact(i)).value), "assigned again").toStrictEqual(["222", "111"]);
      expect(records.survey.data).toStrictEqual(records.wrap([answers[1], answers[0]]));
    });
    test(`${type}: another choice in one record clears the answer of this record only`, () => {
      const records = createRecords(type);
      answerBoth(records);
      records.contact(0).value = "none";
      records.survey.doComplete();
      expect(records.survey.data).toStrictEqual(records.wrap([{ contact: "none" }, answers[1]]));
    });
    test(`${type}: a survey question with the same name keeps its answer`, () => {
      const records = createRecords(type, undefined, [number()]);
      records.survey.setValue("number", "root");
      answerBoth(records);
      expect(records.survey.data).toStrictEqual(Object.assign({ number: "root" }, records.wrap(answers)));
      records.survey.setValue("number", "root2");
      expect([0, 1].map(i => nestedOf(records.contact(i)).value)).toStrictEqual(["111", "222"]);
    });
    test(`${type}: the keys are known and reported inside the record`, () => {
      const records = createRecords(type, contact(number({ inputType: "number" })));
      expect(records.survey.setData(records.wrap([{ contact: "phone", number: 1 }, { contact: "phone", number: 2 }]))).toEqual([]);
      const issues = records.survey.setData(records.wrap([{ contact: "phone", number: 1 }, { contact: "phone", number: "bad" }]));
      const path = { composites: "r2.number", matrixDropdown: "q.r2.number" }[<string>type] || "q[1].number";
      expect(issues.map(issue => [issue.type, issue.path])).toStrictEqual([["invalidValueType", path]]);
    });
    test(`${type}: clearIncorrectValues(true) keeps the answers`, () => {
      const records = createRecords(type, undefined, undefined, createRecords(type).wrap(answers));
      [0, 1].forEach(i => records.contact(i));
      records.survey.clearIncorrectValues(true);
      expect(records.survey.data).toStrictEqual(records.wrap(answers));
    });
  });
  (<Array<RecordsType>>["dynamicPanel", "matrixCell", "matrixDetail"]).forEach(type => {
    test(`${type}: a removed record takes its answer only`, () => {
      const records = createRecords(type);
      answerBoth(records);
      const q = <any>records.survey.getQuestionByName("q");
      if (type === "dynamicPanel") q.removePanel(0);
      else q.removeRow(0);
      expect(records.survey.data).toStrictEqual({ q: [answers[1]] });
      expect(nestedOf(records.contact(0)).value).toBe("222");
    });
    test(`${type}: a page move shows the answers of the new record`, () => {
      const page = (type === "dynamicPanel" ? { type: "paneldynamic", templateElements: [contact()] } :
        type === "matrixCell" ? { type: "matrixdynamic", columns: [Object.assign(contact(), { cellType: "radiogroup", type: undefined })] } :
          { type: "matrixdynamic", columns: [{ name: "col1", cellType: "text" }], detailPanelMode: "underRow", detailElements: [contact()] });
      const survey = new SurveyModel(plain({ elements: [Object.assign({ name: "q", pageSize: 1 }, page)] }));
      const data = { q: [answers[0], { contact: "none" }, answers[1]] };
      survey.data = plain(data);
      const q = <any>survey.getQuestionByName("q");
      const shown = (): any => {
        if (type === "dynamicPanel") return nestedOf(q.panels[0].getQuestionByName("contact")).value;
        const row = q.visibleRows[0];
        if (type === "matrixDetail") row.showDetailPanel();
        return nestedOf(row.getQuestionByName("contact")).value;
      };
      const values = [shown()];
      q.pageIndex = 1;
      values.push(shown());
      q.pageIndex = 2;
      values.push(shown());
      expect(values).toStrictEqual(["111", undefined, "222"]);
      expect(survey.data).toStrictEqual(data);
    });
    test(`${type}: completion clears the hidden answers of the records on other pages`, () => {
      const element = (type === "dynamicPanel" ? { type: "paneldynamic", templateElements: [contact()] } :
        type === "matrixCell" ? { type: "matrixdynamic", columns: [Object.assign(contact(), { cellType: "radiogroup", type: undefined })] } :
          { type: "matrixdynamic", columns: [{ name: "col1", cellType: "text" }], detailPanelMode: "underRow", detailElements: [contact()] });
      const survey = new SurveyModel(plain({ elements: [Object.assign({ name: "q", pageSize: 1 }, element)] }));
      survey.data = { q: [answers[0], answers[1], { contact: "none", number: "333" }] };
      survey.getQuestionByName("q").value;
      survey.doComplete();
      expect(survey.data).toStrictEqual({ q: [answers[0], answers[1], { contact: "none" }] });
    });
  });
});

describe("The questions inside a choice work in the record of their container", () => {
  const all: Array<ContainerName> = containerNames.concat(fixedNames);
  const read = (c: IContainer): Question => nestedOf(c.q("contact"));
  all.forEach(name => {
    test(`${titles[name]}: a comment is stored next to the answer`, () => {
      const c = createContainer(name, [contact(number({ type: "rating", showCommentArea: true }))]);
      c.q("contact").value = "phone";
      read(c).value = 3;
      read(c).comment = "abc";
      expect(c.stored()).toStrictEqual({ contact: "phone", number: 3, "number-Comment": "abc" });
      c.setValue({ contact: "phone", number: 4, "number-Comment": "d" });
      expect([read(c).value, read(c).comment]).toStrictEqual([4, "d"]);
    });
    test(`${titles[name]}: a default value is stored next to the answer`, () => {
      const c = createContainer(name, [contact(number({ defaultValue: "5" }))]);
      c.q("contact").value = "phone";
      expect(read(c).value).toBe("5");
      expect(c.survey.data).toStrictEqual(c.wrap({ contact: "phone", number: "5" }));
    });
    test(`${titles[name]}: expressions read the answer and are read by it`, () => {
      const prefix = createContainer(name, [contact()]).prefix;
      clearContainers();
      const c = createContainer(name, [contact(number({ title: "T {" + prefix + "a}", requiredIf: "{" + prefix + "a} = 'x'" })),
        { type: "text", name: "a" }, { type: "expression", name: "e", expression: "{" + prefix + "number} + '!'" }]);
      c.q("contact").value = "phone";
      read(c).value = "7";
      expect(c.q("e").value).toBe("7!");
      expect(read(c).isRequired).toBe(false);
      c.q("a").value = "x";
      expect(read(c).isRequired).toBe(true);
      expect(read(c).locTitle.textOrHtml).toBe("T x");
    });
    test(`${titles[name]}: a choice inside a choice`, () => {
      const c = createContainer(name, [contact({ type: "checkbox", name: "kind", choices: [{ value: "home", elements: [number()] }] })]);
      c.q("contact").value = "phone";
      const kind = nestedOf(c.q("contact"), "kind");
      kind.value = ["home"];
      nestedOf(kind).value = "1";
      const record = { contact: "phone", kind: ["home"], number: "1" };
      expect(c.survey.data).toStrictEqual(c.wrap(record));
      expect(c.survey.setData(c.wrap(record))).toEqual([]);
      expect(nestedOf(nestedOf(c.q("contact"), "kind")).value).toBe("1");
    });
    if (name === "survey") return;
    test(`${titles[name]}: a custom question over the select question`, () => {
      ComponentCollection.Instance.add({ name: "contactcustom", questionJSON: contact() });
      const c = createContainer(name, [{ type: "contactcustom", name: "contact" }]);
      c.q("contact").value = "phone";
      read(c).value = "1";
      expect(c.survey.data).toStrictEqual(c.wrap({ contact: "phone", number: "1" }));
      c.setValue({ contact: "phone", number: "2" });
      expect(read(c).value).toBe("2");
      expect(c.survey.data).toStrictEqual(c.wrap({ contact: "phone", number: "2" }));
    });
  });
  (<Array<ContainerName>>["dynamicPanel", "matrixCell", "matrixDetail"]).forEach(name => {
    test(`${titles[name]}: the value changing event replaces the answer the question shows`, () => {
      const c = createContainer(name, [contact()]);
      const event = name === "dynamicPanel" ? "onDynamicPanelValueChanging" : "onMatrixCellValueChanging";
      const names: Array<string> = [];
      (<any>c.survey)[event].add((_: any, options: any) => {
        names.push(options.name || options.columnName);
        if (options.value === "1") options.value = "2";
      });
      c.q("contact").value = "phone";
      read(c).value = "1";
      expect(names).toContain("number");
      expect(c.stored()).toStrictEqual({ contact: "phone", number: "2" });
      expect(read(c).value).toBe("2");
    });
  });
});
