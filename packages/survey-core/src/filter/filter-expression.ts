import { settings } from "../settings";
import { IDataSourceFilterField } from "../data-source/data-source-filter-fields";

// The grammar knows exactly two escapes, \' and \" (grammar.pegjs, AnyCharacters), and none for the
// backslash itself: '\\' is two backslashes, so a backslash is never doubled here - that would change
// the value. A bare " is not allowed inside a single-quoted string either - the character class
// excludes both quotes - so both of them are escaped. A backslash in front of a quote is safe as is:
// once the quote is escaped, what follows it is the escape's own backslash, not the quote. Only a
// trailing run is dropped: its last backslash would pair with the closing quote and the parser would
// refuse the whole filter. For "contains" that only widens the search; a value that ends with a
// backslash cannot be written as an exact constant at all.
export function escapeExpressionText(text: string): string {
  return (text || "").replace(/\\+$/, "").replace(/(['"])/g, "\\$1");
}
// OperandMaker.toOperandString (expressions.ts:619) is deliberately not used here: it escapes
// nothing and it leaves the strings "true"/"false" unquoted, which would turn a choice value into
// a boolean.
export function toExpressionConst(value: any): string {
  if (typeof value === "number" || typeof value === "boolean") return value.toString();
  return "'" + escapeExpressionText(getFilterValueText(value)) + "'";
}
// A value as text: "" for undefined and null.
export function getFilterValueText(value: any): string {
  return value === undefined || value === null ? "" : value.toString();
}
export function buildSearchFragment(field: IDataSourceFilterField, text: string): string {
  const variable = "{" + field.valueName + "}";
  const items = getSearchItems(field);
  if (items.length > 0) {
    // A choice or a Yes/No field matches on what the user sees, not on what is stored. displayValue() cannot do
    // this - functionsfactory.ts:695 resolves survey questions, not record fields - so the match is
    // computed here and the matching values are expanded into the expression.
    const values: Array<any> = [];
    items.forEach((item: any): void => {
      if (containsText(item.calculatedText, text)) values.push(item.value);
    });
    // This field cannot contribute to the "or".
    if (values.length === 0) return "";
    return variable + " anyof [" + values.map((v: any) => toExpressionConst(v)).join(", ") + "]";
  }
  return variable + " contains " + toExpressionConst(text);
}
// The items the search matches by their text: the field's choices, or the two labels of a Boolean
// question with the values it stores for them. The labels are not a part of getFieldChoiceItems(): a
// boolean field has an editor kind of its own and must not turn into a list of choices.
function getSearchItems(field: IDataSourceFilterField): Array<any> {
  const items = getFieldChoiceItems(field);
  if (items.length > 0) return items;
  const q: any = field.templateQuestion;
  // A custom question shows its content question's labels.
  const source: any = !!q && q.contentQuestion || q;
  return !!source && source.getType() === "boolean" ? source.getValueChoices() : [];
}
// The same case rule the expression language itself applies, so the display match and the value
// match never disagree.
function containsText(value: string, text: string): boolean {
  if (!value) return false;
  if (settings.comparator.caseSensitive) return value.indexOf(text) > -1;
  return value.toLowerCase().indexOf(text.toLowerCase()) > -1;
}
// The choices the respondent sees for the field: the ones the target resolved for it, else those of
// the question that supplies the editor, else none. A field with no choices that is not a Yes/No
// question (getSearchItems) is searched by "contains" over the raw value - which is also what a choicesByUrl field gets: neither a FilterField's
// template question nor a matrix column's is ever run, only the questions a respondent answers are.
// The built-in items - "None", "Other", "Select All", "Refuse", "Don't know" - are left out:
// they are gestures over the value set and not values a record holds, so an anyof over one of them
// matches nothing, and counting one as a match would also take the "false" answer away from a field
// whose real choices have nothing to offer.
export function getFieldChoiceItems(field: IDataSourceFilterField): Array<any> {
  const q: any = field.templateQuestion;
  const choices: Array<any> = Array.isArray(field.choices) ? field.choices : (!!q ? q.visibleChoices : undefined);
  if (!Array.isArray(choices)) return [];
  if (!q || typeof q.isBuiltInChoice !== "function") return choices;
  return choices.filter((item: any): boolean => !q.isBuiltInChoice(item));
}
