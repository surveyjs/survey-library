import { Helpers } from "./helpers";
import { surveyLocalization, getLocaleString } from "./surveyStrings";
import { settings } from "./settings";
import { EventBase } from "./event";
import { ItemValue } from "./itemvalue";
import { ISaveToJSONOptions } from "./base-interfaces";
import { TextPreProcessor } from "./textPreProcessor";
import type { ChangedKeys, IValueGetterNameInfo } from "./conditions/conditionProcessValue";
import type { HashTable } from "./helpers";

export interface ILocalizableOwner {
  getLocale(): string;
  getMarkdownHtml(text: string, name: string, item?: any): string;
  getProcessedText(text: string, context?: any, encodeHtml?: boolean): string;
  getRenderer(name: string, item?: ItemValue): string;
  getRendererContext(locStr: LocalizableString, item?: ItemValue): any;
  getAllowLineBreaks?(name: string): boolean;
  // The names the owner's context adds to its texts ({row}, {panel}, {composite}), checked next to the changed
  // names, as SurveyElement.canSkipExpressionByKeys does for expressions. undefined: the context adds none.
  // A string whose owner has no such method refreshes whenever its text has names.
  getTextContextKeys?(changes: ChangedKeys): HashTable<any>;
}
interface ITextNamesInfo {
  text: string;
  start: string;
  end: string;
  names: Array<string>;
  namesInfo: Array<IValueGetterNameInfo>;
}
const emptyTextNamesInfo: ITextNamesInfo = { text: "", start: "", end: "", names: [], namesInfo: [] };
export interface ILocalizableString {
  getLocaleText(loc: string): string;
  setLocaleText(loc: string, newValue: string): any;
  getJson(): any;
  getLocales(): Array<string>;
  getIsMultiple(): boolean;
}
// The locale a change wrote (as passed to setLocaleText; "" for the current default text) and its stored
// texts before and after the change. A missing text is undefined.
export interface ILocalizableStringChange {
  locale: string;
  oldValue: string;
  newValue: string;
}
export class LocalizableString implements ILocalizableString {
  public static SerializeAsObject: boolean = false;
  public static get defaultLocale(): string {
    return settings.localization.defaultLocaleName;
  }
  public static set defaultLocale(val: string) {
    settings.localization.defaultLocaleName = val;
  }
  public static defaultRenderer = "sv-string-viewer";
  public static editableRenderer = "sv-string-editor";

  private values: any = {};
  private htmlValues = {};
  private renderedText: string;
  private calculatedTextValue: string;
  private _localizationName: string;
  public get localizationName(): string {
    return this._localizationName;
  }
  public set localizationName(val: string) {
    if (this._localizationName != val) {
      this._localizationName = val;
      this.strChanged();
    }
  }
  private _allowLineBreaks: boolean;
  public get allowLineBreaks(): boolean {
    if (this._allowLineBreaks === undefined) {
      this._allowLineBreaks = this.owner?.getAllowLineBreaks?.(this.name) ?? false;
    }
    return this._allowLineBreaks;
  }
  private onGetTextCallbackValue: (str: string, nonProcessedText?: string) => string;
  public get onGetTextCallback(): (str: string, nonProcessedText?: string) => string {
    return this.onGetTextCallbackValue;
  }
  public set onGetTextCallback(val: (str: string, nonProcessedText?: string) => string) {
    this.onGetTextCallbackValue = val;
    // A new callback reads whatever it reads: the code that sets a pure one marks it again
    this.isTextCallbackPure = false;
  }
  // The callback's result depends on the text and on its owner's own properties only, never on
  // other values: a value change refreshes the string only when a name of its text changed.
  // Set it after the callback; assigning a callback resets it.
  public isTextCallbackPure: boolean;
  // Called when the text changed, and by strChanged() when the text it renders has changed, or when it keeps
  // no rendered text: the owner read the raw text and processes it itself (SurveyModel.processedCompletedHtml)
  public onRenderedTextChanged: () => void;
  // The owner shows the raw text processed in its own way and checks more than the text's names
  // (SurveyModel's completedHtml): every refresh calls onRenderedTextChanged, whatever the string renders
  public isProcessedByOwner: boolean;
  // The text is HTML markup: the values inserted into it are encoded
  public isHtmlMarkup: boolean;
  public storeDefaultText: boolean;
  public serializeCallBackText: boolean;
  // oldValue/newValue: the text in the current locale; locChange: the text in the locale that changed.
  // A change that also removes other locales' texts reports each removed text first, as a change of its own.
  public onStrChanged: (oldValue: string, newValue: string, locChange?: ILocalizableStringChange) => void;
  public lastChangedLoc: string;
  public onSearchChanged: () => void;
  public sharedData: LocalizableString;
  public searchText: string;
  public searchIndex: number;
  public disableLocalization: boolean;
  // An empty string is a value of its own; otherwise it means "not set" and the string shows its default text
  public allowEmpty: boolean;
  public defaultValue: string;
  constructor(public owner: ILocalizableOwner, public useMarkdown: boolean = false,
    public name?: string, locName?: string) {
    this._localizationName = locName;
  }
  public getIsMultiple(): boolean { return false; }
  public getStringViewerClassName(textClass?: string): string {
    if (textClass !== undefined) return textClass;
    return "sv-string-viewer" + (this.allowLineBreaks ? " sv-string-viewer--multiline" : "");
  }
  public get locale(): string {
    if (this.owner && this.owner.getLocale) {
      const res = this.owner.getLocale();
      if (!!res || !this.sharedData) return res;
    }
    if (!!this.sharedData) return this.sharedData.locale;
    return "";
  }
  public get isDefautlLocale(): boolean {
    const loc = this.locale;
    return !loc || loc === settings.defaultLocaleName;
  }
  // changes: the names changed by a value change; the string refreshes only when they can change its
  // text. Without them (a locale or page change, a new text handler) it always refreshes.
  public strChanged(changes?: ChangedKeys): void {
    this.strChangedCore(changes, true);
  }
  // Returns whether onRenderedTextChanged was called
  private strChangedCore(changes: ChangedKeys, canNotify: boolean): boolean {
    if (!this.isTextRequested) return false;
    if (!!changes && !this.isRefreshRequired(changes)) return false;
    this.searchableText = undefined;
    const renderedText = this.renderedText;
    if (renderedText === undefined && this.isEmpty && !this.onGetTextCallback && !this.localizationName) return false;
    this.calculatedTextValue = this.calcText();
    const isRenderedTextChanged = renderedText !== this.calculatedTextValue;
    if (isRenderedTextChanged) {
      this.renderedText = undefined;
      this.calculatedTextValue = undefined;
    }
    this.htmlValues = {};
    this.onChanged();
    this.onStringChanged.fire(this, {});
    if (canNotify && (isRenderedTextChanged || this.isProcessedByOwner)) {
      return this.notifyRenderedTextChanged();
    }
    return false;
  }
  private notifyRenderedTextChanged(): boolean {
    if (!this.onRenderedTextChanged) return false;
    this.onRenderedTextChanged();
    return true;
  }
  // Whether the changed names can change the text: the same check as an expression's (ChangedKeys),
  // over the names of the text and the names the owner's context adds
  private isRefreshRequired(changes: ChangedKeys): boolean {
    // The callback can read any value
    if (!!this.onGetTextCallback && !this.isTextCallbackPure) return true;
    const info = this.getTextNamesInfo();
    if (info.names.length === 0) return false;
    if (changes.isUnknown) return true;
    const owner = this.owner;
    // The owner cannot tell which names its context adds
    if (!owner || typeof owner.getTextContextKeys !== "function") return true;
    // A path under a cleared value ({m.row1} after m is cleared) shows another text
    return changes.isAnyChanged(info.names, true, info.namesInfo, owner.getTextContextKeys(changes));
  }
  // The names the text interpolates ({q1}, {row.q2}). They are kept with the text they were read from,
  // and read again when the text (its locale, a shared string) or the delimiters change.
  public getTextNames(): Array<string> {
    return this.getTextNamesInfo().names;
  }
  private textNamesInfo: ITextNamesInfo;
  private getTextNamesInfo(): ITextNamesInfo {
    const text = this.pureText;
    const delimiters = settings.expressionVariableDelimiters;
    if (!text || text.indexOf(delimiters.start) < 0) {
      this.textNamesInfo = undefined;
      return emptyTextNamesInfo;
    }
    let res = this.textNamesInfo;
    if (!res || res.text !== text || res.start !== delimiters.start || res.end !== delimiters.end) {
      res = { text: text, start: delimiters.start, end: delimiters.end, names: TextPreProcessor.getTextNames(text), namesInfo: [] };
      this.textNamesInfo = res;
    }
    return res;
  }
  // Notifies only when a value the text interpolates ({name}) has changed since it was rendered.
  // A string nobody has rendered yet or one without placeholders is skipped.
  public renderedTextChanged(): void {
    if (this.renderedText === undefined) return;
    const text = this.pureText;
    if (!text || text.indexOf("{") < 0 || this.renderedText === this.calcText()) return;
    this.strChanged();
  }
  public get text(): string {
    return this.pureText;
  }
  public set text(value: string) {
    this.setLocaleText(this.locale, value);
  }
  public get calculatedText(): string {
    this.renderedText =
      this.calculatedTextValue !== undefined
        ? this.calculatedTextValue
        : this.calcText();
    this.calculatedTextValue = undefined;
    return this.renderedText;
  }
  public getPlaceholder(): string {
    let res = "";
    if (!this.isDefautlLocale) {
      const dialectLocale = this.getRootDialect(this.locale);
      res = this.getLocaleText(dialectLocale || settings.defaultLocaleName);
    }
    if (!res && this.onGetTextCallback) {
      res = this.onGetTextCallback("", "");
    }
    return res;
  }
  private calcText(): string {
    const pureText = this.pureText;
    let res = pureText;
    if (res && this.owner && this.owner.getProcessedText && res.indexOf("{") > -1) {
      res = this.owner.getProcessedText(res, undefined, this.isHtmlMarkup);
    }
    if (this.onGetTextCallback) res = this.onGetTextCallback(res, pureText);
    return res;
  }
  private isTextRequested: boolean;
  public get pureText(): string {
    this.isTextRequested = true;
    var loc = this.locale;
    if (!loc) loc = this.defaultLoc;
    var res = this.getValue(loc);
    if (this.isValueEmpty(res) && loc === this.defaultLoc) {
      res = this.getValue(surveyLocalization.defaultLocale);
    }
    if (this.isValueEmpty(res)) {
      const dialect = this.getRootDialect(loc);
      if (!!dialect) {
        res = this.getValue(dialect);
      }
    }
    if (this.isValueEmpty(res) && loc !== this.defaultLoc) {
      res = this.getValue(this.defaultLoc);
    }
    if (this.isValueEmpty(res)) {
      res = this.getLocalizationStr() || this.defaultValue || "";
    }
    return res;
  }
  private getRootDialect(loc: string): string {
    if (!loc) return loc;
    const index = loc.indexOf("-");
    return index > -1 ? loc.substring(0, index) : "";
  }
  private getLocalizationName(): string {
    return !!this.sharedData ? this.sharedData.localizationName : this.localizationName;
  }
  private getLocalizationStr(): string {
    const name = this.getLocalizationName();
    return !!name ? getLocaleString(name, this.locale) : "";
  }
  public get hasHtml(): boolean {
    return this.hasHtmlValue();
  }
  public get html(): string {
    if (!this.hasHtml) return "";
    return this.getHtmlValue();
  }
  public get isEmpty(): boolean {
    return this.getValuesKeys().length == 0;
  }
  public get textOrHtml(): string {
    return this.hasHtml ? this.getHtmlValue() : this.calculatedText;
  }
  public get renderedHtml(): string {
    return this.textOrHtml;
  }
  public getLocaleText(loc: string): string {
    const res = this.getLocaleTextCore(loc);
    return res ? res : "";
  }
  private getLocaleTextCore(loc: string): string {
    if (!loc) loc = this.defaultLoc;
    return this.getValue(loc);
  }
  private isLocaleTextEqualsWithDefault(loc: string, val: string): boolean {
    let res = this.getLocaleTextCore(loc);
    if (res === val) return true;
    return this.isValueEmpty(res) && this.isValueEmpty(val);
  }
  public clear(): void {
    this.setJson(undefined);
  }
  public clearLocale(loc?: string): void {
    this.setLocaleText(loc, undefined);
  }
  public setLocaleText(loc: string, value: string): void {
    loc = this.getValueLoc(loc);
    this.lastChangedLoc = loc;
    if (!!loc && value === undefined) {
      const oldValue = this.getValue(loc);
      if (oldValue !== undefined) {
        this.deleteValue(loc);
        this.fireStrChanged(loc, oldValue, loc, oldValue);
      }
      return;
    }
    if (!this.storeDefaultText && this.isLocaleTextEqualsWithDefault(loc, value)) {
      if (!this.isValueEmpty(value) || !!loc && loc !== this.defaultLoc) return;
      let dl = surveyLocalization.defaultLocale;
      let oldValue = this.getValue(dl);
      if (!!dl && !this.isValueEmpty(oldValue)) {
        this.setValue(dl, value);
        this.fireStrChanged(dl, oldValue, dl, oldValue);
      }
      return;
    }
    if (!settings.localization.storeDuplicatedTranslations &&
      !this.isValueEmpty(value) && loc && loc != this.defaultLoc &&
      this.getValue(loc) === undefined &&
      value == this.getLocaleText(this.defaultLoc)
    )
      return;
    var curLoc = this.curLocale;
    const changedLoc = loc;
    if (!loc) loc = this.defaultLoc;
    var oldValue = this.onStrChanged && loc === curLoc ? this.pureText : undefined;
    const oldLocValue = this.getValue(loc);
    delete (<any>this).htmlValues[loc];
    if (this.isValueEmpty(value)) {
      this.deleteValue(loc);
    } else {
      if (typeof value === "string") {
        if (this.canRemoveLocValue(loc, value)) {
          this.deleteValue(loc);
        } else {
          this.setValue(loc, value);
          if (loc == this.defaultLoc) {
            this.deleteValuesEqualsToDefault(value);
          }
        }
      }
    }
    this.fireStrChanged(loc, oldValue, changedLoc, oldLocValue);
  }
  private isValueEmpty(val: string): boolean {
    if (val === undefined || val === null) return true;
    return val === "" && !(this.sharedData || this).allowEmpty;
  }
  private get curLocale(): string {
    return !!this.locale ? this.locale : this.defaultLoc;
  }
  private canRemoveLocValue(loc: string, val: string): boolean {
    if (settings.localization.storeDuplicatedTranslations) return false;
    if (loc === this.defaultLoc) return false;
    const dialect = this.getRootDialect(loc);
    if (!!dialect) {
      const dialectVal = this.getLocaleText(dialect);
      if (!!dialectVal) return dialectVal == val;
      return this.canRemoveLocValue(dialect, val);
    } else {
      return val == this.getLocaleText(this.defaultLoc);
    }
  }
  // loc: the key the text is stored under; changedLoc and oldLocValue: the locale reported in locChange and its old text
  private fireStrChanged(loc: string, oldValue: string, changedLoc: string, oldLocValue: string) {
    const isNotified = this.strChangedCore(undefined, true);
    if (!this.onStrChanged) return;
    const value = this.pureText;
    if (loc !== this.curLocale || oldValue !== value) {
      this.onStrChanged(oldValue, value, { locale: changedLoc, oldValue: oldLocValue, newValue: this.getValue(loc) });
      // The text changed: a component that read it renders it again, also when nobody has read it yet
      // (strChanged skipped it) or when it renders as before (a component may show the raw text)
      if (!isNotified) {
        this.notifyRenderedTextChanged();
      }
    }
  }
  public hasNonDefaultText(): boolean {
    var keys = this.getValuesKeys();
    if (keys.length == 0) return false;
    return keys.length > 1 || keys[0] != this.defaultLoc;
  }
  public getLocales(): Array<string> {
    var keys = this.getValuesKeys();
    if (keys.length == 0) return [];
    return keys;
  }
  public getJson(options?: ISaveToJSONOptions): any {
    if (!!this.sharedData) return this.sharedData.getJson(options);
    const keys = this.getValuesKeys();
    const selectedLocales = options?.locales || [];
    const hasSelected = selectedLocales.length > 0;
    if (hasSelected) {
      const defLocaleName = settings.localization.defaultLocaleName;
      const actualDefLocale = surveyLocalization.defaultLocale;
      const matchDefaultToActual = actualDefLocale !== defLocaleName &&
        selectedLocales.indexOf(actualDefLocale) >= 0 && keys.indexOf(actualDefLocale) < 0;
      for (let i = keys.length - 1; i >= 0; i--) {
        if (selectedLocales.indexOf(keys[i]) < 0) {
          if (matchDefaultToActual && keys[i] === defLocaleName) {
            continue;
          }
          keys.splice(i, 1);
        }
      }
    }
    if (keys.length == 0) {
      if (!hasSelected && this.serializeCallBackText) {
        const text = this.calcText();
        if (!!text) return text;
      }
      return null;
    }
    if (
      keys.length == 1 &&
      (hasSelected || keys[0] == settings.localization.defaultLocaleName) &&
      !settings.serialization.localizableStringSerializeAsObject
    )
      return (<any>this).values[keys[0]];
    const res: any = {};
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      res[key] = this.values[key];
    }
    return res;
  }
  public setJson(value: any, isLoading?: boolean): void {
    if (!!this.sharedData) {
      this.sharedData.setJson(value, isLoading);
      return;
    }
    this.lastChangedLoc = undefined;
    this.values = {};
    this.htmlValues = {};
    if (value === null || value === undefined) return;
    if (isLoading) {
      if (typeof value === "string") {
        this.values[settings.defaultLocaleName] = value;
      } else {
        this.values = value;
        delete this.values["pos"];
      }
    } else {
      if (typeof value === "string") {
        this.setLocaleText(null, value);
      } else {
        for (var key in value) {
          this.setLocaleText(key, value[key]);
        }
      }
      // Each text set above has notified the UI (fireStrChanged)
      this.strChangedCore(undefined, false);
    }
  }
  public mergeWith(locStr: LocalizableString, locales?: string[]): void {
    if (!!this.sharedData) {
      this.sharedData.mergeWith(locStr);
      return;
    }
    const str_locs = locStr.getLocales();
    if (Array.isArray(locales) && locales.length === 1 && str_locs.length === 1 && str_locs[0] === this.defaultLoc) {
      this.setLocaleText(locales[0], locStr.getLocaleText(this.defaultLoc));
    } else {
      locales = locales || str_locs;
      for (let i = 0; i < locales.length; i++) {
        const loc = locales[i];
        const val = locStr.getLocaleText(loc);
        this.setLocaleText(loc, val);
      }
    }
  }
  public get renderAs(): string {
    if (!this.owner || typeof this.owner.getRenderer !== "function") {
      return LocalizableString.defaultRenderer;
    }
    return this.owner.getRenderer(this.name) || LocalizableString.defaultRenderer;
  }
  public get renderAsData(): any {
    if (!this.owner || typeof this.owner.getRendererContext !== "function") {
      return this;
    }
    return this.owner.getRendererContext(this) || this;
  }
  public equals(obj: any): boolean {
    if (!!this.sharedData) return this.sharedData.equals(obj);
    if (!obj || !obj.values) return false;
    return Helpers.checkIfValuesEqual(this.values, obj.values, { ignoreOrder: false, caseSensitive: true, trimStrings: false });
  }
  private searchableText: string;
  public setFindText(text: string): boolean {
    if (this.searchText == text) return;
    this.searchText = text;
    if (!this.searchableText) {
      let textOrHtml = this.textOrHtml;
      this.searchableText = !!textOrHtml ? textOrHtml.toLowerCase() : "";
    }
    var str = this.searchableText;
    var index = !!str && !!text ? str.indexOf(text) : undefined;
    if (index < 0) index = undefined;
    if (index != undefined || this.searchIndex != index) {
      this.searchIndex = index;
      if (!!this.onSearchChanged) {
        this.onSearchChanged();
      }
    }
    return this.searchIndex != undefined;
  }
  public onChanged(): void { }
  public onStringChanged: EventBase<LocalizableString> = new EventBase<LocalizableString>();
  private hasHtmlValue(): boolean {
    if (!this.owner || !this.useMarkdown) return false;
    let loc = this.locale;
    if (!loc) loc = this.defaultLoc;
    if ((<any>this).htmlValues[loc] !== undefined) return !!(<any>this).htmlValues[loc];
    let renderedText = this.calculatedText;
    if (!renderedText) {
      this.setHtmlValue(loc, "");
      return false;
    }
    if (!!this.getLocalizationName() && renderedText === this.getLocalizationStr()) {
      this.setHtmlValue(loc, "");
      return false;
    }
    const res = this.owner.getMarkdownHtml(renderedText, this.name);
    this.setHtmlValue(loc, res);
    return !!res;
  }
  private setHtmlValue(loc: string, val: string): void {
    (<any>this).htmlValues[loc] = val;
  }
  public getHtmlValue(): string {
    var loc = this.locale;
    if (!loc) loc = this.defaultLoc;
    return (<any>this).htmlValues[loc];
  }
  private deleteValuesEqualsToDefault(defaultValue: string) {
    if (settings.localization.storeDuplicatedTranslations) return;
    var keys = this.getValuesKeys();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] == this.defaultLoc) continue;
      const val = this.getValue(keys[i]);
      if (val == defaultValue) {
        this.deleteValue(keys[i]);
        // Reported before the default text's change: undoing them in reverse order restores the default text first,
        // and then the translation can be stored again (a translation equal to the default text is not stored)
        if (!!this.onStrChanged) {
          this.onStrChanged(keys[i] === this.curLocale ? val : undefined, this.pureText, { locale: keys[i], oldValue: val, newValue: undefined });
        }
      }
    }
  }
  private getValue(loc: string): string {
    if (!!this.sharedData) return this.sharedData.getValue(loc);
    return (<any>this).values[this.getValueLoc(loc)];
  }
  private setValue(loc: string, value: string) {
    if (!!this.sharedData)this.sharedData.setValue(loc, value);
    else (<any>this).values[this.getValueLoc(loc)] = value;
  }
  private deleteValue(loc: string) {
    if (!!this.sharedData)this.sharedData.deleteValue(loc);
    else delete (<any>this).values[this.getValueLoc(loc)];
  }
  private getValueLoc(loc: string): string {
    if (this.disableLocalization) return settings.localization.defaultLocaleName;
    return loc;
  }
  private getValuesKeys(): string[] {
    if (!!this.sharedData) return this.sharedData.getValuesKeys();
    return Object.keys(this.values);
  }
  private get defaultLoc(): string {
    return settings.localization.defaultLocaleName;
  }
}
export class LocalizableStrings implements ILocalizableString {
  private values: any = {};
  public onValueChanged: (oldValue: any, newValue: any) => void;
  constructor(public owner: ILocalizableOwner) { }
  public getIsMultiple(): boolean { return true; }
  public get locale() {
    return this.owner && this.owner.getLocale ? this.owner.getLocale() : "";
  }
  public get value(): Array<string> {
    return this.getValue("");
  }
  public set value(val: Array<string>) {
    this.setValue("", val);
  }
  public get text(): string {
    return Array.isArray(this.value) ? this.value.join("\n") : "";
  }
  public set text(val: string) {
    this.value = !!val ? val.split("\n") : [];
  }
  public getLocaleText(loc: string): string {
    var res = this.getValueCore(loc, !loc || loc === this.locale);
    if (!res || !Array.isArray(res) || res.length == 0) return "";
    return res.join("\n");
  }
  public setLocaleText(loc: string, newValue: string): any {
    var val = !!newValue ? newValue.split("\n") : null;
    this.setValue(loc, val);
  }
  public getValue(loc: string): Array<string> {
    return this.getValueCore(loc);
  }
  private getValueCore(loc: string, useDefault: boolean = true): Array<string> {
    loc = this.getLocale(loc);
    if (this.values[loc]) return this.values[loc];
    if (useDefault) {
      var defLoc = settings.localization.defaultLocaleName;
      if (loc !== defLoc && this.values[defLoc]) return this.values[defLoc];
    }
    return [];
  }
  public setValue(loc: string, val: Array<string>) {
    loc = this.getLocale(loc);
    const oldValue = Helpers.createCopy(this.values);
    if (!val || val.length == 0) {
      delete this.values[loc];
    } else {
      this.values[loc] = val;
    }
    if (!!this.onValueChanged) {
      this.onValueChanged(oldValue, this.values);
    }
  }
  public hasValue(loc: string = ""): boolean {
    return !this.isEmpty && this.getValue(loc).length > 0;
  }
  public get isEmpty(): boolean {
    return this.getValuesKeys().length == 0;
  }
  private getLocale(loc: string): string {
    if (!!loc) return loc;
    loc = this.locale;
    return !!loc ? loc : settings.localization.defaultLocaleName;
  }
  public getLocales(): Array<string> {
    var keys = this.getValuesKeys();
    if (keys.length == 0) return [];
    return keys;
  }
  public getJson(): any {
    var keys = this.getValuesKeys();
    if (keys.length == 0) return null;
    if (
      keys.length == 1 &&
      keys[0] == settings.localization.defaultLocaleName &&
      !settings.serialization.localizableStringSerializeAsObject
    ) return (<any>this).values[keys[0]];
    return Helpers.createCopy(this.values);
  }
  public setJson(value: any) {
    this.values = {};
    if (!value) return;
    if (Array.isArray(value)) {
      this.setValue(null, value);
    } else {
      for (var key in value) {
        this.setValue(key, value[key]);
      }
    }
  }
  private getValuesKeys(): string[] {
    return Object.keys(this.values);
  }
}
