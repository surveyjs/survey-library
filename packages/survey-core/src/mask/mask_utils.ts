import { JsonMetadataClass, Serializer } from "../jsonobject";

export var numberDefinition = /[0-9]/;

// Letters of the right-to-left scripts in current use (Hebrew, Arabic, Syriac, Thaana, NKo, Samaritan,
// Mandaic, Adlam), selected by Unicode script property so the presentation forms and the supplementary
// planes are covered. Only letters count: the digits, marks and punctuation of these scripts (Arabic-Indic
// digits, the Arabic decimal and thousands separators, the harakat) are numeric, neutral or combining and
// do not reverse a field order. Historic right-to-left scripts are not classified.
// A mask asks this about the text it renders by itself (literals, separators, affixes, placeholder
// symbols) to decide whether it may declare its content a left-to-right run. It is never asked about
// a respondent value or about a pattern definition regex, which cannot be inspected for the scripts it admits.
const strongRtlRegex = /(?=\p{L})[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Mandaic}\p{Script=Adlam}]/u;
export function hasStrongRtlText(text: string): boolean {
  return typeof text === "string" && strongRtlRegex.test(text);
}

// Arabic-Indic (U+0660-U+0669) and extended Arabic-Indic (U+06F0-U+06F9) digits, which the Arabic
// and Persian keyboard layouts produce. The mask grammar knows ASCII digits only, so the input
// element adapter maps these positionally before the text reaches processInput; a mask itself
// keeps an ASCII contract. Every other character passes through unchanged, and so does a null
// event.data. No locale-sensitive normalization is used: it could alter unrelated characters.
const localizedDigitRegex = /[\u0660-\u0669\u06F0-\u06F9]/g;
export function normalizeInputDigits(text: string | null): string | null {
  if (typeof text !== "string") return text;
  return text.replace(localizedDigitRegex, (ch: string): string => {
    const code = ch.charCodeAt(0);
    const digit = code >= 0x06F0 ? code - 0x06F0 : code - 0x0660;
    return String.fromCharCode(0x30 + digit);
  });
}

export interface IMaskedInputResult {
  value: string;
  caretPosition: number;
  cancelPreventDefault?: boolean;
}

export interface ITextInputParams {
  prevValue: string;
  selectionStart: number;
  selectionEnd: number;
  insertedChars: string | null;
  inputDirection?: "forward" | "backward";
}

// Carries the question state that a locale change may have to re-render. The mask reads the
// entered text and writes back what the question should display and store.
export interface IMaskLocaleChange {
  // an incomplete entry, which is displayed but not stored in the question value
  enteredText?: string;
  // output only: the saved text the mask regenerated from its unmasked value
  value?: any;
}

// A masked text split at the first unfilled position: the entered part, which keeps the literals
// already passed, and the hint of placeholder symbols and literals that follows it.
export interface IMaskedTextParts {
  text: string;
  hint: string;
}

export interface IInputMask {
  getMaskedValue(src: any): string;
  getUnmaskedValue(src: string): any;
  processInput(args: ITextInputParams): IMaskedInputResult;
  getTextAlignment(): "left" | "right" | "auto";
  getInputDirection(): "ltr" | "auto";
}

export function getAvailableMaskTypeChoices() {
  const classes = Serializer.getChildrenClasses("masksettings") || [];
  const choices = classes.map((cl: JsonMetadataClass) => {
    let value = cl.name;
    if (cl.name.indexOf("mask") !== -1) {
      value = value.slice(0, value.indexOf("mask"));
    }
    return value;
  });
  choices.unshift("none");
  return choices;
}