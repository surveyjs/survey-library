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

// A candidate as matched at one level of the reference: its name from that level on, and the
// candidate it was cut from, by index.
interface ILevelCandidate {
  name: string;
  owner: number;
}

interface ILevelMatch {
  // the segment the matched names start at, after the indexed containers walked into
  start: number;
  end: number;
  names: Array<ILevelCandidate>;
}

function firstIndexed(segments: Array<{ index?: number }>, start: number): number {
  for (let i = start; i < segments.length; i++) {
    if (segments[i].index !== undefined) return i;
  }
  return -1;
}

function joinNames(segments: Array<{ name: string }>, start: number, end: number): string {
  const names: Array<string> = [];
  for (let i = start; i <= end; i++) names.push(segments[i].name);
  return names.join(".");
}

// The text outside string literals, mapped by fn, with the strings kept as written. Both quote
// kinds; a backslash escapes only a quote, as in the parser, and an unclosed string runs to the
// end of the text. A token between the delimiters is code as a whole: the parser reads no string
// inside it.
function mapOutsideStrings(text: string, startDelimiter: string, endDelimiter: string,
  fn: (code: string) => string): string {
  let res = "";
  let code = "";
  let i = 0;
  while(i < text.length) {
    const ch = text.charAt(i);
    if (!!startDelimiter && !!endDelimiter && text.substring(i, i + startDelimiter.length) === startDelimiter) {
      const close = text.indexOf(endDelimiter, i + startDelimiter.length);
      const next = close > -1 ? close + endDelimiter.length : text.length;
      code += text.substring(i, next);
      i = next;
      continue;
    }
    if (ch !== "'" && ch !== "\"") {
      code += ch;
      i++;
      continue;
    }
    let end = i + 1;
    while(end < text.length && text.charAt(end) !== ch) {
      const next = text.charAt(end + 1);
      end += text.charAt(end) === "\\" && (next === "'" || next === "\"") ? 2 : 1;
    }
    end = Math.min(text.length, end + 1);
    res += fn(code) + text.substring(i, end);
    code = "";
    i = end;
  }
  return res + fn(code);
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
  // A container written with an index ({m[1].colx}) is handled the same way, against candidates
  // under that container with any index ("m[0].col1"), and its index stays. The text is an
  // expression: a token inside a string literal stays as written.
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
    const pool = candidates.filter(candidate => typeof candidate === "string" && !!candidate && candidate !== raw);
    const scoped = this.getScopedCandidates(parsed.segments, pool);
    const start = !!scoped ? 1 : 0;
    const names = !!scoped ? scoped.names : pool;
    const match = this.matchLevel(parsed.segments, start, names.map((name, i) => ({ name: name, owner: i })), raw, maxCount);
    if (!match) return res;
    const ref = { raw: raw, segments: parsed.segments };
    // the containers walked into are named as the reference writes them, their indexes included
    const containers = match.start > start ? raw.substring(parsed.segments[start].from, parsed.segments[match.start].from) : "";
    match.names.forEach(found => {
      const newText = this.replaceTokens(text, raw, respellRef(ref, match.start, match.end, found.name), true, true);
      const scope = !!scoped ? scoped.candidates[found.owner].substring(0, parsed.segments[0].name.length + 1) : "";
      if (!!newText) res.push({ name: scope + containers + found.name, text: newText });
    });
    return res;
  }

  // The names closest to the segments from start. A container written with an index ({m[0].colx})
  // is handled like a scope prefix: when candidates are under the same container, indexes ignored
  // ("m[0].col1"), only the names after it are matched, so the container and its index stay as
  // written - the candidate's index is only an example. Otherwise the container itself is matched,
  // against the candidates' containers ({mm[0].col1} against "m").
  private matchLevel(segments: Array<ParsedRefSegment>, start: number, pool: Array<ILevelCandidate>,
    raw: string, maxCount: number): ILevelMatch | undefined {
    const indexed = firstIndexed(segments, start);
    if (indexed < 0) return this.suggestAtLevel(segments, start, pool, maxCount);
    if (indexed < segments.length - 1) {
      const container = joinNames(segments, start, indexed).toLowerCase();
      // a candidate the rest of the reference already names gives no fix
      const rest = raw.substring(segments[indexed + 1].from);
      const under: Array<ILevelCandidate> = [];
      pool.forEach(candidate => {
        const candidateSegments = parseValuePath(candidate.name, true);
        const candidateIndexed = firstIndexed(candidateSegments, 0);
        if (candidateIndexed < 0 || candidateIndexed === candidateSegments.length - 1) return;
        if (joinNames(candidateSegments, 0, candidateIndexed).toLowerCase() !== container) return;
        const name = candidate.name.substring(candidateSegments[candidateIndexed + 1].from);
        if (name !== rest) under.push({ name: name, owner: candidate.owner });
      });
      if (under.length > 0) return this.matchLevel(segments, indexed + 1, under, raw, maxCount);
    }
    // an indexed candidate is matched by its container, the part an indexed reference spells here
    return this.suggestAtLevel(segments, start, pool.map(candidate => {
      const candidateSegments = parseValuePath(candidate.name);
      const candidateIndexed = firstIndexed(candidateSegments, 0);
      return candidateIndexed < 0 ? candidate : { name: joinNames(candidateSegments, 0, candidateIndexed), owner: candidate.owner };
    }), maxCount);
  }

  private suggestAtLevel(segments: Array<ParsedRefSegment>, start: number, pool: Array<ILevelCandidate>,
    maxCount: number): ILevelMatch | undefined {
    const suggestion = suggestForSegments(segments, start, pool.map(candidate => candidate.name), maxCount);
    if (!suggestion) return undefined;
    return {
      start: start, end: suggestion.end,
      names: suggestion.names.map(name => pool.filter(candidate => candidate.name === name)[0]),
    };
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
  // ({#q1}), so the token is looked for with that char as well, and keeps it. A token inside a
  // string literal is a value, not a reference, so it stays.
  public renameReference(text: string, reference: string, newReference: string): string | undefined {
    return this.replaceTokens(text, reference, newReference, false, true);
  }

  // renameReference for piped text (a title, html, a choicesByUrl URL): it has no string literals -
  // a quote there is an apostrophe or an attribute quote, and the runtime reads a token inside it.
  public renameTextReference(text: string, reference: string, newReference: string): string | undefined {
    return this.replaceTokens(text, reference, newReference, false, false);
  }

  private replaceTokens(text: string, reference: string, newReference: string,
    ignoreCase: boolean, skipStrings: boolean): string | undefined {
    if (!text || !reference || !newReference) return undefined;
    const start = this.settings.expressionVariableStartDelimiter;
    const end = this.settings.expressionVariableEndDelimiter;
    const prefixes = [""];
    if (!!this.settings.expressionDisableConversionChar) prefixes.push(this.settings.expressionDisableConversionChar);
    const replace = (code: string): string => {
      prefixes.forEach(prefix => {
        const token = start + prefix + reference + end;
        const replacement = start + prefix + newReference + end;
        if (!ignoreCase) {
          code = code.split(token).join(replacement);
          return;
        }
        let next = "";
        let i = 0;
        while(i < code.length) {
          if (startsWithCI(code.substring(i, i + token.length), token)) {
            next += replacement;
            i += token.length;
          } else {
            next += code.charAt(i);
            i++;
          }
        }
        code = next;
      });
      return code;
    };
    const res = skipStrings ? mapOutsideStrings(text, start, end, replace) : replace(text);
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
  // bracket on the right. So the same word as part of a longer name, or anywhere inside a string
  // literal, is left exactly where it stands.
  public renameFunction(text: string, name: string, newName: string): string | undefined {
    if (!text || !name || !newName) return undefined;
    const res = mapOutsideStrings(text, this.settings.expressionVariableStartDelimiter,
      this.settings.expressionVariableEndDelimiter, code => {
        let renamed = "";
        let rest = code;
        let at = rest.indexOf(name);
        while(at > -1) {
          const before = at > 0 ? rest.charAt(at - 1) : "";
          let after = at + name.length;
          while(after < rest.length && rest.charAt(after).trim() === "") after++;
          renamed += rest.substring(0, at) + (!isIdentChar(before) && before !== "." && rest.charAt(after) === "(" ? newName : name);
          rest = rest.substring(at + name.length);
          at = rest.indexOf(name);
        }
        return renamed + rest;
      });
    return res !== text ? res : undefined;
  }
}
