import { findNameByPath, parseValuePath, settings } from "survey-core";
import { ParsedRefSegment } from "./symbols";

// The settings a reference is parsed and rewritten with. The names are the ones the linter's
// resolved settings use, so those are passed as they are; a field left out reads survey-core's
// settings when the fixer is built.
export interface IExpressionNameFixerSettings {
  expressionVariableStartDelimiter?: string;
  expressionVariableEndDelimiter?: string;
  expressionDisableConversionChar?: string;
  expressionElementPropertyPrefix?: string;
  expressionVariables?: Partial<typeof settings.expressionVariables>;
}

export interface IExpressionNameFix {
  name: string;
  text: string;
}

// A typo suggestion: the names nearest first, and the last segment they replace.
export interface RefSuggestion {
  names: Array<string>;
  end: number;
}

export interface IParsedReference {
  segments: Array<ParsedRefSegment>;
  // a trailing ".length" was dropped from segments
  readsLength?: boolean;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[b.length];
}

function getClosestNames(name: string, candidates: Array<string>, maxCount: number): Array<string> {
  maxCount = Math.floor(maxCount);
  if (!name || !Array.isArray(candidates) || candidates.length === 0 || !(maxCount > 0)) return [];
  const target = name.toLowerCase();
  const maxDistance = Math.max(1, Math.min(2, Math.floor(target.length / 3)));
  const found: Array<{ name: string, key: string, distance: number, order: number }> = [];
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    if (!candidate) continue;
    const key = candidate.toLowerCase();
    const distance = levenshteinDistance(target, key);
    if (distance <= maxDistance) found.push({ name: candidate, key: key, distance: distance, order: i });
  }
  // nearest first, then alphabetical with case ignored; names equal but for case are one name,
  // and the first one listed is kept
  found.sort((a, b) => a.distance - b.distance || (a.key < b.key ? -1 : a.key > b.key ? 1 : a.order - b.order));
  const res: Array<string> = [];
  const keys: { [key: string]: boolean } = {};
  for (let i = 0; i < found.length && res.length < maxCount; i++) {
    if (keys[found[i].key] === true) continue;
    keys[found[i].key] = true;
    res.push(found[i].name);
  }
  return res;
}

function stripUnwrapPostfix(name: string, postfix: string): string {
  if (!!postfix && name.length > postfix.length && name.endsWith(postfix)) {
    return name.substring(0, name.length - postfix.length);
  }
  return name;
}

// The segments a reference names, parsed the way the linter reads one. Undefined means it is no
// reference: an object literal ({"key": 1}) or an element property ({$q1.isVisible}).
// nameOnly: the raw string is a runtime NAME (a trigger target), not an expression reference,
// so none of the expression-only sugar applies - no ":"/property-prefix skipping, no
// conversion-char or unwrap-postfix stripping, no trailing ".length".
export function parseReference(raw: string, refSettings: IExpressionNameFixerSettings,
  nameOnly?: boolean): IParsedReference | undefined {
  if (!raw) return undefined;
  let name = raw;
  if (!nameOnly) {
    if (name.indexOf(":") > -1) return undefined;
    const propPrefix = refSettings.expressionElementPropertyPrefix;
    if (!!propPrefix && name[0] === propPrefix) return undefined;
    const disableConversion = refSettings.expressionDisableConversionChar;
    if (!!disableConversion && name.length > 1 && name[0] === disableConversion) {
      name = name.substring(1);
    }
  }
  // positions are kept in raw, which still holds a stripped conversion char
  const offset = raw.length - name.length;
  const res: IParsedReference = { segments: parseValuePath(name, true) };
  res.segments.forEach(seg => {
    seg.from += offset;
    seg.to += offset;
  });
  if (res.segments.length === 0 || !res.segments[0].name || nameOnly) return res;
  // a single trailing ".length" is valid whenever the base reference is
  if (res.segments.length > 1 && res.segments[res.segments.length - 1].name === "length") {
    res.segments = res.segments.slice(0, res.segments.length - 1);
    res.readsLength = true;
  }
  const first = res.segments[0];
  const variables = refSettings.expressionVariables;
  const rootName = stripUnwrapPostfix(first.name, !!variables ? variables.unwrapPostfix : undefined);
  res.segments[0] = {
    name: rootName, index: first.index, from: first.from, to: first.from + rootName.length,
  };
  return res;
}

// The reference with segments start..end respelled. A reference and a trigger target both name a
// container and something inside it, so the suggestion replaces the names of those segments only,
// and all around them - an index, a postfix, the segments before and after - stays as the author
// wrote it. Nothing to respell, a segment without a position, or a spelling that changes nothing
// answers undefined, which is no repair.
export function respellRef(ref: { raw: string, segments: Array<ParsedRefSegment> }, start: number, end: number,
  suggestion: string): string | undefined {
  const raw = ref.raw;
  const first = ref.segments[start];
  const last = ref.segments[end];
  if (!raw || !suggestion || !first || !last || first.from === undefined || last.to === undefined) {
    return undefined;
  }
  const res = raw.substring(0, first.from) + suggestion + raw.substring(last.to);
  return res === raw ? undefined : res;
}

// The names closest to what the segments from start tried to address. A typo inside a dotted name
// ({address.cty}) is closest to the full registered name, so the longest run of segments is tried
// first, through the runtime's own walk over the segments (findNameByPath). Every name comes from
// the one run that first finds any, so they all replace the same segments.
export function suggestForSegments(segments: Array<ParsedRefSegment>, start: number,
  pool: Array<string>, maxCount: number): RefSuggestion | undefined {
  let names: Array<string>;
  const end = findNameByPath(segments, start, true, joined => {
    names = getClosestNames(joined, pool, maxCount);
    return names.length > 0;
  });
  return end > -1 ? { names: names, end: end } : undefined;
}

function isIdentChar(ch: string): boolean {
  return !!ch && /[A-Za-z0-9_$]/.test(ch);
}

function startsWithCI(text: string, prefix: string): boolean {
  return text.length >= prefix.length && text.substring(0, prefix.length).toLowerCase() === prefix.toLowerCase();
}

// The scope prefixes a reference addresses the names inside a container with ({row.col1}): the
// ones the linter checks the second segment of against the container's own names.
const SCOPE_PREFIX_KEYS = ["row", "prevRow", "nextRow", "totalRow", "panel", "prevPanel", "nextPanel",
  "item", "choice", "column", "composite"];

interface IScopedCandidates {
  names: Array<string>;
  // the candidate each name in names was cut from, by index
  candidates: Array<string>;
}

// Finds names that are close to a misspelled one and rewrites expression text with them. It knows
// nothing of a survey: the caller picks the candidate names. The linter and Creator's expression
// editor both run it, so a typo gets the same names and the same repair in both.
export class ExpressionNameFixer {
  private settings: IExpressionNameFixerSettings;

  constructor(fixerSettings?: IExpressionNameFixerSettings) {
    const s = fixerSettings || {};
    const pick = (value: string, def: string): string => value !== undefined ? value : def;
    const variables: any = {};
    const ownVariables: any = s.expressionVariables || {};
    Object.keys(settings.expressionVariables).forEach(key => {
      variables[key] = pick(ownVariables[key], (<any>settings.expressionVariables)[key]);
    });
    this.settings = {
      expressionVariableStartDelimiter: pick(s.expressionVariableStartDelimiter, settings.expressionVariableDelimiters.start),
      expressionVariableEndDelimiter: pick(s.expressionVariableEndDelimiter, settings.expressionVariableDelimiters.end),
      expressionDisableConversionChar: pick(s.expressionDisableConversionChar, settings.expressionDisableConversionChar),
      expressionElementPropertyPrefix: pick(s.expressionElementPropertyPrefix, settings.expressionElementPropertyPrefix),
      expressionVariables: variables,
    };
  }

  // Up to maxCount candidates within an edit distance that grows with the name's length (1 to 2),
  // nearest first, ties alphabetical. Case is ignored, and the names keep the candidates' casing.
  public static getClosestNames(name: string, candidates: Array<string>, maxCount: number = 1): Array<string> {
    return getClosestNames(name, candidates, maxCount);
  }

  // Fixes for an unknown reference (written without delimiters): one per suggested name, each with
  // every occurrence of the reference in the text respelled. A dotted reference is matched as a
  // whole against the candidates ({address.cty} against "address.city"); an index or a postfix
  // stays. Behind a scope prefix ({row.colx}) only the name after it is matched, against the
  // candidates under that prefix ("row.col1"), as the linter does: the prefix is never respelled.
  // Tokens are found with case ignored - the runtime reads {Q1x} and {q1x} as one name, so a fix
  // repairs both. (The linter reports each spelling as a finding of its own, so its rule rewrites
  // through renameReference, which keeps case.)
  public fixReference(text: string, reference: string, candidates: Array<string>,
    maxCount: number = 1): Array<IExpressionNameFix> {
    const res: Array<IExpressionNameFix> = [];
    // {#q1} and {q1} are one reference: the tokens are looked for from the bare name with and without the char
    const conversionChar = this.settings.expressionDisableConversionChar;
    let raw = reference;
    if (!!raw && !!conversionChar && raw.length > 1 && raw[0] === conversionChar) raw = raw.substring(1);
    const parsed = parseReference(raw, this.settings);
    if (!parsed || parsed.segments.length === 0 || !parsed.segments[0].name || !Array.isArray(candidates)) return res;
    // a candidate the reference already names gives no fix, so it takes no place among maxCount
    const pool = candidates.filter(candidate => candidate !== raw);
    const scoped = this.getScopedCandidates(parsed.segments, pool);
    const start = !!scoped ? 1 : 0;
    const suggestion = suggestForSegments(parsed.segments, start, !!scoped ? scoped.names : pool, maxCount);
    if (!suggestion) return res;
    const ref = { raw: raw, segments: parsed.segments };
    suggestion.names.forEach(name => {
      const newText = this.replaceTokens(text, raw, respellRef(ref, start, suggestion.end, name), true);
      const fullName = !!scoped ? scoped.candidates[scoped.names.indexOf(name)] : name;
      if (!!newText) res.push({ name: fullName, text: newText });
    });
    return res;
  }

  // Fixes for an unknown function: one per suggested name, each with every call respelled.
  public fixFunction(text: string, name: string, candidates: Array<string>,
    maxCount: number = 1): Array<IExpressionNameFix> {
    const res: Array<IExpressionNameFix> = [];
    if (!Array.isArray(candidates)) return res;
    // a candidate the call already names gives no fix, so it takes no place among maxCount
    const pool = candidates.filter(candidate => candidate !== name);
    getClosestNames(name, pool, maxCount).forEach(candidate => {
      const newText = this.renameFunction(text, name, candidate);
      if (!!newText) res.push({ name: candidate, text: newText });
    });
    return res;
  }

  // A reference stands between the configured delimiters, so the whole token is replaced rather
  // than the name inside it - {q1} then never matches inside {q10}. Every occurrence goes: they
  // are one and the same defect. The core drops the conversion char from the name it hands over
  // ({#q1}), so the token is looked for with that char as well, and keeps it.
  public renameReference(text: string, reference: string, newReference: string): string | undefined {
    return this.replaceTokens(text, reference, newReference, false);
  }

  private replaceTokens(text: string, reference: string, newReference: string,
    ignoreCase: boolean): string | undefined {
    if (!text || !reference || !newReference) return undefined;
    const start = this.settings.expressionVariableStartDelimiter;
    const end = this.settings.expressionVariableEndDelimiter;
    const prefixes = [""];
    if (!!this.settings.expressionDisableConversionChar) prefixes.push(this.settings.expressionDisableConversionChar);
    let res = text;
    prefixes.forEach(prefix => {
      const token = start + prefix + reference + end;
      const replacement = start + prefix + newReference + end;
      if (!ignoreCase) {
        res = res.split(token).join(replacement);
        return;
      }
      let next = "";
      let i = 0;
      while(i < res.length) {
        if (startsWithCI(res.substring(i, i + token.length), token)) {
          next += replacement;
          i += token.length;
        } else {
          next += res.charAt(i);
          i++;
        }
      }
      res = next;
    });
    return res === text ? undefined : res;
  }

  // The names under the scope prefix the reference starts with, the prefix cut off. Undefined when
  // the root is no scope prefix, nothing follows it, or no candidate is under it - then the scope
  // is not active where the reference stands, and the reference is matched from its root.
  private getScopedCandidates(segments: Array<ParsedRefSegment>, pool: Array<string>): IScopedCandidates | undefined {
    if (segments.length < 2 || segments[0].index !== undefined) return undefined;
    const root = segments[0].name;
    const variables: any = this.settings.expressionVariables;
    const isPrefix = SCOPE_PREFIX_KEYS.some(key => !!variables[key] && variables[key].toLowerCase() === root.toLowerCase());
    if (!isPrefix) return undefined;
    const res: IScopedCandidates = { names: [], candidates: [] };
    pool.forEach(candidate => {
      if (!candidate || !startsWithCI(candidate, root + ".") || candidate.length === root.length + 1) return;
      res.names.push(candidate.substring(root.length + 1));
      res.candidates.push(candidate);
    });
    return res.names.length > 0 ? res : undefined;
  }

  // A call is the name followed by "(". The occurrence is found by hand rather than through a
  // pattern built out of the name: an identifier boundary on the left, spaces and the opening
  // bracket on the right. So the same word written as a string argument, or as part of a longer
  // name, is left exactly where it stands.
  public renameFunction(text: string, name: string, newName: string): string | undefined {
    if (!text || !name || !newName) return undefined;
    let res = "";
    let rest = text;
    let found = false;
    let at = rest.indexOf(name);
    while(at > -1) {
      const before = at > 0 ? rest.charAt(at - 1) : "";
      let after = at + name.length;
      while(after < rest.length && rest.charAt(after).trim() === "") after++;
      if (!isIdentChar(before) && before !== "." && rest.charAt(after) === "(") {
        res += rest.substring(0, at) + newName;
        found = true;
      } else {
        res += rest.substring(0, at + name.length);
      }
      rest = rest.substring(at + name.length);
      at = rest.indexOf(name);
    }
    res += rest;
    return found && res !== text ? res : undefined;
  }
}
