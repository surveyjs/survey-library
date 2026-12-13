import { describe, expect, test, afterEach } from "vitest";
import { Question } from "../../src/question";
import { containerNames, fixedNames, createContainer, clearContainers, plain, logEvents, titles, ContainerName, IContainer } from "./container-kit";

// What master does today with comments, the compare before a write and the copy of a value, in each container.
// Each table holds the survey's result; a container listed next to it differs from the survey.

type Table<T> = { survey: T } & { [name in ContainerName]?: T };
const pick = <T>(table: Table<T>, name: ContainerName): T => name in table ? table[name] : table.survey;
const all: Array<ContainerName> = containerNames.concat(fixedNames);
const matrices: Array<ContainerName> = ["matrixCell", "matrixDetail", "fixedCell", "fixedDetail"];
const forMatrices = <T>(val: T): { [name in ContainerName]?: T } => {
  const res: { [name in ContainerName]?: T } = {};
  matrices.forEach(name => { res[name] = val; });
  return res;
};
const inner = [
  { type: "text", name: "t" },
  { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
  { type: "dropdown", name: "s", choices: ["a"], showOtherItem: true },
  { type: "text", name: "n" },
  { type: "text", name: "d" }
];
// The container's data as its questions see it: the survey, the record item, the composite.
const dataOf = (q: Question): any => (<any>q).data;

describe("container comments: a comment read through the container's data", () => {
  afterEach(() => { clearContainers(); });
  // The record and the survey read the stored key; the matrix row and the composite ask the question, so a key no
  // question owns reads as "".
  const orphan: Table<string> = Object.assign({ survey: "orphan", composite: "" }, forMatrices(""));
  all.forEach(name => {
    test(titles[name] + ": a stored comment with a value, without one, and of a key no question owns", () => {
      const c = createContainer(name, inner);
      c.q("t");
      c.setValue({ c: "a", "c-Comment": "note", "s-Comment": "alone", "x-Comment": "orphan" });
      const data = dataOf(c.q("c"));
      expect(data.getComment("c"), "#1: next to a value").toBe("note");
      expect(data.getComment("s"), "#2: without a value").toBe("alone");
      expect(c.q("s").comment, "#3: the question shows it").toBe("alone");
      expect(data.getComment("x"), "#4: a key no question owns").toBe(pick(orphan, name));
      expect(plain(c.survey.data), "#5: every key stays stored").toStrictEqual(c.wrap({ c: "a", "c-Comment": "note", "s-Comment": "alone", "x-Comment": "orphan" }));
    });
  });
});

describe("container comments: a comment typed without a value", () => {
  afterEach(() => { clearContainers(); });
  // data loss: the composite keeps a comment only next to a value; the question still shows the typed comment.
  const nextToOther: Table<any> = { survey: { t: "abc", "c-Comment": "note" }, composite: { t: "abc" } };
  const alone: Table<any> = { survey: { "c-Comment": "note" }, composite: undefined };
  const otherAlone: Table<any> = { survey: { "s-Comment": "other text" }, composite: undefined };
  all.forEach(name => {
    test(titles[name] + ": next to another question's value", () => {
      const c = createContainer(name, inner);
      c.q("t").value = "abc";
      c.q("c").comment = "note";
      expect(plain(c.survey.data), "#1").toStrictEqual(c.wrap(pick(nextToOther, name)));
      expect(c.q("c").comment, "#2: the question shows it").toBe("note");
    });
    test(titles[name] + ": the only answer, a comment area and an other item's text", () => {
      let c = createContainer(name, inner);
      c.q("c").comment = "note";
      expect(plain(c.survey.data), "#1: a comment area").toStrictEqual(c.wrap(pick(alone, name)));
      clearContainers();
      c = createContainer(name, inner);
      c.q("s").comment = "other text";
      expect(plain(c.survey.data), "#2: an other item's text").toStrictEqual(c.wrap(pick(otherAlone, name)));
    });
  });
});

describe("container comments: a comment typed next to a value", () => {
  afterEach(() => { clearContainers(); });
  all.forEach(name => {
    test(titles[name] + " stores the value and the comment", () => {
      const c = createContainer(name, inner);
      c.q("c").value = "a";
      c.q("c").comment = "note";
      c.q("s").value = "other";
      c.q("s").comment = "other text";
      expect(plain(c.survey.data)).toStrictEqual(c.wrap({ c: "a", "c-Comment": "note", s: "other", "s-Comment": "other text" }));
    });
  });
});

describe("container comments: the compare before a write", () => {
  afterEach(() => { clearContainers(); });
  /* The question n holds "x", then gets "", undefined, null, 5 and "5" in turn. For each write: the survey's
     onValueChanging count (each write that reaches survey.setValue), its onValueChanged count, the key n of the
     stored record (undefined: no key) and the question's value. */
  interface IStep { changing: number, changed: number, stored: any, question: any }
  const step = (changing: number, changed: number, stored: any, question: any): IStep => ({ changing, changed, stored, question });
  const writes = ["", undefined, null, 5, "5"];
  const run = (c: IContainer, write: (q: Question, val: any) => void): Array<IStep> => {
    const q = c.q("n");
    q.value = "x";
    const events = logEvents(c.survey, ["onValueChanging", "onValueChanged"]);
    return writes.map(val => {
      events.clear();
      write(q, val);
      const stored = c.stored();
      return step(events.count("onValueChanging"), events.count("onValueChanged"), !!stored ? stored.n : undefined, q.value);
    });
  };
  /* Through the question. The survey and the composite store "5" over 5 without onValueChanged; the records keep 5,
     as their compare converts numbers, so the question holds "5" while the record holds 5. The composite writes
     twice where the others write once. */
  const byQuestion: Table<Array<IStep>> = {
    survey: [step(1, 1, undefined, ""), step(0, 0, undefined, ""), step(0, 0, undefined, ""), step(1, 1, 5, 5), step(1, 0, "5", "5")],
    composite: [step(2, 2, undefined, ""), step(0, 0, undefined, ""), step(0, 0, undefined, ""), step(2, 1, 5, 5), step(2, 0, "5", "5")]
  };
  const recordsByQuestion = [step(1, 1, undefined, ""), step(0, 0, undefined, ""), step(0, 0, undefined, ""), step(1, 1, 5, 5), step(0, 0, 5, "5")];
  byQuestion.dynamicPanel = recordsByQuestion;
  matrices.forEach(name => { byQuestion[name] = recordsByQuestion; });
  all.forEach(name => {
    test(titles[name] + ": \"\", undefined, null, 5, \"5\" assigned to the question", () => {
      const c = createContainer(name, inner);
      expect(run(c, (q, val) => { q.value = val; })).toStrictEqual(pick(byQuestion, name));
    });
  });
  /* The question's data callback called directly (ISurveyData.setValue, the call a question makes on its own write):
     not an API for code. The survey takes "", undefined and null as one empty value; the Dynamic Panel record does not
     push the write into its question; a matrix row ignores the given value and writes the row composed from its
     questions, which hold nothing new, so each call is a no-op. */
  const byData: Table<Array<IStep>> = {
    survey: [step(1, 1, undefined, ""), step(1, 0, undefined, ""), step(1, 0, undefined, ""), step(1, 1, 5, 5), step(1, 0, "5", "5")],
    dynamicPanel: [step(1, 1, undefined, "x"), step(0, 0, undefined, "x"), step(0, 0, undefined, "x"), step(1, 1, 5, "x"), step(0, 0, 5, "x")],
    composite: [step(1, 1, undefined, ""), step(1, 1, undefined, ""), step(1, 1, undefined, ""), step(1, 1, 5, 5), step(1, 0, "5", "5")]
  };
  matrices.forEach(name => { byData[name] = writes.map(() => step(0, 0, "x", "x")); });
  all.forEach(name => {
    test(titles[name] + ": \"\", undefined, null, 5, \"5\" passed to the question's data callback directly", () => {
      const c = createContainer(name, inner);
      expect(run(c, (q, val) => { dataOf(q).setValue("n", val, false); })).toStrictEqual(pick(byData, name));
    });
  });
  /* The container's value pushed from code over a stored { n: 5 }: { n: "5" }, { n: "x" }, { n: "" }, {} and
     { n: null } in turn (survey.data for the survey, survey.setValue of the owner for the others).
     survey.data raises no event and stores the value as given; the records and the composite raise onValueChanging
     for every push, and onValueChanged except for "5" over 5. The records store "5" but their question keeps the
     number 5; the composite drops an empty key; a matrixdropdown row drops "" and null where a matrixdynamic row
     keeps them. */
  const pushes: Array<any> = [{ n: "5" }, { n: "x" }, { n: "" }, {}, { n: null }];
  const runPush = (c: IContainer, push: (rec: any) => void): Array<IStep> => {
    const q = c.q("n");
    push({ n: 5 });
    const events = logEvents(c.survey, ["onValueChanging", "onValueChanged"]);
    return pushes.map(rec => {
      events.clear();
      push(rec);
      const stored = c.stored();
      return step(events.count("onValueChanging"), events.count("onValueChanged"), !!stored ? stored.n : undefined, q.value);
    });
  };
  const recordsPushed = [step(1, 0, "5", 5), step(1, 1, "x", "x"), step(1, 1, "", ""), step(1, 1, undefined, undefined), step(1, 1, null, null)];
  const fixedPushed = [step(1, 0, "5", 5), step(1, 1, "x", "x"), step(1, 1, undefined, ""), step(1, 1, undefined, undefined), step(1, 1, undefined, null)];
  const byPush: Table<Array<IStep>> = {
    survey: [step(0, 0, "5", "5"), step(0, 0, "x", "x"), step(0, 0, "", ""), step(0, 0, undefined, undefined), step(0, 0, null, null)],
    dynamicPanel: recordsPushed,
    matrixCell: recordsPushed,
    matrixDetail: recordsPushed,
    fixedCell: fixedPushed,
    fixedDetail: fixedPushed,
    composite: [step(1, 0, "5", "5"), step(1, 1, "x", "x"), step(1, 1, undefined, ""), step(1, 1, undefined, ""), step(1, 1, undefined, "")]
  };
  all.forEach(name => {
    test(titles[name] + ": the container's value pushed from code over a stored 5", () => {
      const c = createContainer(name, inner);
      expect(runPush(c, rec => c.setValue(rec))).toStrictEqual(pick(byPush, name));
    });
  });
  // The survey's own setValue compares as a question's write does: "5" over 5 is stored without onValueChanged.
  test("the survey: survey.setValue of the key over a stored 5", () => {
    const c = createContainer("survey", inner);
    expect(runPush(c, rec => c.survey.setValue("n", rec.n))).toStrictEqual([step(1, 0, "5", "5"), step(1, 1, "x", "x"),
      step(1, 1, undefined, ""), step(1, 0, undefined, ""), step(1, 0, undefined, "")]);
  });
});

describe("container comments: the copy of a Date set into a question", () => {
  afterEach(() => { clearContainers(); });
  /* stored: what the record holds under d ("date" for the same Date, "string" for its JSON text); question: the same
     for the question's value. The survey keeps the Date the question was given; the records and the composite store
     the record through a JSON copy, and the Dynamic Panel pushes the string back into its question. */
  interface ICopy { stored: string, question: string }
  const copies: Table<ICopy> = Object.assign({
    survey: { stored: "date", question: "date" },
    dynamicPanel: { stored: "string", question: "string" },
    composite: { stored: "string", question: "date" }
  }, forMatrices({ stored: "string", question: "date" }));
  const kind = (val: any, date: Date): string => val === date ? "date" : val === date.toJSON() ? "string" : JSON.stringify(val);
  all.forEach(name => {
    test(titles[name], () => {
      const c = createContainer(name, inner);
      const date = new Date(2020, 1, 2);
      c.q("d").value = date;
      expect({ stored: kind(c.stored().d, date), question: kind(c.q("d").value, date) }).toStrictEqual(pick(copies, name));
    });
  });
});

describe("container comments: storeOthersAsComment", () => {
  afterEach(() => { clearContainers(); });
  const answer = (c: IContainer): void => {
    const s: any = c.q("s");
    s.value = "other";
    s.otherValue = "other text";
    c.q("c").value = "a";
    c.q("c").comment = "note";
  };
  test.each(all)("on: every container stores the other text and the comment area under their comment keys [%s]", (name: ContainerName) => {
    const c = createContainer(name, inner, { survey: { storeOthersAsComment: true } });
    answer(c);
    expect(plain(c.survey.data)).toStrictEqual(c.wrap({ s: "other", "s-Comment": "other text", c: "a", "c-Comment": "note" }));
  });
  /* Off: the other text is the select's value. A matrix row writes no comment key at all, so a comment area's comment
     is not stored and the question loses it; the composite stores the other text twice. */
  interface IOff { data: any, comment: string | undefined }
  // data loss: a matrix row drops a comment area's comment when storeOthersAsComment is off.
  const off: Table<IOff> = Object.assign({
    survey: { data: { s: "other text", c: "a", "c-Comment": "note" }, comment: "note" },
    composite: { data: { s: "other text", "s-Comment": "other text", c: "a", "c-Comment": "note" }, comment: "note" }
  }, forMatrices({ data: { s: "other text", c: "a" }, comment: undefined }));
  all.forEach(name => {
    test(titles[name] + ": off, a comment area's comment and an other item's text", () => {
      const c = createContainer(name, inner, { survey: { storeOthersAsComment: false } });
      answer(c);
      const res = pick(off, name);
      expect(plain(c.survey.data), "#1").toStrictEqual(c.wrap(res.data));
      expect(c.q("c").comment, "#2: the question's comment").toBe(res.comment);
    });
  });
  /* data loss: with storeOthersAsComment off a matrix row (cell or detail, both matrix kinds) never writes a comment
     key, so a typed comment is dropped; the composite drops a comment typed without a value whatever the setting. */
  const typedAlone: Table<any> = Object.assign({ survey: { t: "abc", "c-Comment": "note" }, composite: { t: "abc" } }, forMatrices({ t: "abc" }));
  all.forEach(name => {
    test(titles[name] + ": off, a comment typed without a value", () => {
      const c = createContainer(name, inner, { survey: { storeOthersAsComment: false } });
      c.q("t").value = "abc";
      c.q("c").comment = "note";
      expect(plain(c.survey.data)).toStrictEqual(c.wrap(pick(typedAlone, name)));
    });
  });
  /* Off, a comment stored before: every container keeps it through another question's write. Typing over it,
     a matrix row (cell or detail, both kinds) leaves the old stored comment in place and resets the question's comment
     to undefined. */
  interface IStoredOff { afterWrite: any, afterTyping: any, comment: string | undefined }
  // data loss: a matrix row keeps the stale stored comment and drops the one typed over it.
  const storedOff: Table<IStoredOff> = Object.assign({
    survey: { afterWrite: { c: "a", "c-Comment": "stored", t: "abc" }, afterTyping: { c: "a", "c-Comment": "typed", t: "abc" }, comment: "typed" }
  }, forMatrices({ afterWrite: { c: "a", "c-Comment": "stored", t: "abc" }, afterTyping: { c: "a", "c-Comment": "stored", t: "abc" }, comment: undefined }));
  all.forEach(name => {
    test(titles[name] + ": off, a stored comment through another question's write, then typed over", () => {
      const c = createContainer(name, inner, { survey: { storeOthersAsComment: false } });
      c.q("t");
      c.setValue({ c: "a", "c-Comment": "stored" });
      expect(c.q("c").comment, "#1: the question shows it").toBe("stored");
      const res = pick(storedOff, name);
      c.q("t").value = "abc";
      expect(plain(c.survey.data), "#2: another question's write").toStrictEqual(c.wrap(res.afterWrite));
      c.q("c").comment = "typed";
      expect(plain(c.survey.data), "#3: typed over").toStrictEqual(c.wrap(res.afterTyping));
      expect(c.q("c").comment, "#4: the question's comment").toBe(res.comment);
    });
  });
});
