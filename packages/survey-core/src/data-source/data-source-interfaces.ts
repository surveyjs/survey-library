import type { IDataSourceFilterField } from "./data-source-filter-fields";
import type { ISurvey } from "../interfaces/survey-interfaces";

// The data-source contract for DataSourceRecordList. A source has one read, read(request), and declares
// what it does with the request in two ways, on purpose:
// - the read capabilities by flags (capabilities: { paging, filtering, sorting }): every source has
//   a read, so the presence of a method cannot tell what the read does with the range and the view.
//   The list takes the flags when the source is assigned to it; a source that changes them is
//   assigned again;
// - the write capabilities by the presence of the matching method: a source that has "remove" can
//   delete a record, one without it cannot, and so on.
// One read-side method is optional: count(filter), how many records a filter matches, for a source
// that can count without reading the records. Without it the list counts through read.
// A missing flag means false. The list falls back to a local implementation for every capability
// the source does not declare, except a sort a paging source leaves out (see below).
//
// How to write a source (the short version, for the documentation that follows this series):
//
//   // A source that does not page: one read of every record, in source order. The list pages,
//   // filters and sorts the answer on its own side. The answer may be a bare array.
//   const allOrders = {
//     read: () => fetch("/api/orders").then(r => r.json())
//   };
//
//   // A source that pages: every read is ONE request carrying the range and the view the list wants.
//   const source = {
//     capabilities: { paging: true, filtering: true, sorting: true },
//     //   request.skip   the first record to return, in the source's filtered and sorted order
//     //   request.take   how many; 0 means "everything from skip"
//     //   request.filter the expression text of question.filterExpression, "" for no filter. When a
//     //                  Filter Control filters the question too, it is the authored expression
//     //                  and the control's combined, each one bracketed:
//     //                  "({country} = 'de') and ({price} > 10)". Convert it (see below), never
//     //                  pattern-match it - and expect more requests: every change a control
//     //                  commits is one.
//     //   request.sort   { field, direction } descriptors, applied in array order, [] for none
//     // The same filter and sort, the view in force, are question.getDataView() at any time.
//     // The answer is { records, total?, hasMore? }. "total" is the number of records the filter
//     // matches; leave it out when counting them is expensive - the list then learns the end from
//     // "hasMore", or from a window that came back shorter than "take".
//     read: (request) =>
//       post("/api/orders/query", { ...request, filter: toFilterTree(request.filter) })
//         .then(r => ({ records: r.items, total: r.total })),
//     // Optional: how many records a filter matches, without the records - the "Show N items" count
//     // of a Filter Control's dialog. Without it the list reads { skip: 0, take: 1, filter, sort: [] }
//     // and keeps the answer's "total".
//     count: (filter) => fetch(`/api/orders/count?where=${translate(filter)}`).then(r => r.json()),
//     // The record field that identifies a record: every write below receives record[keyField] as
//     // its key. Required for writing: a source without it is read-only, whatever methods it has.
//     keyField: "id",
//     // Optional, one capability each. Missing insert -> no add button; missing remove -> no
//     // delete button; missing update -> the question is read-only. The source assigns the key and
//     // decides where the record is kept: return the stored record (or a promise of it) so that the
//     // list learns the key.
//     insert: (record, sourceIndex) => post("/api/orders", { at: sourceIndex, record }),
//     // Send the changed fields only: another question on the same source may hold an older copy.
//     update: (key, record, changedFields) => patch(`/api/orders/${key}`, pick(record, changedFields)),
//     remove: (key) => del(`/api/orders/${key}`)
//   };
//   matrixQuestion.dataSource = source;   // or panelQuestion.dataSource = source
//
// A source is never asked to move a record: a matrix whose records come from a data source does not
// reorder its rows (allowRowReorder is ignored), because a position in the whole source is not
// something every source can honor.
//
// A source WITHOUT keyField is read-only: the list sends it no insert, update or remove, so no
// write ever names a record by its position. It may still page, sort and filter on its side. The
// in-memory sources (ArrayDataSource, SurveyValueDataSource and any other subclass of
// LocalDataSource) are the exception: their writes are synchronous, so a write names a record
// by its storage index. A write of such a source that returns a promise is reported as an error
// (onDataSourceError), and the list reads the window again from the storage; a source with
// asynchronous writes needs keyField. Such a source has
// one writer: assigned to a second question, it is read-only there (DataSourceRecordList.assignSource). sourceIndex, where it is passed on its own, is the position in the WHOLE source - the list
// has already added the offset of the page the edit was made on.
//
// Where an added record is kept is the source's to decide: insert receives the position the
// respondent added it at, returns the stored record, and the next read shows the record where the
// source put it. Until the next page, sort or filter change the record stays shown where it was added.
//
// A keyed source and a new record: the list addresses a record by the key the source assigned, so
// return the stored record from insert. The edits and removes made to the new record before
// that answer lands are queued behind the insert and sent, in order, with the key once it arrives;
// an update sent then carries the fields the source filled in as well. What is still lost is a write
// to a record whose insert failed or answered without the key: it stays in the window,
// onDataSourceError reports it for its own operation, and the next read reconciles.
//
// keyField has nothing to do with question.keyName (the uniqueness validator of the matrix and the
// dynamic panel): one names a record for the source, the other forbids duplicate answers.
//
// The filter is a survey expression over the record fields, e.g. "{country} = 'de' and {age} > 18".
// The list never parses it. A source sends the server toFilterTree(request.filter) instead of the
// text: a documented JSON tree (build/filter-tree.schema.json, "survey-core/filter-tree.schema.json")
// with every value kept as a value, so a server in any language reads it without our parser. A
// filter the tree cannot express (arithmetic, a function of a field, a function that reads the
// survey) throws an Error naming the part. A Node server can render the whole request as SQL, a
// MongoDB query or an OData query with survey-core/query instead. Never paste the expression text,
// or any value from it, into a query.
//
// filtering and sorting mean something only together with paging. A source that does not page
// answers with every record, and the list filters and sorts that answer itself, whatever the two
// flags say; its request is always { skip: 0, take: 0, filter: "", sort: [] }. A paging source
// declares each of the two on its own: a source that pages and sorts but cannot filter declares
// { paging: true, sorting: true }. The list never filters or sorts one page locally. While the list
// has a filter or a sort that a paging source has not declared, the source is read whole: the
// request is the one of a source that does not page, and the list filters, sorts and pages the
// answer itself. Once no undeclared part is set, the source is paged again. Declare filtering and
// sorting to keep a filter or a sort from reading every record. A paged read therefore carries the
// view as it is: "" for no filter, [] for no sort. One case is refused: a source that filters but
// cannot sort, with a filter the list cannot run itself (an async function) - a sort would need the
// list to run it, so the read is not sent, the window in force stays, and survey.onDataSourceError
// reports the operation "read".
//
// Every method may return a value or a Promise. A rejected promise is reported through
// survey.onDataSourceError with the operation name, except count's (no count, no error); the
// records the question shows are kept as they are. While a source is attached the question is excluded from survey.data - the records are
// the source's, not an answer - and question.isReady is false while a page is being read.

export type SortDirection = "asc" | "desc";
export type DataSourceFieldType = "string" | "number" | "date" | "boolean" | "any";
// The source methods the list calls; a capability is declared by the presence of the method.
export type DataSourceMethod = "read" | "insert" | "update" | "remove" | "move";
/* The operation survey.onDataSourceError names: a source method that failed or was refused, or
   "count" - the record count, which the question refuses to set while the source owns it. */
export type DataSourceErrorOperation = DataSourceMethod | "count";

// A missing direction is ascending.
export interface ISortCriterion {
  field: string;
  direction?: SortDirection;
}
// One read = one request: the range and the view the list wants, so that the source keeps no state
// of its own and two questions can share it.
export interface IDataSourceReadRequest {
  // The first record to return, in the source's filtered and sorted order.
  skip: number;
  // How many records to return; 0 means "everything from skip".
  take: number;
  // The expression text of the filter, "" for no filter. The list never parses it.
  filter: string;
  /* The sort descriptors, applied in array order; [] for the source order. Every criterion the list
     sends has a direction, "asc" or "desc", although the type says it is optional: the source shares
     ISortCriterion with the question's sortCriteria, where a missing direction is ascending. */
  sort: Array<ISortCriterion>;
}
export interface IDataSourceReadResult {
  records: Array<any>;
  // Absent -> the source does not know how many records match. The list then learns the end from
  // hasMore, or from a window shorter than the take it asked for.
  total?: number;
  // Optional, read only when total is absent: are there records behind this window? Absent ->
  // inferred: a full window (records.length >= take, take > 0) may have more, a short one is the end.
  hasMore?: boolean;
}
// What the source does on its own side with a read request. A missing flag means false. See the
// header for what each flag means with and without paging.
export interface IDataSourceCapabilities {
  paging?: boolean;
  filtering?: boolean;
  sorting?: boolean;
}
/**
 * Defines how SurveyJS reads records from a data source and writes changes back when supported. Dynamic Matrix and Dynamic Panel accept this interface through their [`dataSource`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#dataSource) property.
 *
 * Every source must implement the [`read`](#read) method. In addition, implement the [`insert`](#insert), [`update`](#update), and [`remove`](#remove) methods to support the corresponding write operations.
 * @since 3.3.1
 */
export interface IDataSource {
  /**
   * An object that specifies which operations the source performs when reading records.
   *
   * This object contains the Boolean flags listed below. All the flags default to `false`. For each enabled flag, the source must do the following:
   *
   * - `paging`\
   * Skip the first `skip` records, then return up to `take` records. If `take` is 0, return all remaining records.
   *
   * - `filtering`\
   * Keep only records that match `filter` before paging. Requires `paging`.
   *
   * - `sorting`\
   * Order records by `sort` before paging. Requires `paging`.
   *
   * SurveyJS reads these flags when you assign the source. If the source lacks paging or can't handle the active filter or sort, SurveyJS loads all records and processes them locally. If the filter can't run locally, SurveyJS keeps the current records and reports a read error through the [`onDataSourceError`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onDataSourceError) event.
   * @see read
   * @since 3.3.1
   */
  capabilities?: IDataSourceCapabilities;

  /**
   * Reads records using the requested offset, limit, filter, and sort order.
   *
   * The request contains the following fields:
   *
   * - `skip`\
   * Zero-based offset after filtering and sorting.
   *
   * - `take`\
   * Maximum number of records to return. `0` requests all remaining records.
   *
   * - `filter`\
   * A SurveyJS expression that combines [`filterExpression`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#filterExpression) with [active Filter control conditions](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#combinedExpression) using `and`. `""` matches all records.
   *
   * - `sort`\
   * An array of `{ field, direction }` objects in priority order. `direction` is `"asc"` or `"desc"`. `[]` keeps source order.
   *
   * Return a record array or an object with the following fields:
   *
   * - `records`\
   * The requested records in order.
   *
   * - `total`\
   * Optional count of all matching records across all pages.
   *
   * - `hasMore`\
   * Optional flag that tells SurveyJS whether more records follow when `total` is omitted. If both fields are omitted, a page with fewer than `take` records tells SurveyJS it has reached the end of the results.
   *
   * SurveyJS requests all records in source order with `{ skip: 0, take: 0, filter: "", sort: [] }`.
   * @param request The criteria for selecting and ordering records.
   * @returns A record array or result object, directly or through a `Promise`.
   * @see insert
   * @see update
   * @see remove
   * @see count
   * @see capabilities
   * @since 3.3.1
   */
  read(request: IDataSourceReadRequest):
    Array<any> | IDataSourceReadResult | Promise<Array<any> | IDataSourceReadResult>;

  /**
   * Returns the number of records that match a filter.
   *
   * SurveyJS calls this method to show a preview count in the [Filter](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel) control when the source supports paging and filtering.
   *
   * If this method is omitted, SurveyJS calls `read({ skip: 0, take: 1, filter, sort: [] })` and uses the returned `total`. If the count request fails, the preview count is unavailable.
   * @param filter A SurveyJS filter expression over record fields.
   * @returns The number of matching records or `undefined` if the count is unknown, directly or through a `Promise`.
   * @see read
   * @see insert
   * @see update
   * @see remove
   * @see capabilities
   * @since 3.3.1
   */
  count?(filter: string): number | undefined | Promise<number | undefined>;

  /**
   * The name of the field that contains each record's stable, unique identifier, such as `"id"`.
   *
   * Specify `keyField` to enable writes on a custom source. In-memory sources can use storage indexes for synchronous writes.
   * @since 3.3.1
   */
  keyField?: string;

  /**
   * Adds a record to the source.
   *
   * The source determines where to store the record and assigns its key if [`keyField`](#keyField) is set. SurveyJS uses the returned key for subsequent edits and deletions.
   * @param record The values of the new record, with the key field omitted.
   * @param insertIndex The requested zero-based insertion index, including the page offset.
   * @returns For a source with `keyField`, the stored record with its assigned key, directly or through a `Promise`. A source that writes by storage index can return `void`.
   * @see read
   * @see update
   * @see remove
   * @see count
   * @see capabilities
   * @since 3.3.1
   */
  insert?(record: any, insertIndex: number): any | Promise<any>;

  /**
   * Updates the record identified by `key`.
   *
   * Apply only the fields listed in `changedFields` so that other changes to the stored record are preserved.
   * @param key The key of the record to update.
   * @param record The question's copy of the record with the changes applied.
   * @param changedFields The names of the fields that changed.
   * @returns `void` or a `Promise<void>` that resolves when the update completes.
   * @see read
   * @see insert
   * @see remove
   * @see count
   * @see capabilities
   * @since 3.3.1
   */
  update?(key: any, record: any, changedFields: Array<string>): void | Promise<void>;

  /**
   * Deletes the record identified by `key`.
   * @param key The key of the record to delete.
   * @returns `void` or a `Promise<void>` that resolves when the deletion completes.
   * @see read
   * @see insert
   * @see update
   * @see count
   * @see capabilities
   * @since 3.3.1
   */
  remove?(key: any): void | Promise<void>;

  // Present -> the source collects the writes of func and applies them as one; absent -> the list
  // just runs func. See DataSourceRecordList.batch.
  // The order contract with a source whose writes answer asynchronously: the push chain sends one write
  // at a time, so only the writes the list makes while the chain is idle reach the source inside batch -
  // the group's first write, and each later one only while the previous ones answered synchronously.
  // The other writes of the group are sent after batch returned, in the group's order, each once the
  // previous one settled: a write of a record the group inserted carries the key the insert answered,
  // and a rejected write is reported (onError) without stopping the writes behind it. Sending the whole
  // group inside batch would send a write before its insert answered the key.
  batch?(func: () => void): void;
}
export interface IDataSourceField {
  name: string;
  dataType?: DataSourceFieldType;
  compare?(a: any, b: any): number;
  // Present -> the field is read, never stored: its value comes from the record index, the record or
  // both, and a key of the same name in the record is ignored for it. The sort reads it, and the
  // filter expression gets it as a variable beside the record's own keys.
  getValue?(record: any, index: number): any;
}
/* isInsertAnswer: the change is the answer of an insert, which may bring fields the client did not
   send (a server default, a computed column). isSort: the reset of a view the list ran itself with
   the filter it had - a sort, a cleared sort, or the same view assigned again: the records are the ones
   the filter passed, only reordered (see DataSourceRecordList.setView). */
export type IDataSourceRecordListChange =
  { type: "reset", isSort?: boolean } |
  { type: "recordChanged", index: number, field: string, isInsertAnswer?: boolean } |
  { type: "recordAdded", index: number } |
  { type: "recordRemoved", index: number } |
  { type: "recordMoved", from: number, to: number } |
  { type: "loading", isLoading: boolean } |
  { type: "pageChanged" };

export interface IDataSourceRecordListOwner {
  getFields(): Array<IDataSourceField>;
  onDataListChanged(change: IDataSourceRecordListChange): void;
  /* The outermost write of the list has ended: after its notifications, or when it unwound with an
     exception. Raised once per outermost write (see DataSourceRecordList.isWriteOpen). */
  onWriteEnded?(): void;
  // No read and no write is pending any more: what the source was asked for has arrived or failed.
  onDataSettled?(): void;
  // The first write the source has not answered was sent.
  onWritesStarted?(): void;
  // Another list took the claim on the in-memory source this list wrote (DataSourceRecordList.assignSource): it only reads it now.
  onSourceWriterChanged?(): void;
  /* A read entered the queue behind the pending writes, or left it: hasPendingRead may have changed while
     isLoading (the read in flight) did not. */
  onPendingReadChanged?(): void;
  /* A read or a write of the source failed. The owner hears it from the list's construction on: the
     first load of a read-through list runs before anyone could assign the list's onError. */
  onDataError?(error: any, operation: DataSourceErrorOperation): void;
  /* The survey of the question the list belongs to: the asynchronous writes of the lists in one
     survey that share a source object are ordered (DataSourceChannel.getForeignWrites). */
  getSurvey?(): ISurvey;
}

// What a question that can be filtered by a Filter Control answers. The records questions implement
// it; the control never imports them and asks by capability.
export interface IDataSourceFilterTarget {
  getFilterFields(): Array<IDataSourceFilterField>;
  setControlFilter(key: string, expression: string): void;
  getControlFilter(key: string): string;
  /* Optional: a Filter Control attaches to its target while it is bound and detaches when it lets go (the key is
     the control's). While one is bound, the target renders its records in the records container
     (QuestionRecordsModel.hasRecordsContent), so the status region is there before the control's filter leaves no
     record, and a screen reader announces the text that appears in it. */
  attachFilterControl?(key: string): void;
  detachFilterControl?(key: string): void;
  // Optional: how many records there would be if this control filtered by expression - before the
  // control applies it. undefined (or no method) when the count cannot be known.
  getControlFilterCount?(key: string, expression: string): Promise<number | undefined>;
  // Optional: a target with no such method takes no name, and every such entry is a field of the record.
  // Whether a name is a record key this target's questions take: a column's or a template question's
  // name or value name, or the dotted path of a child of a record question (Multiple Textboxes, a
  // composite) - or a path into a key the filter cannot filter by (isFilterRecordKeyExcluded). A
  // Filter Control's fields entry that names no field of the target's list and no such key is a field
  // of the record the target has no column for, a path into a key the filter offers included
  // ("customer.country" next to a "customer" column).
  hasRecordField?(name: string): boolean;
  // Optional: the rows of a target whose rows are its records (a matrix with fixed rows) - a record is
  // one of them, which a filter reads by the row's own variables ({rowValue}, {rowTitle}). The AI of a
  // Filter Control lists them.
  getFilterRows?(): Array<{ value: any, text: string }>;
  // Optional: true while each filter write is a request to an assigned data source - one that pages and is not
  // read whole; an in-memory array (LocalDataSource) and records read whole are filtered in memory. The
  // control then debounces the respondent's changes (settings.filterApplyDelay). A target with no such method is
  // written at once.
  shouldDebounceFilter?(): boolean;
}
