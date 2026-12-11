import { ILintRule, LintContext } from "../rule";
import { classifySiteRefs, getDependencyRefs } from "../expression-utils";
import { canonicalTargetSlot, getCycleSlot, getRefCycleSlot } from "../cycle-slots";
import { isValueQuestion } from "../record-fields";
import { collectAmbiguousNames } from "../constant-env";
import { findCycles } from "../graph";
import { DataScopeRecord, equalsCI, ExpressionSite, ParsedRef, TriggerRecord } from "../symbols";
import { isNameScopeMode } from "../name-scopes";
import { SurveyLintReasons } from "../reasons";
import { classifySelfWrite, getRefSelfKind, SelfWriteKind } from "../self-write";

const reasons = SurveyLintReasons["cycle/value-write"];

// The question properties that write the question's own value when their expressions run.
// setValueIf and setValueExpression act as one writer: the runtime evaluates them as a pair.
const QUESTION_WRITE_GROUPS: Array<{ key: string, props: Array<string> }> = [
  { key: "setValue", props: ["setValueIf", "setValueExpression"] },
  { key: "resetValue", props: ["resetValueIf"] },
  { key: "defaultValue", props: ["defaultValueExpression"] },
];

// One thing that writes a value slot: a question property group, a trigger, or a calculated
// value. Nodes are writers rather than slots because one slot may have several writers.
interface ValueWriter {
  id: string;
  kind: "question" | "trigger" | "calculatedValue";
  path: string;
  label: string;
  // the canonical slot: the element NAME, the same canonical form reads resolve to (a data path in a nesting
  // mode, getCycleSlot)
  slot: string;
  // "none": the valueName when the question has one - a second name for the same slot, checked
  // for ambiguity next to the canonical one
  altSlot?: string;
  reads: Array<string>;
  // how the expression producing the written value uses that value (Bug#12407)
  selfWrite: SelfWriteKind;
  usesDefaultValueExpression: boolean;
  // set for a calculated value, as cycle/calculated-value names it, so a suppression by name applies
  elementName?: string;
  elementType?: string;
}

// The properties whose result is the written value; the others of a group only decide when it runs
const VALUE_PROPS = new Set<string>(["setValueExpression", "defaultValueExpression", "expression"]);

function canonicalSlot(ctx: LintContext, root: string): string {
  const record = ctx.index.findByDataName(root);
  return (record && record.name ? record.name : root).toLowerCase();
}

interface SiteRead {
  raw: string;
  slot: string;
  // the whole value of the slot, not a part of it ({q.a}, {q[0]})
  isWhole: boolean;
}

// The slots a site reads, the names its unquoted inArray filters read included: the runtime re-runs
// the expression when they change. Scoped references live inside a row/panel and are skipped -
// except {self} in the expression itself, which reads the very value the owner writes. A filter
// runs in the item and survey scope, where {self} names nothing.
function getSiteReadRefs(ctx: LintContext, site: ExpressionSite, selfSlot?: string): Array<SiteRead> {
  if (!site || !site.ast) return [];
  const selfVar = ctx.index.settings.expressionVariables.self;
  const ownRefs = new Set<ParsedRef>(site.inArrayOf ? [] : classifySiteRefs(site, ctx.index, ctx.options));
  const res: Array<SiteRead> = [];
  getDependencyRefs(site, ctx.index, ctx.options).forEach(ref => {
    if (ref.status === "scoped-resolved" || ref.status === "scoped-unknown") {
      if (!!selfSlot && ownRefs.has(ref) && !!ref.scopePrefix && equalsCI(ref.scopePrefix, selfVar)) {
        // the segments keep the prefix: {self} is one segment, {self.a} two
        res.push({ raw: ref.raw, slot: selfSlot, isWhole: getRefSelfKind(ref) === "whole" });
      }
      return;
    }
    if (ref.status === "skipped" || ref.segments.length === 0) return;
    res.push({
      raw: ref.raw,
      slot: getRefCycleSlot(ref, ctx.index, () => canonicalSlot(ctx, ref.segments[0].name)),
      isWhole: getRefSelfKind(ref) === "whole",
    });
  });
  return res;
}

function getSiteReads(ctx: LintContext, site: ExpressionSite, selfSlot?: string): Array<string> {
  return getSiteReadRefs(ctx, site, selfSlot).map(read => read.slot);
}

// The strict dot-prefixes of a slot, outer first: "address.city" gives "address". A nesting mode only: in "none"
// a slot is a name, and a dot in it is part of the name.
function getSlotPrefixes(ctx: LintContext, slot: string): Array<string> {
  const res: Array<string> = [];
  if (!isNameScopeMode(ctx.index)) return res;
  for (let pos = slot.indexOf("."); pos > -1; pos = slot.indexOf(".", pos + 1)) res.push(slot.substring(0, pos));
  return res;
}

function getSelfWrite(ctx: LintContext, sites: Array<ExpressionSite>, slot: string, selfSlot?: string): SelfWriteKind {
  const site = sites.filter(item => VALUE_PROPS.has(item.prop))[0];
  if (!site || !site.ast) return "none";
  const reads = getSiteReadRefs(ctx, site, selfSlot);
  const containers = getSlotPrefixes(ctx, slot);
  return classifySelfWrite(site.ast, variable => {
    const read = reads.filter(item => item.raw === variable.variable)[0];
    if (!read) return undefined;
    // the object of a container around the value holds the value: a part of what the expression reads
    if (containers.indexOf(read.slot) > -1) return "part";
    if (read.slot !== slot) return undefined;
    return read.isWhole ? "whole" : "part";
  });
}

// A nesting mode: the data paths that more than one declaration answers - two questions on one key of one object, a
// container object on a question's key, a calculated value on a key of the survey data - the way collectAmbiguousNames
// counts names in "none". A namesake in another object is no guess: its path differs.
function collectAmbiguousSlots(ctx: LintContext): { has(slot: string): boolean } {
  const counts = new Map<string, number>();
  const bump = (slot: string): void => {
    counts.set(slot, (counts.get(slot) || 0) + 1);
  };
  const visit = (scope: DataScopeRecord): void => {
    scope.questions.forEach(records => records.forEach(record => {
      // a matrix column has no data scope of its own, and no writer of its own either
      if (isValueQuestion(record) && record.dataScope === scope) bump(getCycleSlot(record, ctx.index));
    }));
    scope.children.forEach(children => children.forEach(child => {
      bump(getCycleSlot(child.valueRecord, ctx.index));
      visit(child);
    }));
  };
  [ctx.index.rootScope].concat(ctx.index.recordScopes).forEach(visit);
  ctx.index.calculatedValueList.forEach(cv => bump(cv.name.toLowerCase()));
  return { has: (slot: string): boolean => counts.get(slot) > 1 };
}

// A writer that reads its own value only to keep it, or only in a condition deciding when it runs,
// settles after one run: those reads are no edge back to the writers of the same value
function withoutSettledSelfReads(reads: Array<string>, slot: string, selfWrite: SelfWriteKind): Array<string> {
  if (selfWrite === "copy" || selfWrite === "rewrite") return reads;
  return reads.filter(read => read !== slot);
}

function buildQuestionWriters(ctx: LintContext): Array<ValueWriter> {
  const groupByProp = new Map<string, { key: string, props: Array<string> }>();
  QUESTION_WRITE_GROUPS.forEach(group => group.props.forEach(prop => groupByProp.set(prop, group)));
  // per owner, per group: the sites the group's expressions live in
  const sitesByWriter = new Map<string, { sites: Array<ExpressionSite>, group: { key: string } }>();
  ctx.forEachSite("parsed", site => {
    const owner = site.owner;
    if (!owner || owner.kind !== "question" || (owner.scope && owner.scope.length > 0)) return;
    const group = groupByProp.get(site.prop);
    if (!group) return;
    const id = owner.path + "#" + group.key;
    let entry = sitesByWriter.get(id);
    if (!entry) {
      entry = { sites: [], group: group };
      sitesByWriter.set(id, entry);
    }
    entry.sites.push(site);
  });
  const res: Array<ValueWriter> = [];
  sitesByWriter.forEach((entry, id) => {
    const owner = entry.sites[0].owner;
    const slot = getCycleSlot(owner, ctx.index);
    const props = entry.sites.map(site => site.prop);
    const reads: Array<string> = [];
    entry.sites.forEach(site => getSiteReads(ctx, site, slot).forEach(read => reads.push(read)));
    const selfWrite = getSelfWrite(ctx, entry.sites, slot, slot);
    res.push({
      id: id,
      kind: "question",
      path: entry.sites[0].path,
      label: owner.name + "." + props.join("/"),
      slot: slot,
      altSlot: owner.valueName && !isNameScopeMode(ctx.index) ? owner.valueName.toLowerCase() : undefined,
      reads: withoutSettledSelfReads(reads, slot, selfWrite),
      selfWrite: selfWrite,
      usesDefaultValueExpression: props.indexOf("defaultValueExpression") > -1,
    });
  });
  return res;
}

function buildTriggerWriter(ctx: LintContext, trigger: TriggerRecord): ValueWriter {
  const reads: Array<string> = [];
  const sites = (trigger.expressionSite ? [trigger.expressionSite] : [])
    .concat(trigger.extraSites || []);
  sites.forEach(site => getSiteReads(ctx, site).forEach(read => reads.push(read)));
  const fromName = trigger.json ? trigger.json.fromName : undefined;
  if (typeof fromName === "string" && fromName) {
    reads.push(canonicalTargetSlot(fromName, ctx.index, ctx.options, canonicalSlot(ctx, fromName)));
  }
  return {
    id: trigger.path,
    kind: "trigger",
    path: trigger.path,
    label: trigger.path + " (" + (trigger.type || "trigger") + " -> " + trigger.setToName + ")",
    slot: canonicalTargetSlot(trigger.setToName, ctx.index, ctx.options, canonicalSlot(ctx, trigger.setRoot)),
    reads: reads,
    selfWrite: "none",
    usesDefaultValueExpression: false,
  };
}

function getMessage(members: Array<ValueWriter>, isSelf: boolean): string {
  let message: string;
  if (isSelf && members[0].selfWrite === "copy") {
    message = "The " + members[0].label + " only copies the value it writes, so it never sets a value.";
  } else if (isSelf) {
    message = "The " + members[0].label + " computes the value it writes from that value itself," +
      " so each run starts from the previous result and the value depends on how many times it runs.";
  } else {
    message = "Values are written in a loop: " + members.map(member => member.label).join(" -> ") +
      ". Each write reruns the expressions that read it, so the final values depend on the" +
      " order of answers.";
  }
  if (members.some(member => member.usesDefaultValueExpression)) {
    message += " A defaultValueExpression applies only until its question is answered.";
  }
  return message;
}

// The cross-domain companion of cycle/calculated-value and cycle/trigger: one graph over
// everything that writes a value (question setValue/reset/default expressions, triggers,
// calculated values), so a loop spanning the domains is seen. A loop living entirely inside
// one of the two older rules is skipped here - it is already reported there. The exception is a
// calculated value that only copies itself: it never loops, cycle/calculated-value skips it, and
// it is reported here.
export const cycleValueWriteRule: ILintRule = {
  id: "cycle/value-write",
  defaultSeverity: "warning",
  run(ctx: LintContext): void {
    const ambiguous = isNameScopeMode(ctx.index) ? collectAmbiguousSlots(ctx) : collectAmbiguousNames(ctx.index);
    const writers = buildQuestionWriters(ctx)
      .concat(ctx.index.triggers.filter(trigger => !!trigger.setRoot)
        .map(trigger => buildTriggerWriter(ctx, trigger)));
    ctx.index.calculatedValueList.forEach(cv => {
      if (!cv.site || !cv.site.ast) return;
      const slot = cv.name.toLowerCase();
      const selfWrite = getSelfWrite(ctx, [cv.site], slot);
      writers.push({
        id: cv.path,
        kind: "calculatedValue",
        // the expression, as for a question writer and as cycle/calculated-value reports it
        path: cv.site.path,
        label: "calculatedValue \"" + cv.name + "\"",
        slot: slot,
        reads: withoutSettledSelfReads(getSiteReads(ctx, cv.site), slot, selfWrite),
        selfWrite: selfWrite,
        usesDefaultValueExpression: false,
        elementName: cv.name,
        elementType: "calculatedvalue",
      });
    });
    const byId = new Map<string, ValueWriter>();
    const bySlot = new Map<string, Array<ValueWriter>>();
    writers.forEach(writer => {
      byId.set(writer.id, writer);
      // an ambiguous slot name is a guess about which declaration a read addresses - leave it out
      if (ambiguous.has(writer.slot) || (!!writer.altSlot && ambiguous.has(writer.altSlot))) return;
      let bucket = bySlot.get(writer.slot);
      if (!bucket) {
        bucket = [];
        bySlot.set(writer.slot, bucket);
      }
      bucket.push(writer);
    });
    // a nesting mode: the writers of the slots inside each container object, by the object's slot
    const underSlot = new Map<string, Array<ValueWriter>>();
    bySlot.forEach((bucket, slot) => getSlotPrefixes(ctx, slot).forEach(prefix => {
      let under = underSlot.get(prefix);
      if (!under) {
        under = [];
        underSlot.set(prefix, under);
      }
      under.push(...bucket);
    }));
    // what a read of a slot reruns on (cycleSlotsOverlap): a write of the slot itself, of a container object around
    // it, or of a slot inside the object it reads
    const getEdges = (id: string): Array<string> => {
      const res: Array<string> = [];
      const reader = byId.get(id);
      const settles = reader.selfWrite !== "copy" && reader.selfWrite !== "rewrite";
      const add = (writers: Array<ValueWriter>, read: string): void => (writers || []).forEach(writer => {
        // a read of the reader's own container object only decides when it runs, as a read of its own value does
        // (withoutSettledSelfReads): no edge back to itself, but the edges to the other writers inside stay
        if (writer === reader && settles && read !== writer.slot) return;
        if (res.indexOf(writer.id) < 0) res.push(writer.id);
      });
      reader.reads.forEach(read => {
        add(bySlot.get(read), read);
        getSlotPrefixes(ctx, read).forEach(prefix => add(bySlot.get(prefix), read));
        add(underSlot.get(read), read);
      });
      return res;
    };
    findCycles(writers.map(writer => writer.id), getEdges).forEach(cycle => {
      const members = cycle.map(id => byId.get(id));
      const isSelf = cycle.length === 1;
      const isCopy = isSelf && members[0].selfWrite === "copy";
      // a loop entirely inside one domain is that rule's finding, not a second one here - except a
      // calculated value that only copies itself: it never loops, so cycle/calculated-value skips it
      if (members.every(member => member.kind === "trigger")) return;
      if (!isCopy && members.every(member => member.kind === "calculatedValue")) return;
      ctx.report({
        message: getMessage(members, isSelf),
        path: members[0].path,
        elementName: members[0].elementName,
        elementType: members[0].elementType,
        reason: isCopy ? reasons.copiesItself : isSelf ? reasons.self : reasons.loop,
        messageData: {
          cycle: cycle.concat([cycle[0]]),
          names: cycle.slice(),
          labels: members.map(member => member.label),
          members: members.map(member => ({
            path: member.path, kind: member.kind, slot: member.slot,
          })),
        },
        related: members.map(member => member.elementName
          ? { path: member.path, elementName: member.elementName }
          : { path: member.path }),
      });
    });
  },
};
