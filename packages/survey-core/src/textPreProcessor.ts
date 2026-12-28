import { Helpers } from "./helpers";
import { ISurvey, ITextProcessor, ITextProcessorProp, ITextProcessorResult } from "./base-interfaces";
import { IObjectValueContext, ValueGetter } from "./conditions/conditionProcessValue";
import { settings } from "./settings";

export class TextPreProcessorItem {
  public start: number;
  public end: number;
}

export class TextPreProcessorValue {
  constructor(public name: string, public returnDisplayValue: boolean) {
    this.isExists = false;
  }
  public value: any;
  public isExists: boolean;
  public element: any;
}

// "=" is encoded everywhere: without it a value can't add an event handler, wherever the placeholder is in a tag
const htmlEntities: { [index: string]: string } = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;", "=": "&#61;" };
// "javascript:" the way browsers read it: they skip control characters and spaces.
// An unquoted attribute has them encoded (&#9;)
const scriptUrlRegex = new RegExp("^" + "javascript:".split("").map(ch => "(?:[\\x00-\\x20]|&#\\d+;)*" + ch).join(""), "i");

// Encodes a value inserted into HTML markup between textBefore and textAfter
function encodeHtmlValue(value: any, textBefore: string, textAfter: string): string {
  let res = String(value).replace(/[&<>"'=]/g, ch => htmlEntities[ch]);
  // Is it inside an attribute value? The last "=" is enough: a script URL has no "=" before its scheme
  const attr = /^\s*(?:"([^"]*)|'([^']*)|([^\s"'>]*))$/.exec(textBefore.substring(textBefore.lastIndexOf("=") + 1));
  if (!attr || textBefore.indexOf("=") < 0) return res;
  if (attr[3] !== undefined) {
    // No quotes: a space would end the value and start a new attribute
    res = res.replace(/[\s`]/g, ch => "&#" + ch.charCodeAt(0) + ";");
  }
  const start = attr[1] || attr[2] || attr[3] || "";
  // Script URLs written by the survey author are kept
  if (!scriptUrlRegex.test(start) && scriptUrlRegex.test(start + res + textAfter)) {
    res = "unsafe:" + res;
  }
  return res;
}

export class TextPreProcessor implements ITextProcessor {
  private _unObservableValues: any = [undefined];
  private get hasAllValuesOnLastRunValue(): boolean {
    return this._unObservableValues[0];
  }
  private set hasAllValuesOnLastRunValue(val: boolean) {
    this._unObservableValues[0] = val;
  }
  public onProcess: (textValue: TextPreProcessorValue) => void;
  public process(text: string, returnDisplayValue?: boolean, doEncoding?: boolean,
    replaceUndefinedValues?: boolean, encodeHtml?: boolean): string {
    this.hasAllValuesOnLastRunValue = true;
    if (!text) return text;
    if (!this.canProcess()) return text;
    const items = TextPreProcessor.getItems(text);
    const startLen = settings.expressionVariableDelimiters.start.length;
    const endLen = settings.expressionVariableDelimiters.end.length;
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      const name = TextPreProcessor.getName(text.substring(item.start + startLen, item.end + 1 - endLen));
      if (!!name) {
        const textValue = new TextPreProcessorValue(name, returnDisplayValue === true);
        this.onProcessValue(textValue);
        if (!textValue.isExists) {
          this.hasAllValuesOnLastRunValue = false;
        }
        if (textValue.isExists || replaceUndefinedValues) {
          if (Helpers.isValueEmpty(textValue.value)) {
            this.hasAllValuesOnLastRunValue = false;
          }
          var replacedValue = !Helpers.isValueEmpty(textValue.value)
            ? textValue.value
            : "";
          if (doEncoding) {
            replacedValue = encodeURIComponent(replacedValue);
          }
          const textBefore = text.substring(0, item.start);
          const textAfter = text.substring(item.end + 1);
          if (encodeHtml) {
            replacedValue = encodeHtmlValue(replacedValue, textBefore, textAfter);
          }
          text = textBefore + replacedValue + textAfter;
        }
      }
    }
    return text;
  }
  protected canProcess(): boolean { return !!this.onProcess; }
  protected onProcessValue(textValue: TextPreProcessorValue) {
    this.onProcess && this.onProcess(textValue);
  }
  public processValue(name: string, returnDisplayValue: boolean): TextPreProcessorValue {
    var textValue = new TextPreProcessorValue(name, returnDisplayValue);
    if (!!this.onProcess) {
      this.onProcess(textValue);
    }
    return textValue;
  }
  public get hasAllValuesOnLastRun() { return !!this.hasAllValuesOnLastRunValue; }
  public processText(text: string, returnDisplayValue: boolean): string {
    return this.process(text, returnDisplayValue);
  }
  public processTextEx(params: ITextProcessorProp): ITextProcessorResult {
    const res = { hasAllValuesOnLastRun: true, text: params.text };
    res.text = this.process(params.text, params.returnDisplayValue, params.doEncoding, params.replaceUndefinedValues, params.encodeHtml);
    res.hasAllValuesOnLastRun = this.hasAllValuesOnLastRun;
    return res;
  }
  // The names the text interpolates, in the order of the text, the way process() reads them.
  // A name that is used twice is listed once.
  public static getTextNames(text: string): Array<string> {
    const res: Array<string> = [];
    if (!text) return res;
    const items = TextPreProcessor.getItems(text);
    const startLen = settings.expressionVariableDelimiters.start.length;
    const endLen = settings.expressionVariableDelimiters.end.length;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const name = TextPreProcessor.getName(text.substring(item.start + startLen, item.end + 1 - endLen));
      if (!!name && res.indexOf(name) < 0) {
        res.push(name);
      }
    }
    return res;
  }
  private static getItems(text: string): Array<TextPreProcessorItem> {
    var items = [];
    var length = text.length;
    var start = -1;
    const startBrace = settings.expressionVariableDelimiters.start;
    const endBrace = settings.expressionVariableDelimiters.end;
    const startLen = startBrace.length;
    const endLen = endBrace.length;
    for (var i = 0; i < length; i++) {
      if (text.substring(i, i + startLen) === startBrace) {
        start = i;
        i += startLen - 1;
        continue;
      }
      if (text.substring(i, i + endLen) === endBrace) {
        if (start > -1) {
          var item = new TextPreProcessorItem();
          item.start = start;
          item.end = i + endLen - 1;
          if (TextPreProcessor.isValidItemName(text.substring(start + startLen, i))) {
            items.push(item);
          }
        }
        start = -1;
        i += endLen - 1;
        continue;
      }
    }
    return items;
  }
  private static isValidItemName(name: string): boolean {
    return !!name && name.indexOf(":") < 0;
  }
  private static getName(name: string): string {
    if (!name) return;
    return name.trim();
  }
}
export class TextContextProcessor extends TextPreProcessor {
  private context: IObjectValueContext;
  constructor(private obj: IObjectValueContext) {
    super();
  }
  protected canProcess(): boolean { return true; }
  protected onProcessValue(textValue: TextPreProcessorValue) {
    this.getProcessedTextValue(textValue);
    textValue.element = this.getContextObj();
    super.onProcessValue(textValue);
  }
  public processText(text: string, returnDisplayValue: boolean): string {
    const params: ITextProcessorProp = { text: text, returnDisplayValue: returnDisplayValue };
    return this.processTextEx(params).text;
  }
  public processTextEx(params: ITextProcessorProp): ITextProcessorResult {
    if (!params.runAtDesign && this.survey?.isDesignMode) return { hasAllValuesOnLastRun: true, text: params.text };
    this.context = params.context;
    return super.processTextEx(params);
  }
  private get survey(): ISurvey {
    const obj = <any>this.obj;
    return obj.getSurvey ? obj.getSurvey() : null;
  }
  private getContextObj(): IObjectValueContext {
    return this.context || this.obj;
  }
  private getProcessedTextValue(textValue: TextPreProcessorValue) {
    const context = this.getContextObj();
    const res = new ValueGetter().getValueInfo({ name: textValue.name, context: context.getValueGetterContext(), isText: true, isDisplayValue: textValue.returnDisplayValue });
    if (res.isFound) {
      textValue.isExists = res.isFound;
      textValue.value = res.value;
    }
  }
}