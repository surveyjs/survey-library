import { IInputHintParts, IInputHintSource, InputHintModel } from "../src/input_hint";
import { QuestionTextModel } from "../src/question_text";
import { SurveyModel } from "../src/survey";

import { describe, test, expect } from "vitest";

class SuggestionSource implements IInputHintSource {
  public hasHint: boolean = true;
  constructor(private getText: () => string, private suggestion: string) { }
  public getHintParts(): IInputHintParts {
    const text = this.getText() || "";
    return { text: text, hint: this.suggestion.indexOf(text) === 0 ? this.suggestion.substring(text.length) : "" };
  }
}
class QuestionTextWithSuggestion extends QuestionTextModel {
  private suggestionSource = new SuggestionSource(() => this.inputValue, "New York");
  public getHintSource(): IInputHintSource | undefined {
    return super.getHintSource() || this.suggestionSource;
  }
}

describe("InputHintModel", () => {
  test("An input without a hint source displays its value and has no hint", () => {
    const model = new InputHintModel({ inputValue: "abc", getHintSource: () => undefined });
    expect(model.hasHint).toBe(false);
    expect(model.text).toBe("abc");
    expect(model.tail).toBe("");
  });

  test("The parts come from the source until it reports the parts of the element", () => {
    const owner = { inputValue: "New", getHintSource: (): IInputHintSource => source };
    const source = new SuggestionSource(() => owner.inputValue, "New York");
    const model = new InputHintModel(owner);
    expect(model.hasHint).toBe(true);
    expect(model.text).toBe("New");
    expect(model.tail).toBe(" York");

    const changed: Array<string> = [];
    model.onPropertyChanged.add((_, options) => { changed.push(options.name); });
    model.setParts({ text: "New Y", hint: "ork" });
    expect(model.text, "the element is ahead of the model").toBe("New Y");
    expect(model.tail).toBe("ork");
    expect(changed, "a renderer is notified").toEqual(["text", "tail"]);

    model.setParts({ text: "", hint: "" });
    expect(model.text, "an empty text is reported, not missing").toBe("");
    expect(model.tail).toBe("");

    model.setParts(undefined);
    expect(model.text, "the model is used again").toBe("New");
    expect(model.tail).toBe(" York");
  });

  test("A text question without a mask has no hint", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q1" }] });
    const q = survey.getQuestionByName("q1") as QuestionTextModel;
    q.value = "abc";
    expect(q.getHintSource()).toBeUndefined();
    expect(q.hintModel.hasHint).toBe(false);
    expect(q.hintModel.text).toBe("abc");
    expect(q.hintModel.tail).toBe("");
  });

  test("A text question can get a hint from a source other than a mask", () => {
    const q = new QuestionTextWithSuggestion("q1");
    q.value = "New";
    expect(q.maskTypeIsEmpty).toBe(true);
    expect(q.hintModel.hasHint).toBe(true);
    expect(q.hintModel.text).toBe("New");
    expect(q.hintModel.tail).toBe(" York");

    q.value = undefined;
    q.maskType = "pattern";
    q.maskSettings.fromJSON({ pattern: "999-99" });
    expect(q.hintModel.tail, "the mask is connected to the same model").toBe("___-__");

    q.maskType = "none";
    expect(q.hintModel.tail, "the other source is used again").toBe("New York");
  });
});
