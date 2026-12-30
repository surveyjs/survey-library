import { settings } from "../settings";
import { Serializer } from "../jsonobject";
import { property } from "../decorators";
import { InputMaskBase } from "./mask_base";
import { IMaskedInputResult, IMaskedTextParts, ITextInputParams } from "./mask_utils";
import { ILoadFromJSONOptions } from "../base-interfaces";

export interface IMaskLiteral {
  type: "const" | "regex" | "fixed";
  value: any;
}

function matchesAnyDefinition(char: string): boolean {
  const definitions = settings.maskSettings.patternDefinitions;
  for (const key in definitions) {
    if (char.match(definitions[key])) {
      return true;
    }
  }
  return false;
}

function getNonDefinitionType(char: string): "const" | "fixed" {
  return matchesAnyDefinition(char) ? "fixed" : "const";
}

export function getLiterals(pattern: string): Array<IMaskLiteral> {
  const result: Array<IMaskLiteral> = [];
  let prevCharIsEscaped = false;
  const definitionsKeys = Object.keys(settings.maskSettings.patternDefinitions);

  const escapeChar = settings.maskSettings.patternEscapeChar;

  for (let index = 0; index < pattern.length; index++) {
    const currentChar = pattern[index];
    if (currentChar === escapeChar && !prevCharIsEscaped) {
      prevCharIsEscaped = true;
    } else if (currentChar === escapeChar) {
      // An escaped escape character is shown as is. It is typed like an unescaped non-definition
      // character, so the default "\" is "const" and is not stored in the value.
      prevCharIsEscaped = false;
      result.push({ type: getNonDefinitionType(currentChar), value: currentChar });
    } else if (prevCharIsEscaped) {
      prevCharIsEscaped = false;
      result.push({ type: "fixed", value: currentChar });
    } else {
      const type = definitionsKeys.indexOf(currentChar) !== -1 ? "regex" : getNonDefinitionType(currentChar);
      result.push({ type, value: currentChar });
    }
  }

  return result;
}

function getFirstMatch(str: string, strIndex: number, literal: IMaskLiteral): number {
  const currentDefinition = settings.maskSettings.patternDefinitions[literal.value];
  while(strIndex < str.length) {
    if (str[strIndex].match(currentDefinition)) {
      return strIndex;
    }
    strIndex++;
  }
  return strIndex;
}

export function getMaskedValueByPattern(src: string, pattern: string | Array<IMaskLiteral>, matchWholeMask: boolean): string {
  const input = (src === undefined || src === null) ? "" : src;
  let result = "";
  let strIndex = 0;
  const literals: Array<IMaskLiteral> = (typeof pattern === "string") ? getLiterals(pattern) : pattern;

  for (let maskIndex = 0; maskIndex < literals.length; maskIndex++) {
    switch(literals[maskIndex].type) {
      case "regex" :
        if (strIndex < input.length) {
          strIndex = getFirstMatch(input, strIndex, literals[maskIndex]);
        }
        if (strIndex < input.length) {
          result += input[strIndex];
        } else if (matchWholeMask) {
          result += settings.maskSettings.patternPlaceholderChar;
        } else {
          return result;
        }

        strIndex++;
        break;

      case "const":
      case "fixed":
        result += literals[maskIndex].value;
        if (literals[maskIndex].value === input[strIndex]) {
          strIndex++;
        }
        break;
    }
  }
  return result;
}

export function getUnmaskedValueByPattern(str: string, pattern: string | Array<IMaskLiteral>, matchWholeMask: boolean, skipFixedChar = false): string {
  let result = "";
  if (!str) return result;

  let literals: Array<IMaskLiteral> = (typeof pattern === "string") ? getLiterals(pattern) : pattern;
  for (let index = 0; index < literals.length; index++) {
    if (literals[index].type === "fixed" && !skipFixedChar) {
      result += literals[index].value;
    } if (literals[index].type === "regex") {
      const currentDefinition = settings.maskSettings.patternDefinitions[literals[index].value];
      if (!!str[index] && str[index].match(currentDefinition)) {
        result += str[index];
      } else if (matchWholeMask) {
        result = "";
        break;
      } else {
        break;
      }
    }
  }
  return result;
}

/**
 * A class that describes an input mask of the `"pattern"` [`maskType`](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model#maskType).
 *
 * The following code shows how to specify the properties of this class within a survey JSON schema:
 *
 * ```js
 * const surveyJson = {
 *   "elements": [{
 *     "name": "textquestion1",
 *     "type": "text",
 *     "maskType": "pattern",
 *     "maskSettings": {
 *       // Specify the properties of a pattern input mask here
 *     }
 *   }]
 * }
 * ```
 *
 * [Demo: Masked Input Fields](https://surveyjs.io/form-library/examples/masked-input-fields/ (linkStyle))
 */
export class InputMaskPattern extends InputMaskBase {
  private literals: Array<IMaskLiteral> = [];

  /**
   * A pattern for the input value.
   *
   * If you set the [`maskType`](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model#maskType) to `"pattern"`, the mask can contain string literals and the following placeholders:
   *
   * - `9` - A digit.
   * - `a` - An upper- or lower-case letter.
   * - `#` - A digit or an upper- or lower-case letter.
   *
   * Characters not listed above are treated as literals automatically. Use backslash `\` to escape a definition character and insert it as a literal (e.g., `\9` inserts a literal `9`).
   *
   * Example: `+1(999)-999-99-99`
   *
   * If you set the [`maskType`](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model#maskType) to `"datetime"`, the mask can contain separator characters and the following placeholders:
   *
   * - `m` - Month number.
   * - `mm` - Month number, with a leading zero for single-digit values.
   * - `d` - Day of the month.
   * - `dd` - Day of the month, with a leading zero for single-digit values.
   * - `yy` - Last two digits of the year.
   * - `yyyy` - A four-digit year.
   * - `H` - Hours in 24-hour format.
   * - `HH` - Hours in 24-hour format, with a leading zero for single-digit values.
   * - `h` - Hours in 12-hour format.
   * - `hh` - Hours in 12-hour format, with a leading zero for single-digit values.
   * - `MM` - Minutes.
   * - `ss` - Seconds.
   * - `TT` - 12-hour clock period in uppercase (AM/PM).
   * - `tt` - 12-hour clock period in lowercase (am/pm).
   *
   * Example: `mm/dd/yyyy HH:MM:ss`
   *
   * The pattern syntax is locale-independent&mdash;the placeholders above keep their meaning in every locale. However, the characters displayed for unfilled placeholders may be localized.
   *
   * A `"datetime"` mask inherits its default format from the survey's [`regionalFormat`](/form-library/documentation/api-reference/survey-data-model#regionalFormat) settings and format locale. Setting an explicit `pattern` overrides those default formats.
   *
   * [Demo: Masked Input Fields](https://surveyjs.io/form-library/examples/masked-input-fields/ (linkStyle))
   * @see [settings.maskSettings](https://surveyjs.io/form-library/documentation/api-reference/settings#maskSettings)
   */
  @property() pattern: string;

  protected updateLiterals(): void {
    this.literals = getLiterals(this.pattern || "");
    this.emptyMaskCache = undefined;
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    if (name === "pattern") {
      this.updateLiterals();
    }
    // the base re-reads the saved text, so it comes after the literals
    super.onPropertyValueChanged(name, oldValue, newValue);
  }

  public getType(): string {
    return "patternmask";
  }
  public getInputDirection(): "ltr" | "auto" {
    return this.getInputDirectionByLiterals();
  }
  protected getLiteralText(): string {
    return (this.literals || []).filter(l => l.type !== "regex").map(l => l.value).join("");
  }

  public fromJSON(json: any, options?: ILoadFromJSONOptions): void {
    super.fromJSON(json, options);
    this.updateLiterals();
  }

  public _getMaskedValue(src: string, matchWholeMask: boolean = false): string {
    const input = (src === undefined || src === null) ? "" : src;
    return getMaskedValueByPattern(input, this.literals, matchWholeMask);
  }
  public _getUnmaskedValue(src: string, matchWholeMask: boolean = false): string {
    const input = (src === undefined || src === null) ? "" : src;
    return getUnmaskedValueByPattern(input, this.literals, matchWholeMask);
  }
  public processInput(args: ITextInputParams): IMaskedInputResult {
    const result = { value: args.prevValue, caretPosition: args.selectionEnd, cancelPreventDefault: false };
    if (!args.insertedChars && args.selectionStart === args.selectionEnd) {
      return result;
    }

    const leftPart = args.prevValue.slice(0, args.selectionStart) + (args.insertedChars || "");
    const leftPartUnmasked = getUnmaskedValueByPattern(args.prevValue.slice(0, args.selectionStart), this.literals.slice(0, args.selectionStart), false);
    const rightPartUnmasked = getUnmaskedValueByPattern(args.prevValue.slice(args.selectionEnd), this.literals.slice(args.selectionEnd), false, true);
    result.value = this._getMaskedValue(leftPartUnmasked + (args.insertedChars || "") + rightPartUnmasked, true);

    if (!args.insertedChars && args.inputDirection === "backward") {
      result.caretPosition = args.selectionStart;
    } else {
      result.caretPosition = this._getMaskedValue(leftPart).length;
    }

    return result;
  }
  public getMaskedValue(src: any): string {
    return this._getMaskedValue(src, true);
  }
  public getUnmaskedValue(src: string): any {
    return this._getUnmaskedValue(src, true);
  }
  public hasMaskHint(): boolean { return true; }
  // A text of another length is not rendered by this mask (a saved text it can't read), so it stays as it is.
  // the placeholder char is a global setting, so it is a part of the cache key
  private emptyMaskCache: { placeholderChar: string, text: string } | undefined;
  private get emptyMaskedText(): string {
    const placeholderChar = settings.maskSettings.patternPlaceholderChar;
    if (this.emptyMaskCache?.placeholderChar !== placeholderChar) {
      this.emptyMaskCache = { placeholderChar: placeholderChar, text: this._getMaskedValue("", true) };
    }
    return this.emptyMaskCache.text;
  }
  public getMaskedTextParts(text: string): IMaskedTextParts {
    const emptyText = this.emptyMaskedText;
    const full = text || emptyText;
    if (full.length !== emptyText.length) return { text: full, hint: "" };
    const placeholderChar = settings.maskSettings.patternPlaceholderChar;
    let firstUnfilled = -1;
    let hasEnteredChar = false;
    for (let index = 0; index < this.literals.length && index < full.length; index++) {
      if (this.literals[index].type !== "regex") continue;
      if (full[index] === placeholderChar) {
        if (firstUnfilled < 0) firstUnfilled = index;
      } else {
        hasEnteredChar = true;
      }
    }
    // Leading literals are not an entry. Until a slot is filled the whole mask is the hint.
    if (!hasEnteredChar) return { text: "", hint: full };
    if (firstUnfilled >= 0) return { text: full.slice(0, firstUnfilled), hint: full.slice(firstUnfilled) };
    return { text: full, hint: "" };
  }
  // Where the caret inserts into a mask whose filled part is empty. Leading literals stay in the hint.
  public getFirstEditablePosition(): number {
    for (let index = 0; index < this.literals.length; index++) {
      if (this.literals[index].type === "regex") return index;
    }
    return 0;
  }
  // Every literal renders as one character, so the positions after a filled part render as in
  // the empty mask. Masking the text again would take a digit literal for an entered digit.
  public getFullMaskedText(text: string): string {
    const src = text || "";
    const emptyText = this.emptyMaskedText;
    return src.length >= emptyText.length ? src : src + emptyText.slice(src.length);
  }
}

Serializer.addClass(
  "patternmask",
  [
    { name: "pattern" },
  ],
  function () {
    return new InputMaskPattern();
  },
  "masksettings"
);