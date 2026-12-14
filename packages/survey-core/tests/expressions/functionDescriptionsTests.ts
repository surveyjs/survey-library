import { FunctionFactory, IFunctionRegistration, registerFunction } from "../../src/functionsfactory";
import { surveyLocalization } from "../../src/surveyStrings";
import { englishStrings } from "../../src/localization/english";
import { SurveyTestStubs } from "../../src/tester/test-stubs";
import { SurveyModel } from "../../src/survey";

import { describe, test, expect, afterEach } from "vitest";

const ageText = "Calculates the number of full years since a birth date.";
const birthdateText = "The date of birth, usually read from a question such as {birthdate}.";
const factory = FunctionFactory.Instance;

// A built-in as stored: its descriptions live in the English strings, so a restored copy has none
function saveBuiltIn(name: string): IFunctionRegistration {
  const reg = factory.getRegistrations().filter(r => r.name === name)[0];
  delete reg.description;
  (reg.parameters || []).forEach(p => delete p.description);
  return reg;
}

describe("Function descriptions", () => {
  const savedHook = surveyLocalization.onGetExternalString;
  afterEach(() => {
    surveyLocalization.onGetExternalString = savedHook;
  });

  test("English comes from the English strings", () => {
    expect(factory.getFunctionDescription("age")).toBe(ageText);
    expect(factory.getParameterDescription("age", "birthdate")).toBe(birthdateText);
    expect(factory.getFunctionDescription("age", "en")).toBe(ageText);
    expect(factory.getFunctionDescription("age", "")).toBe(ageText);
    expect(factory.getFunctionDescription("age", null)).toBe(ageText);
    expect(factory.getFunctionDescription("age", "en-GB")).toBe(ageText);
    expect(factory.getParameterDescription("age", "birthdate", "en-GB")).toBe(birthdateText);
  });
  test("English does not ask onGetExternalString", () => {
    const asked: Array<string> = [];
    surveyLocalization.onGetExternalString = (name: string, locale: string): string => { asked.push(name + ":" + locale); return "external"; };
    expect(factory.getFunctionDescription("age", "en")).toBe(ageText);
    expect(factory.getFunctionDescription("age", "")).toBe(ageText);
    expect(factory.getParameterDescription("age", "birthdate", "en-GB")).toBe(birthdateText);
    expect(asked).toEqual([]);
  });
  test("a custom function's registered description", () => {
    registerFunction({
      name: "fdCustom", func: () => 1, description: "Custom text",
      parameters: [{ name: "a", description: "Param text" }, { name: "b" }],
    });
    expect(factory.getFunctionDescription("fdCustom")).toBe("Custom text");
    expect(factory.getParameterDescription("fdCustom", "a")).toBe("Param text");
    expect(factory.getParameterDescription("fdCustom", "b")).toBeUndefined();
    const reg = factory.getRegistrations().filter(r => r.name === "fdCustom")[0];
    expect(reg.description).toBe("Custom text");
    expect(reg.parameters).toEqual([{ name: "a", description: "Param text" }, { name: "b" }]);
    factory.unregister("fdCustom");
  });
  test("a built-in re-registered with a description wins over the English strings", () => {
    const saved = saveBuiltIn("age");
    registerFunction({ ...saved, description: "My age", parameters: [{ name: "birthdate", type: "date", description: "My birthdate" }] });
    expect(factory.getFunctionDescription("age")).toBe("My age");
    expect(factory.getParameterDescription("age", "birthdate")).toBe("My birthdate");
    expect(factory.getRegistrations().filter(r => r.name === "age")[0].description).toBe("My age");
    // an empty description falls back to the English strings
    registerFunction({ ...saved, description: "", parameters: [{ name: "birthdate", type: "date", description: "" }] });
    expect(factory.getFunctionDescription("age")).toBe(ageText);
    expect(factory.getParameterDescription("age", "birthdate")).toBe(birthdateText);
    const reg = factory.getRegistrations().filter(r => r.name === "age")[0];
    expect(reg.description).toBe(ageText);
    expect(reg.parameters[0].description).toBe(birthdateText);
    registerFunction(saved);
    expect(factory.getFunctionDescription("age")).toBe(ageText);
  });
  test("getRegistrations fills copies and never the stored registration", () => {
    const parameters = [{ name: "birthdate", type: "date" }];
    const saved = saveBuiltIn("age");
    registerFunction({ ...saved, parameters: parameters });
    const reg = factory.getRegistrations().filter(r => r.name === "age")[0];
    expect(reg.parameters).toEqual([{ name: "birthdate", type: "date", description: birthdateText }]);
    expect(parameters).toEqual([{ name: "birthdate", type: "date" }]);
    registerFunction(saved);
  });
  test("a custom English dictionary set up with setupLocale keeps the built-in descriptions", () => {
    const en = surveyLocalization.locales["en"];
    const names = { ...surveyLocalization.localeNames };
    const namesInEnglish = { ...surveyLocalization.localeNamesInEnglish };
    try {
      surveyLocalization.setupLocale({ localeCode: "en", strings: { pagePrevText: "Back" }, nativeName: "English", englishName: "English" });
      expect(factory.getFunctionDescription("age")).toBe(ageText);
      expect(factory.getParameterDescription("age", "birthdate", "en")).toBe(birthdateText);
    } finally {
      surveyLocalization.locales["en"] = en;
      surveyLocalization.localeNames = names;
      surveyLocalization.localeNamesInEnglish = namesInEnglish;
    }
  });
  test("a locale's own strings win; a regional locale falls back to its base locale", () => {
    const de = surveyLocalization.locales["de"];
    expect(de, "the Vitest setup imports German").toBeTruthy();
    const asked: Array<string> = [];
    surveyLocalization.onGetExternalString = (name: string, locale: string): string => { asked.push(name + ":" + locale); return "external"; };
    de.expressionFunctions = { age: { description: "Alter", params: { birthdate: "Geburtsdatum" } } };
    try {
      expect(factory.getFunctionDescription("age", "de")).toBe("Alter");
      expect(factory.getParameterDescription("age", "birthdate", "de")).toBe("Geburtsdatum");
      expect(factory.getFunctionDescription("age", "de-AT")).toBe("Alter");
      expect(factory.getParameterDescription("age", "birthdate", "de-AT")).toBe("Geburtsdatum");
      expect(asked).toEqual([]);
    } finally {
      delete de.expressionFunctions;
    }
  });
  test("with no locale string, onGetExternalString is asked and its answer wins", () => {
    const asked: Array<string> = [];
    surveyLocalization.onGetExternalString = (name: string, locale: string): string => {
      asked.push(name + ":" + locale);
      return name === "expressionFunctions.age.description" ? "Alter (Creator)" : name === "expressionFunctions.age.params.birthdate" ? "Geburtsdatum (Creator)" : undefined;
    };
    expect(factory.getFunctionDescription("age", "de")).toBe("Alter (Creator)");
    expect(factory.getParameterDescription("age", "birthdate", "de-AT")).toBe("Geburtsdatum (Creator)");
    expect(asked).toEqual(["expressionFunctions.age.description:de", "expressionFunctions.age.params.birthdate:de-AT"]);
  });
  test("an empty external answer falls through to the registration, then the English strings", () => {
    surveyLocalization.onGetExternalString = (): string => "";
    expect(factory.getFunctionDescription("age", "de")).toBe(ageText);
    expect(factory.getParameterDescription("age", "birthdate", "de")).toBe(birthdateText);
    expect(factory.getFunctionDescription("age", "xx")).toBe(ageText);
    registerFunction({ name: "fdCustomDe", func: () => 1, description: "Custom text", parameters: [{ name: "a", description: "Param text" }] });
    expect(factory.getFunctionDescription("fdCustomDe", "de")).toBe("Custom text");
    expect(factory.getParameterDescription("fdCustomDe", "a", "de")).toBe("Param text");
    surveyLocalization.onGetExternalString = (): string => "Translated";
    expect(factory.getFunctionDescription("fdCustomDe", "de")).toBe("Translated");
    factory.unregister("fdCustomDe");
  });
  test("a name with a dot is not sent to onGetExternalString", () => {
    const asked: Array<string> = [];
    surveyLocalization.onGetExternalString = (name: string): string => { asked.push(name); return "external"; };
    registerFunction({ name: "fd.dotted", func: () => 1, description: "Dotted", parameters: [{ name: "a.b", description: "Dotted param" }] });
    expect(factory.getFunctionDescription("fd.dotted", "de")).toBe("Dotted");
    expect(factory.getParameterDescription("fd.dotted", "a.b", "de")).toBe("Dotted param");
    expect(factory.getParameterDescription("age", "a.b", "de")).toBeUndefined();
    expect(asked).toEqual([]);
    factory.unregister("fd.dotted");
  });
  test("not found", () => {
    ["en", "de"].forEach(locale => {
      expect(factory.getFunctionDescription("fdUnknown", locale), locale).toBeUndefined();
      expect(factory.getParameterDescription("age", "fdUnknown", locale), locale).toBeUndefined();
      expect(factory.getParameterDescription("age", "", locale), locale).toBeUndefined();
      expect(factory.getFunctionDescription("", locale), locale).toBeUndefined();
      ["toString", "constructor", "hasOwnProperty", "__proto__"].forEach(name => {
        expect(factory.getFunctionDescription(name, locale), name + ":" + locale).toBeUndefined();
        expect(factory.getParameterDescription(name, "x", locale), name + ":" + locale).toBeUndefined();
        expect(factory.getParameterDescription("age", name, locale), "age." + name + ":" + locale).toBeUndefined();
      });
    });
    expect(factory.getFunctionDescription("age", "toString")).toBe(ageText);
  });
  test("a stubbed and restored built-in keeps its descriptions", () => {
    const stubs = new SurveyTestStubs({ age: { result: 42 } }, {});
    const survey = new SurveyModel({ elements: [{ type: "expression", name: "q1", expression: "age({birthdate})" }] });
    stubs.install();
    stubs.attach(survey);
    try {
      expect(factory.run("age", ["2000-01-01"], { survey: survey }, [])).toBe(42);
      expect(factory.getFunctionDescription("age")).toBe(ageText);
    } finally {
      stubs.dispose();
    }
    expect(factory.getFunctionDescription("age")).toBe(ageText);
    expect(factory.getParameterDescription("age", "birthdate")).toBe(birthdateText);
    const reg = factory.getRegistrations().filter(r => r.name === "age")[0];
    expect(reg.description).toBe(ageText);
    expect(reg.parameters).toEqual([{ name: "birthdate", type: "date", description: birthdateText }]);
    expect(factory.run("age", [new Date(2000, 0, 1)], {}, []) > 20).toBe(true);
  });
  test("englishStrings is the default English dictionary", () => {
    expect(surveyLocalization.locales["en"]).toBe(englishStrings);
  });
});
