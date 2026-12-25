import { createInterview, InterviewErrorCodes } from "survey-core/interview";
import * as InterviewEntry from "survey-core/interview";
import type {
  IInterview, IInterviewAction, IInterviewChanges, IInterviewCompleteResult, IInterviewDescription,
  IInterviewError, IInterviewItem, IInterviewOptions, IInterviewResult, IInterviewSummary,
} from "survey-core/interview";
import * as SurveyCore from "survey-core";
import { SurveyModel } from "survey-core";
import { createInterview as InternalCreateInterview } from "../../src/interview/interview";
import { InterviewErrorCodes as InternalErrorCodes } from "../../src/interview/interview-errors";

import { describe, expect, test } from "vitest";

// The entry point is what "survey-core/interview" resolves to. These tests read it exactly as an
// integrator does - through the module specifier, never through a src/ path - so that a name that
// stops being exported fails here and not in someone's application.

const surveyJson = {
  title: "Entry",
  elements: [
    { type: "text", name: "q1" },
    { type: "text", name: "q2", visibleIf: "{q1} notempty" },
  ],
};

describe("survey-core/interview entry point (issue #11818)", () => {
  test("createInterview is the function of the source", () => {
    expect(typeof createInterview).toBe("function");
    expect(createInterview).toBe(InternalCreateInterview);
  });

  test("The entry point exports createInterview and InterviewErrorCodes, nothing else", () => {
    expect(Object.keys(InterviewEntry).sort()).toEqual(["InterviewErrorCodes", "createInterview"]);
  });

  test("An interview offers survey, current, describe, answer, skip and complete", async () => {
    const interview: any = await createInterview(surveyJson);
    expect(interview.survey).toBeInstanceOf(SurveyModel);
    ["current", "describe", "answer", "skip", "complete"].forEach(name =>
      expect(typeof interview[name], name).toBe("function"));
    ["data", "dispose", "getSingleDocument"].forEach(name =>
      expect(name in interview, name).toBe(false));
  });

  test("The error codes are the frozen table of the source", () => {
    expect(InterviewErrorCodes).toBe(InternalErrorCodes);
    expect(InterviewErrorCodes.notAChoice).toBe("notAChoice");
    expect(Object.isFrozen(InterviewErrorCodes)).toBe(true);
  });

  test("createInterview resolves with the interview of the model it was given", async () => {
    const survey = new SurveyModel(surveyJson);
    const interview: IInterview = await createInterview(survey);
    expect(interview.survey).toBe(survey);
    expect(interview.survey.data).toEqual({});
    expect(interview.current().name).toBe("q1");
    expect(interview.describe()).toEqual({
      title: "Entry",
      progress: { answered: 0, remainingRequired: 0 },
      answered: {},
      current: interview.current(),
    });
  });

  test("The declared types are usable from the entry point, with no src/ import", async () => {
    // The compiler is what is under test here: these are the declared types, not "any".
    const options: IInterviewOptions = { timeout: 0 };
    const interview: IInterview = await createInterview(surveyJson, options);
    const current: IInterviewItem | null = interview.current();
    expect(current.name).toBe("q1");

    const changes: IInterviewChanges = { becameVisible: [], becameHidden: [], becameRequired: [] };
    const error: IInterviewError = { name: "q1", message: "Response required.", code: "required" };
    const description: IInterviewDescription = interview.describe();
    const result: IInterviewResult = { ...description, ...changes, errors: [error] };
    expect(result.current.name).toBe("q1");
    expect(result.errors[0].code).toBe("required");
    const summary: IInterviewSummary = { entries: [{ index: 0, title: "Panel 1", canRemove: true }], canAdd: true };
    const item: IInterviewItem = {
      name: "medications", type: "paneldynamic", title: "Medications", required: false,
      valueType: "array", summary: summary, entry: "Panel 1",
    };
    expect(item.summary.entries[0].title).toBe("Panel 1");
    const action: IInterviewAction = { action: "remove", index: 1 };
    expect(action.action).toBe("remove");
    const completed: IInterviewCompleteResult = { completed: true, errors: [], data: {}, completedHtml: "" };
    expect(completed.completed).toBe(true);
  });

  test("Single-input mode is reached through the entry point", async () => {
    const interview = await createInterview(surveyJson);
    const result: IInterviewResult = await interview.answer("a");
    expect(result.becameVisible).toEqual(["q2"]);
    expect(result.current.name).toBe("q2");
    expect((await interview.skip()).current).toBe(null);
    const completed: IInterviewCompleteResult = await interview.complete();
    expect(completed.completed).toBe(true);
  });

  test("None of it leaks into the main survey-core entry point", () => {
    const main: any = SurveyCore;
    const names = ["createInterview", "Interview", "SurveyInterview"];
    const leaked = names.filter(name => main[name] !== undefined);
    expect(leaked, "the interview is a separate entry point").toEqual([]);
  });
});
