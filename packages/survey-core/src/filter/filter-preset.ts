import { Base } from "../base";
import { Serializer } from "../jsonobject";
import { LocalizableString } from "../localizablestring";
import { ISurvey } from "../base-interfaces";
import { getLocaleString } from "../surveyStrings";

// The control that holds a preset: the survey its title is localized for.
export interface IFilterPresetOwner {
  getSurvey(live?: boolean): ISurvey;
}
// An action id for a preset's row, chip or tab: base, then base-2, base-3... for a second preset with
// the same name (an authoring error), so a list, a row and a renderer can still tell them apart.
export function getUniqueFilterActionId(base: string, isUsed: (id: string) => boolean): string {
  let id = base;
  for (let n = 2; isUsed(id); n++) {
    id = base + "-" + n;
  }
  return id;
}

// The longest title a preset may get: the mockup's counter.
export const filterPresetTitleMaxLength = 32;
// Whether another preset already has the title: trimmed and compared case-insensitively, as a
// respondent reads them.
export function isFilterPresetTitleTaken(title: string, otherTitles: Array<string>): boolean {
  const key = (title || "").trim().toLocaleLowerCase();
  return otherTitles.some((other: string): boolean => (other || "").trim().toLocaleLowerCase() === key);
}
// Why a title will not do for a preset - none given, too long, another preset's - or undefined when
// it will: what the preset dialogs and "Save as..." check a title by.
export function getFilterPresetTitleError(value: any, otherTitles: Array<string>, locale: string): string {
  const title = (value || "").toString().trim();
  if (!title) return getLocaleString("filterPresetNameRequired", locale);
  if (title.length > filterPresetTitleMaxLength) {
    return getLocaleString("textMaxLength", locale).replace("{0}", filterPresetTitleMaxLength.toString());
  }
  return isFilterPresetTitleTaken(title, otherTitles) ? getLocaleString("filterPresetTitleExists", locale) : undefined;
}

/**
 * Optional permission overrides for a [filter preset](https://surveyjs.io/form-library/documentation/api-reference/filterpreset). A survey-defined preset inherits the Filter control's setting for each permission left unset.
 * @since 3.3.0
 */
export interface IFilterPresetPermissions {
  /**
   * The preset's [edit permission](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#allowEdit).
   * @since 3.3.0
   */
  allowEdit?: boolean;

  /**
   * The preset's [delete permission](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#allowDelete).
   * @since 3.3.0
   */
  allowDelete?: boolean;
  allowCopy?: boolean;
}
// The one list of them: whatever copies, compares or stores a preset's permissions goes by it.
export const filterPresetPermissions: Array<keyof IFilterPresetPermissions> = ["allowEdit", "allowDelete", "allowCopy"];
// Copies the permissions src gives (a boolean each) and leaves dest's others as they are.
export function assignFilterPresetPermissions(dest: Partial<IFilterPresetPermissions>, src: Partial<IFilterPresetPermissions>): void {
  filterPresetPermissions.forEach((key: keyof IFilterPresetPermissions): void => {
    if (typeof src[key] === "boolean") dest[key] = src[key];
  });
}
// Copies all of them as they are, undefined too: what the JSON made a preset, put back or remembered.
export function copyFilterPresetPermissions(dest: IFilterPresetPermissions, src: IFilterPresetPermissions): void {
  filterPresetPermissions.forEach((key: keyof IFilterPresetPermissions): void => { dest[key] = src[key]; });
}
/**
 * The configuration for a [filter preset](https://surveyjs.io/form-library/documentation/api-reference/filterpreset). Pass an object of this type to [`addPreset()`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#addPreset) or [`updatePreset()`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#updatePreset).
 *
 * When updating a survey-defined preset, use [`allowEdit`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#allowEdit) and [`allowDelete`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#allowDelete) to override the Filter control's permissions.
 * @since 3.3.0
 */
export interface IFilterPreset extends IFilterPresetPermissions {
  /**
   * A unique name that identifies this preset within the Filter control. Use this name when updating the preset.
   * @since 3.3.0
   */
  name: string;

  /**
   * The label users see for this preset in the Filter control.
   *
   * Default value: `""` (uses the preset's [`name`](#name) as the label)
   * @since 3.3.0
   */
  title: string;

  /**
   * The [filter expression](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) that determines which records match this preset.
   * @since 3.3.0
   */
  expression: string;
}
/**
 * A saved filter that users can select in the Filter control.
 *
 * Define filter presets in the control's [`presets`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#presets) array. The following example defines an **Under $20** preset for a Dynamic Matrix named `products` with a numeric `price` column:
 *
 * ```json
 * {
 *   "type": "filter",
 *   "name": "productFilter",
 *   "targetQuestion": "products",
 *   "presets": [
 *     {
 *       "name": "under20",
 *       "title": "Under $20",
 *       "expression": "{price} < 20"
 *     }
 *   ]
 * }
 * ```
 * @since 3.3.0
 */
export class FilterPreset extends Base implements IFilterPreset {
  constructor(name: string) {
    super();
    this.locTitle.onGetTextCallback = (text: string): string => {
      return text || this.name;
    };
    this.name = name;
  }
  public getType(): string { return "filterpreset"; }

  // Set by the control as the preset joins its presets. Without it a preset knows no survey, and a
  // localized title (title: { default, de }) would never follow the survey's locale.
  private presetOwnerValue: IFilterPresetOwner;
  public get presetOwner(): IFilterPresetOwner { return this.presetOwnerValue; }
  public set presetOwner(val: IFilterPresetOwner) {
    this.presetOwnerValue = val;
    this.locTitle.strChanged();
  }
  public getSurvey(live: boolean = false): ISurvey {
    return !!this.presetOwnerValue ? this.presetOwnerValue.getSurvey(live) : null;
  }

  /**
   * A unique name that identifies this preset within the Filter control.
   *
   * Set the control's [`defaultPreset`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#defaultPreset) to this name to apply the preset at startup.
   * @since 3.3.0
   */
  public get name(): string { return this.getPropertyValue("name"); }
  public set name(val: string) { this.setPropertyValue("name", val); }

  /**
   * The localizable label users see for this preset in the Filter control.
   *
   * If you leave this property empty, the label defaults to the preset's [`name`](#name).
   * @since 3.3.0
   */
  public get title(): string {
    const locStr = this.locTitle;
    this.locStringAccessed(locStr);
    return locStr.calculatedText;
  }
  public set title(val: string) { this.locTitle.text = val; }
  public get locTitle(): LocalizableString { return this.getOrCreateLocStr("title"); }

  /**
   * The [filter expression](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) that determines which records match this preset.
   * @since 3.3.0
   */
  public get expression(): string { return this.getPropertyValue("expression"); }
  public set expression(val: string) { this.setPropertyValue("expression", val); }

  /**
   * Specifies whether users can edit this survey-defined preset. Applies when [`showPresets`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#showPresets) is `true`. User-created presets can be edited regardless of this setting.
   *
   * Default value: `undefined` (inherits the Filter control's [`allowEditPresets`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#allowEditPresets) setting)
   * @since 3.3.0
   */
  public get allowEdit(): boolean { return this.getPropertyValue("allowEdit"); }
  public set allowEdit(val: boolean) { this.setPropertyValue("allowEdit", val); }

  /**
   * Specifies whether users can delete this survey-defined preset. Applies when [`showPresets`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#showPresets) is `true`. User-created presets can be deleted regardless of this setting.
   *
   * Default value: `undefined` (inherits the Filter control's [`allowDeletePresets`](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#allowDeletePresets) setting)
   * @since 3.3.0
   */
  public get allowDelete(): boolean { return this.getPropertyValue("allowDelete"); }
  public set allowDelete(val: boolean) { this.setPropertyValue("allowDelete", val); }

  public get allowCopy(): boolean { return this.getPropertyValue("allowCopy"); }
  public set allowCopy(val: boolean) { this.setPropertyValue("allowCopy", val); }
}

Serializer.addClass("filterpreset", [
  { name: "!name", isUnique: true },
  { name: "title:text", serializationProperty: "locTitle", dependsOn: "name" },
  // Not ":condition": ":condition" makes JsonObjectProperty.isExpression true and everything that
  // discovers expressions by type - Base.validateExpressions(), the linter - would read it with the
  // survey as the variable context, while its variables are record fields. ":text" is a plain string
  // too; it only gives the expression a multi-line box in Creator.
  { name: "expression:text" },
  // undefined by default - the control's permission (see IFilterPresetPermissions). defaultFunc, not
  // default: a boolean with no default treats false as its default and would not serialize it.
  { name: "allowEdit:boolean", defaultFunc: (): boolean => undefined },
  { name: "allowDelete:boolean", defaultFunc: (): boolean => undefined },
  // No UI reads canCopyPreset yet: hidden until a preset can be copied.
  { name: "allowCopy:boolean", defaultFunc: (): boolean => undefined, visible: false },
], () => new FilterPreset(""));
