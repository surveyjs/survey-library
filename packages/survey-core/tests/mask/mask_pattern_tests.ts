import { getMaskedValueByPattern, getUnmaskedValueByPattern, getLiterals, InputMaskPattern } from "../../src/mask/mask_pattern";
import { QuestionTextModel } from "../../src/question_text";
import { JsonObject } from "../../src/jsonobject";
import { settings } from "../../src/settings";

import { describe, test, expect } from "vitest";
describe("Pattern mask", () => {
  const pattern = "+9(999)-999-99-99";

  test("parsingMask simple pattern", () => {
    let result = getLiterals(pattern);
    expect(result.length).toBe(17);
    expect(result[0].type).toBe("const");
    expect(result[0].value).toBe("+");
    expect(result[1].type).toBe("regex");
    expect(result[1].value).toBe("9");
    expect(result[2].type).toBe("const");
    expect(result[2].value).toBe("(");
    expect(result[3].type).toBe("regex");
    expect(result[3].value).toBe("9");
  });

  test("parsingMask with fixed character", () => {
    let result = getLiterals("+\\9(999)-999-99-99");
    expect(result.length).toBe(17);
    expect(result[0].type).toBe("const");
    expect(result[0].value).toBe("+");
    expect(result[1].type).toBe("fixed");
    expect(result[1].value).toBe("9");
    expect(result[2].type).toBe("const");
    expect(result[2].value).toBe("(");
    expect(result[3].type).toBe("regex");
    expect(result[3].value).toBe("9");
  });

  test("parsingMask non-definition characters do not require escape", () => {
    let result = getLiterals("+1(999)-999-99-99");
    expect(result.length).toBe(17);
    expect(result[0].type, "+ is const (does not match any definition)").toBe("const");
    expect(result[0].value).toBe("+");
    expect(result[1].type, "1 is auto-fixed (matches digit definition)").toBe("fixed");
    expect(result[1].value).toBe("1");
    expect(result[2].type, "( is const").toBe("const");
    expect(result[2].value).toBe("(");
    expect(result[3].type).toBe("regex");
    expect(result[3].value).toBe("9");

    result = getLiterals("+\\1(999)-999-99-99");
    expect(result[1].type, "escaped 1 is also fixed").toBe("fixed");
    expect(result[1].value).toBe("1");
  });

  test("parsingMask: an escaped escape character is a literal backslash", () => {
    expect(getLiterals("9\\\\9")).toEqual([
      { type: "regex", value: "9" },
      { type: "const", value: "\\" },
      { type: "regex", value: "9" }
    ]);
    expect(getLiterals("\\\\")).toEqual([{ type: "const", value: "\\" }]);
    expect(getLiterals("\\\\\\9"), "an escaped backslash, then an escaped 9").toEqual([
      { type: "const", value: "\\" },
      { type: "fixed", value: "9" }
    ]);
  });

  test("parsingMask: a single escape character at the end of a pattern is dropped", () => {
    expect(getLiterals("99\\")).toEqual([
      { type: "regex", value: "9" },
      { type: "regex", value: "9" }
    ]);
    expect(getLiterals("\\")).toEqual([]);
  });

  test("parsingMask uses the configured escape character", () => {
    const oldEscapeChar = settings.maskSettings.patternEscapeChar;
    settings.maskSettings.patternEscapeChar = "!";
    try {
      expect(getLiterals("9!!9!9\\")).toEqual([
        { type: "regex", value: "9" },
        { type: "const", value: "!" },
        { type: "regex", value: "9" },
        { type: "fixed", value: "9" },
        { type: "const", value: "\\" }
      ]);
    } finally {
      settings.maskSettings.patternEscapeChar = oldEscapeChar;
    }
  });

  test("a pattern with an escaped backslash shows a literal backslash", () => {
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "9\\\\9";
    expect(maskInstance.getMaskedValue("12")).toBe("1\\2");
    expect(maskInstance.getUnmaskedValue("1\\2")).toBe("12");
    expect(maskInstance.getMaskedValue("1\\2"), "the shown backslash is not read as input").toBe("1\\2");
    let result = maskInstance.processInput({ insertedChars: "1", selectionStart: 0, selectionEnd: 0, prevValue: "_\\_", inputDirection: "forward" });
    expect(result.value, "type the first digit").toBe("1\\_");
    expect(result.caretPosition, "the caret skips the backslash").toBe(2);
    result = maskInstance.processInput({ insertedChars: "2", selectionStart: 2, selectionEnd: 2, prevValue: "1\\_", inputDirection: "forward" });
    expect(result.value, "type the second digit").toBe("1\\2");

    maskInstance.pattern = "\\\\";
    expect(maskInstance.getMaskedValue("")).toBe("\\");

    maskInstance.pattern = "\\\\\\9";
    expect(maskInstance.getMaskedValue("")).toBe("\\9");
  });

  test("a text question with an escaped backslash in its pattern stores the value without it", () => {
    const q = new QuestionTextModel("q1");
    q.maskType = "pattern";
    q.maskSettings.fromJSON({ pattern: "9\\\\9" });
    q.inputValue = "1\\2";
    expect(q.value).toBe("12");
    q.value = "34";
    expect(q.inputValue).toBe("3\\4");
  });

  test("get masked valid text matchWholeMask = true", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    expect(getMaskedValueByPattern("", pattern, true)).toBe("+*(***)-***-**-**");
    expect(getMaskedValueByPattern("1", pattern, true)).toBe("+1(***)-***-**-**");
    expect(getMaskedValueByPattern("1234", pattern, true)).toBe("+1(234)-***-**-**");
    expect(getMaskedValueByPattern("1234567", pattern, true)).toBe("+1(234)-567-**-**");
    expect(getMaskedValueByPattern("12345678910", pattern, true)).toBe("+1(234)-567-89-10");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get masked valid text matchWholeMask = false", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const customMask = "+1(999)-999-99-99";
    expect(getMaskedValueByPattern("", customMask, false)).toBe("+1(");
    expect(getMaskedValueByPattern("1", customMask, false)).toBe("+1(");
    expect(getMaskedValueByPattern("8", customMask, false)).toBe("+1(8");
    expect(getMaskedValueByPattern("+1", customMask, false)).toBe("+1(");
    expect(getMaskedValueByPattern("+18", customMask, false)).toBe("+1(8");
    expect(getMaskedValueByPattern("1234", customMask, false)).toBe("+1(234)-");
    expect(getMaskedValueByPattern("123456", customMask, false)).toBe("+1(234)-56");
    expect(getMaskedValueByPattern("123456789101", customMask, false)).toBe("+1(234)-567-89-10");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get masked valid text with fixed character", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const customMask = "+\\9(999)-999-99-99";
    expect(getMaskedValueByPattern("", customMask, true)).toBe("+9(***)-***-**-**");
    expect(getMaskedValueByPattern("9", customMask, true)).toBe("+9(***)-***-**-**");
    expect(getMaskedValueByPattern("123", customMask, true)).toBe("+9(123)-***-**-**");
    expect(getMaskedValueByPattern("9123", customMask, true)).toBe("+9(123)-***-**-**");
    expect(getMaskedValueByPattern("1234567891", customMask, true)).toBe("+9(123)-456-78-91");
    expect(getMaskedValueByPattern("9912", customMask, true)).toBe("+9(912)-***-**-**");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get masked valid text with fixed character in the middle string", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const customMask = "99+1(999)-999";
    expect(getMaskedValueByPattern("", customMask, false)).toBe("");
    expect(getMaskedValueByPattern("1", customMask, false)).toBe("1");
    expect(getMaskedValueByPattern("12", customMask, false)).toBe("12+1(");
    expect(getMaskedValueByPattern("123", customMask, false)).toBe("12+1(3");
    expect(getMaskedValueByPattern("11123", customMask, false)).toBe("11+1(23");
    expect(getMaskedValueByPattern("1234567891", customMask, false)).toBe("12+1(345)-678");
    expect(getMaskedValueByPattern("111123", customMask, false)).toBe("11+1(123)-");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get masked invalid text", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const resultMaskedText = "+*(***)-***-**-**";
    expect(getMaskedValueByPattern("", pattern, true)).toBe(resultMaskedText);
    expect(getMaskedValueByPattern("a", pattern, true)).toBe(resultMaskedText);
    expect(getMaskedValueByPattern("@", pattern, true)).toBe(resultMaskedText);
    expect(getMaskedValueByPattern(".", pattern, true)).toBe(resultMaskedText);
    expect(getMaskedValueByPattern("123456789101112", pattern, true)).toBe("+1(234)-567-89-10");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get masked value by formated text matchWholeMask = true", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    expect(getMaskedValueByPattern("+1***)-***-**-**", pattern, true)).toBe("+1(***)-***-**-**");
    expect(getMaskedValueByPattern("+1(234)-1***-**-**", pattern, true)).toBe("+1(234)-1**-**-**");
    expect(getMaskedValueByPattern("+1(234)-1567-89-10", pattern, true)).toBe("+1(234)-156-78-91");
    expect(getMaskedValueByPattern("+1(234)-67-89-10", pattern, true)).toBe("+1(234)-678-91-0*");
    expect(getMaskedValueByPattern("+1(2367-89-10", pattern, true)).toBe("+1(236)-789-10-**");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get masked value by formated text matchWholeMask = false", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const customMask = "+1(999)-999-99-99";
    expect(getMaskedValueByPattern("", customMask, false)).toBe("+1(");
    expect(getMaskedValueByPattern("+1(234)-1***-**-**", pattern, false)).toBe("+1(234)-1");
    expect(getMaskedValueByPattern("+1(234)-1567-89-10", pattern, false)).toBe("+1(234)-156-78-91");
    expect(getMaskedValueByPattern("+1(234)-67-89-10", pattern, false)).toBe("+1(234)-678-91-0");
    expect(getMaskedValueByPattern("+1(2367-89-10", pattern, false)).toBe("+1(236)-789-10-");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get unmasked value, matchWholeMask is true", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    expect(getUnmaskedValueByPattern("", pattern, true)).toBe("");
    expect(getUnmaskedValueByPattern("+*(***)-***-**-**", pattern, true)).toBe("");
    expect(getUnmaskedValueByPattern("+1(234)-567-**-**", pattern, true)).toBe("");
    expect(getUnmaskedValueByPattern("+1(234)-567-89-10", pattern, true)).toBe("12345678910");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get unmasked invalid value, matchWholeMask is true", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    expect(getUnmaskedValueByPattern("+.(***)-***-**-**", pattern, true)).toBe("");
    expect(getUnmaskedValueByPattern("+a(bcd)-567-**-**", pattern, true)).toBe("");
    expect(getUnmaskedValueByPattern("++(234)-567-89-10", pattern, true)).toBe("");
    expect(getUnmaskedValueByPattern("+1(234)-567-**-10", pattern, true)).toBe("");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get unmasked value, matchWholeMask is false", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    expect(getUnmaskedValueByPattern("+*(***)-***-**-**", pattern, false)).toBe("");
    expect(getUnmaskedValueByPattern("+1(234)-567-**-**", pattern, false)).toBe("1234567");
    expect(getUnmaskedValueByPattern("+1(234)-567-89-10", pattern, false)).toBe("12345678910");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("get unmasked invalid value, matchWholeMask is false", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    expect(getUnmaskedValueByPattern("+.(***)-***-**-**", pattern, false)).toBe("");
    expect(getUnmaskedValueByPattern("+a(bcd)-567-**-**", pattern, false)).toBe("");
    expect(getUnmaskedValueByPattern("++(234)-567-89-10", pattern, false)).toBe("");
    expect(getUnmaskedValueByPattern("+1(234)-567-**-10", pattern, false)).toBe("1234567");
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: insert characters", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "+1(999)-999-99-99";
    let result = maskInstance.processInput({ insertedChars: "3", selectionStart: 3, selectionEnd: 3, prevValue: "+1(***)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #1").toBe("+1(3**)-***-**-**");
    expect(result.caretPosition, "type #1").toBe(4);

    result = maskInstance.processInput({ insertedChars: "5", selectionStart: 5, selectionEnd: 5, prevValue: "+1(34*)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #2.1").toBe("+1(345)-***-**-**");
    expect(result.caretPosition, "type #2.1").toBe(8);

    result = maskInstance.processInput({ insertedChars: "6", selectionStart: 8, selectionEnd: 8, prevValue: "+1(345)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #2.2").toBe("+1(345)-6**-**-**");
    expect(result.caretPosition, "type #2.2").toBe(9);

    result = maskInstance.processInput({ insertedChars: "a", selectionStart: 8, selectionEnd: 8, prevValue: "+1(345)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #3").toBe("+1(345)-***-**-**");
    expect(result.caretPosition, "type #3").toBe(8);

    result = maskInstance.processInput({ insertedChars: "9", selectionStart: 8, selectionEnd: 8, prevValue: "+1(345)-678-10-11", inputDirection: "forward" });
    expect(result.value, "type #4").toBe("+1(345)-967-81-01");
    expect(result.caretPosition, "type #4").toBe(9);

    result = maskInstance.processInput({ insertedChars: "a", selectionStart: 8, selectionEnd: 8, prevValue: "+1(345)-678-10-11", inputDirection: "forward" });
    expect(result.value, "type #5").toBe("+1(345)-678-10-11");
    expect(result.caretPosition, "type #5").toBe(8);

    result = maskInstance.processInput({ insertedChars: "1", selectionStart: 17, selectionEnd: 17, prevValue: "+1(345)-678-10-11", inputDirection: "forward" });
    expect(result.value, "type #6").toBe("+1(345)-678-10-11");
    expect(result.caretPosition, "type #6").toBe(17);

    result = maskInstance.processInput({ insertedChars: "5", selectionStart: 9, selectionEnd: 9, prevValue: "+1(123)-467-89-7*", inputDirection: "forward" });
    expect(result.value, "type #7").toBe("+1(123)-456-78-97");
    expect(result.caretPosition, "type #7").toBe(10);
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: insert characters into beginning string", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "+1(999)-999-99-99";
    let result = maskInstance.processInput({ insertedChars: "1", selectionStart: 0, selectionEnd: 0, prevValue: "+1(***)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #1").toBe("+1(***)-***-**-**");
    expect(result.caretPosition, "type #1").toBe(3);

    result = maskInstance.processInput({ insertedChars: "+", selectionStart: 0, selectionEnd: 0, prevValue: "+1(***)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #2").toBe("+1(***)-***-**-**");
    expect(result.caretPosition, "type #2").toBe(3);

    result = maskInstance.processInput({ insertedChars: "a", selectionStart: 0, selectionEnd: 0, prevValue: "+1(***)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #3").toBe("+1(***)-***-**-**");
    expect(result.caretPosition, "type #3").toBe(3);

    result = maskInstance.processInput({ insertedChars: "8", selectionStart: 0, selectionEnd: 0, prevValue: "+1(***)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #4").toBe("+1(8**)-***-**-**");
    expect(result.caretPosition, "type #4").toBe(4);

    result = maskInstance.processInput({ insertedChars: "+18", selectionStart: 0, selectionEnd: 0, prevValue: "+1(***)-***-**-**", inputDirection: "forward" });
    expect(result.value, "type #5").toBe("+1(8**)-***-**-**");
    expect(result.caretPosition, "type #5").toBe(4);
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: insert characters into middle string", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "99+1(999)-999";
    let result = maskInstance.processInput({ insertedChars: "1", selectionStart: 2, selectionEnd: 2, prevValue: "56+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #1").toBe("56+1(***)-***");
    expect(result.caretPosition, "type #1").toBe(5);

    result = maskInstance.processInput({ insertedChars: "+", selectionStart: 2, selectionEnd: 2, prevValue: "56+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #2").toBe("56+1(***)-***");
    expect(result.caretPosition, "type #2").toBe(5);

    result = maskInstance.processInput({ insertedChars: "a", selectionStart: 2, selectionEnd: 2, prevValue: "56+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #3").toBe("56+1(***)-***");
    expect(result.caretPosition, "type #3").toBe(5);

    result = maskInstance.processInput({ insertedChars: "8", selectionStart: 2, selectionEnd: 2, prevValue: "56+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #4").toBe("56+1(8**)-***");
    expect(result.caretPosition, "type #4").toBe(6);

    result = maskInstance.processInput({ insertedChars: "+18", selectionStart: 2, selectionEnd: 2, prevValue: "56+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #5").toBe("56+1(8**)-***");
    expect(result.caretPosition, "type #5").toBe(6);

    result = maskInstance.processInput({ insertedChars: "1", selectionStart: 0, selectionEnd: 0, prevValue: "**+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #6").toBe("1*+1(***)-***");
    expect(result.caretPosition, "type #6").toBe(1);

    result = maskInstance.processInput({ insertedChars: "9", selectionStart: 0, selectionEnd: 0, prevValue: "**+1(***)-***", inputDirection: "forward" });
    expect(result.value, "type #7").toBe("9*+1(***)-***");
    expect(result.caretPosition, "type #7").toBe(1);

    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: delete characters", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "+1(999)-999-99-99";
    let result = maskInstance.processInput({ prevValue: "+1(34*)-***-**-**", selectionStart: 4, selectionEnd: 5, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "delete 4").toBe("+1(3**)-***-**-**");
    expect(result.caretPosition, "delete 4").toBe(4);

    result = maskInstance.processInput({ prevValue: "+1(345)-***-**-**", selectionStart: 5, selectionEnd: 6, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "key delete 5").toBe("+1(34*)-***-**-**");
    expect(result.caretPosition, "key delete 5").toBe(5);

    result = maskInstance.processInput({ prevValue: "+1(345)-891-**-**", selectionStart: 10, selectionEnd: 11, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "key delete 1").toBe("+1(345)-89*-**-**");
    expect(result.caretPosition, "key delete 1").toBe(10);

    result = maskInstance.processInput({ prevValue: "+1(345)-89*-**-**", selectionStart: 9, selectionEnd: 10, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "delete 9 ").toBe("+1(345)-8**-**-**");
    expect(result.caretPosition, "delete 9").toBe(9);

    result = maskInstance.processInput({ prevValue: "+1(345)-891-12-15", selectionStart: 8, selectionEnd: 9, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "delete 8").toBe("+1(345)-911-21-5*");
    expect(result.caretPosition, "delete 8").toBe(8);

    result = maskInstance.processInput({ prevValue: "+1(345)-891-11-12", selectionStart: 16, selectionEnd: 17, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "delete last character").toBe("+1(345)-891-11-1*");
    expect(result.caretPosition, "delete last character").toBe(16);

    result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 8, selectionEnd: 9, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "key delete 4").toBe("+1(123)-567-89-7*");
    expect(result.caretPosition, "key delete 4").toBe(8);
    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: delete characters by backspace", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "+1(999)-999-99-99";
    let result = maskInstance.processInput({ prevValue: "+1(34*)-***-**-**", selectionStart: 4, selectionEnd: 5, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "delete 4").toBe("+1(3**)-***-**-**");
    expect(result.caretPosition, "delete 4").toBe(4);

    result = maskInstance.processInput({ prevValue: "+1(345)-***-**-**", selectionStart: 7, selectionEnd: 8, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "backspace delete - after )").toBe("+1(345)-***-**-**");
    expect(result.caretPosition, "backspace delete - after )").toBe(7);

    result = maskInstance.processInput({ prevValue: "+1(345)-891-**-**", selectionStart: 11, selectionEnd: 12, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "backspace delete - after 1").toBe("+1(345)-891-**-**");
    expect(result.caretPosition, "backspace delete - after 1").toBe(11);

    result = maskInstance.processInput({ prevValue: "+1(345)-89*-**-**", selectionStart: 9, selectionEnd: 10, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "delete 9 ").toBe("+1(345)-8**-**-**");
    expect(result.caretPosition, "delete 9").toBe(9);

    result = maskInstance.processInput({ prevValue: "+1(345)-891-12-15", selectionStart: 8, selectionEnd: 9, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "delete 8").toBe("+1(345)-911-21-5*");
    expect(result.caretPosition, "delete 8").toBe(8);

    result = maskInstance.processInput({ prevValue: "+1(345)-891-11-12", selectionStart: 16, selectionEnd: 17, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "delete last character").toBe("+1(345)-891-11-1*");
    expect(result.caretPosition, "delete last character").toBe(16);

    result = maskInstance.processInput({ prevValue: "+1(***)-***-**-**", selectionStart: 0, selectionEnd: 0, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "delete first character").toBe("+1(***)-***-**-**");
    expect(result.caretPosition, "delete first character").toBe(0);

    result = maskInstance.processInput({ prevValue: "+1(***)-***-**-**", selectionStart: 0, selectionEnd: 1, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "delete +").toBe("+1(***)-***-**-**");
    expect(result.caretPosition, "delete +").toBe(0);

    result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 8, selectionEnd: 9, insertedChars: null, inputDirection: "backward" });
    expect(result.value, "key backspace 4").toBe("+1(123)-567-89-7*");
    expect(result.caretPosition, "key backspace 4").toBe(8);

    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: cut characters", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "+1(999)-999-99-99";
    let result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 9, selectionEnd: 14, insertedChars: null, inputDirection: "forward" });
    expect(result.value, "cut #1").toBe("+1(123)-497-**-**");
    expect(result.caretPosition, "cut #1").toBe(9);

    result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 9, selectionEnd: 11, insertedChars: "00", inputDirection: "forward" });
    expect(result.value, "cut + paste 2").toBe("+1(123)-400-78-97");
    expect(result.caretPosition, "cut + paste #2").toBe(12);

    result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 9, selectionEnd: 11, insertedChars: "000", inputDirection: "forward" });
    expect(result.value, "cut + paste 3").toBe("+1(123)-400-07-89");
    expect(result.caretPosition, "cut + paste #3").toBe(13);

    result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 8, selectionEnd: 11, insertedChars: "00", inputDirection: "forward" });
    expect(result.value, "cut + paste 4.0").toBe("+1(123)-007-89-7*");
    expect(result.caretPosition, "cut + paste #4.0").toBe(10);

    result = maskInstance.processInput({ prevValue: "+1(123)-456-78-97", selectionStart: 9, selectionEnd: 13, insertedChars: "00", inputDirection: "forward" });
    expect(result.value, "cut + paste 4").toBe("+1(123)-400-89-7*");
    expect(result.caretPosition, "cut + paste #4").toBe(12);

    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("pattern processInput: cut characters into middle string", () => {
    settings.maskSettings.patternPlaceholderChar = "*";
    const maskInstance = new InputMaskPattern();
    maskInstance.pattern = "99+1(999)-999";
    let result = maskInstance.processInput({ prevValue: "56+1(789)-123", selectionStart: 1, selectionEnd: 6, insertedChars: "2+14", inputDirection: "forward" });
    expect(result.value, "cut #1").toBe("52+1(489)-123");
    expect(result.caretPosition, "cut #1").toBe(6);

    result = maskInstance.processInput({ prevValue: "56+1(789)-123", selectionStart: 1, selectionEnd: 6, insertedChars: "000", inputDirection: "forward" });
    expect(result.value, "cut #2").toBe("50+1(008)-912");
    expect(result.caretPosition, "cut #2").toBe(7);

    result = maskInstance.processInput({ prevValue: "56+1(789)-123", selectionStart: 0, selectionEnd: 1, insertedChars: "000", inputDirection: "forward" });
    expect(result.value, "cut #3").toBe("00+1(067)-891");
    expect(result.caretPosition, "cut #3").toBe(6);

    settings.maskSettings.patternPlaceholderChar = "_";
  });

  test("Serialize InputMaskPattern properties", () => {
    const q = new QuestionTextModel("q1");
    const jsonObject = new JsonObject();
    let json = jsonObject.toJsonObject(q);
    expect(json, "empty mask").toEqual({ name: "q1" });

    q.maskType = "pattern";
    json = jsonObject.toJsonObject(q);
    expect(json, "empty pattern").toEqual({ name: "q1", maskType: "pattern" });

    q.maskSettings["pattern"] = "9999-9999";
    json = jsonObject.toJsonObject(q);
    expect(json, "set pattern pattern").toEqual({
      name: "q1",
      maskType: "pattern",
      maskSettings: {
        pattern: "9999-9999"
      }
    });

    q.maskSettings.saveMaskedValue = true;
    json = jsonObject.toJsonObject(q);
    expect(json, "saveMaskedValue pattern").toEqual({
      name: "q1",
      maskType: "pattern",
      maskSettings: {
        saveMaskedValue: true,
        pattern: "9999-9999"
      }
    });
  });

  test("Deserialize InputMaskPattern properties", () => {
    const q = new QuestionTextModel("q1");
    const jsonObject = new JsonObject();
    jsonObject.toObject({ name: "q1" }, q);
    let maskSettings = q.maskSettings as InputMaskPattern;
    expect(q.maskType).toBe("none");
    expect(maskSettings.getType()).toBe("masksettings");

    jsonObject.toObject({ name: "q1", maskType: "pattern" }, q);
    maskSettings = q.maskSettings as InputMaskPattern;
    expect(q.maskType).toBe("pattern");
    expect(maskSettings.getType(), "patternmask type").toBe("patternmask");
    expect(maskSettings.pattern, "pattern pattern").toBeUndefined();
    expect(maskSettings.saveMaskedValue, "pattern saveMaskedValue").toBe(false);

    jsonObject.toObject({
      name: "q1",
      maskType: "pattern",
      maskSettings: {
        saveMaskedValue: true,
        pattern: "9999-9999",
      }
    }, q);
    maskSettings = q.maskSettings as InputMaskPattern;
    expect(q.maskType).toBe("pattern");
    expect(maskSettings.getType(), "patternmask type").toBe("patternmask");
    expect(maskSettings.pattern, "pattern pattern").toBe("9999-9999");
    expect(maskSettings.saveMaskedValue, "pattern saveMaskedValue").toBe(true);
  });

  test("getMaskedTextParts splits a masked text at the first unfilled position", () => {
    const mask = new InputMaskPattern();
    mask.pattern = "+1(999)-999-99-99";
    expect(mask.hasMaskHint(), "a pattern mask renders a hint").toBe(true);
    expect(mask.getMaskedTextParts("+1(12_)-___-__-__"), "an incomplete text").toEqual({ text: "+1(12", hint: "_)-___-__-__" });
    expect(mask.getMaskedTextParts("+1(123)-___-__-__"), "the literals after a filled group are filled").toEqual({ text: "+1(123)-", hint: "___-__-__" });
    expect(mask.getMaskedTextParts("+1(___)-___-__-__"), "the empty mask keeps its leading literals").toEqual({ text: "+1(", hint: "___)-___-__-__" });
    expect(mask.getMaskedTextParts(""), "an empty text is the empty mask").toEqual({ text: "+1(", hint: "___)-___-__-__" });
    expect(mask.getMaskedTextParts("+1(123)-456-78-90"), "a complete text").toEqual({ text: "+1(123)-456-78-90", hint: "" });
    expect(mask.getMaskedTextParts("abc"), "a text the mask does not render stays as it is").toEqual({ text: "abc", hint: "" });

    mask.pattern = "999-99";
    expect(mask.getMaskedTextParts("___-__"), "a pattern that starts with a placeholder").toEqual({ text: "", hint: "___-__" });
  });

  test("getFullMaskedText restores the whole masked text from its filled part", () => {
    const mask = new InputMaskPattern();
    mask.pattern = "+1(999)-999-99-99";
    expect(mask.getFullMaskedText("+1(12"), "an incomplete text").toBe("+1(12_)-___-__-__");
    expect(mask.getFullMaskedText("+1("), "the leading literals").toBe("+1(___)-___-__-__");
    expect(mask.getFullMaskedText(""), "an empty text").toBe("+1(___)-___-__-__");
    expect(mask.getFullMaskedText("+1(12_)-___-__-__"), "a whole text stays as it is").toBe("+1(12_)-___-__-__");

    mask.pattern = "999-\\9-99";
    expect(mask.getFullMaskedText("123-9-"), "a digit literal is not taken for an entered digit").toBe("123-9-__");
    expect(mask.getMaskedTextParts("12_-9-__"), "a digit literal in the hint").toEqual({ text: "12", hint: "_-9-__" });
  });
});
