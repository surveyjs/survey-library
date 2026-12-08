---
title: IDataSource
product: Form Library
api-type: interface
description: Defines how SurveyJS reads records from a data source and writes changes back when supported.
source: https://surveyjs.io/form-library/documentation/api-reference/idatasource
---

# `IDataSource`

Defines how SurveyJS reads records from a data source and writes changes back when supported. Dynamic Matrix and Dynamic Panel accept this interface through their [`dataSource`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#dataSource) property.

Every source must implement the [`read`](#read) method. In addition, implement the [`insert`](#insert), [`update`](#update), and [`remove`](#remove) methods to support the corresponding write operations.

Available since: v3.3.1

## Properties

### `capabilities`

**Type**: `IDataSourceCapabilities`

An object that specifies which operations the source performs when reading records.

This object contains the Boolean flags listed below. All the flags default to `false`. For each enabled flag, the source must do the following:

- `paging`\
Skip the first `skip` records, then return up to `take` records. If `take` is 0, return all remaining records.

- `filtering`\
Keep only records that match `filter` before paging. Requires `paging`.

- `sorting`\
Order records by `sort` before paging. Requires `paging`.

SurveyJS reads these flags when you assign the source. If the source lacks paging or can't handle the active filter or sort, SurveyJS loads all records and processes them locally. If the filter can't run locally, SurveyJS keeps the current records and reports a read error through the [`onDataSourceError`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onDataSourceError) event.

Available since: v3.3.1

**Related APIs:** [`read`](#read)

### `keyField`

**Type**: `string`

The name of the field that contains each record's stable, unique identifier, such as `"id"`.

Specify `keyField` to enable writes on a custom source. In-memory sources can use storage indexes for synchronous writes.

Available since: v3.3.1

## Methods

### `count()`

**Return value:** `number | Promise<number>` &ndash; The number of matching records or `undefined` if the count is unknown, directly or through a `Promise`.

Returns the number of records that match a filter.

SurveyJS calls this method to show a preview count in the [Filter](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel) control when the source supports paging and filtering.

If this method is omitted, SurveyJS calls `read({ skip: 0, take: 1, filter, sort: [] })` and uses the returned `total`. If the count request fails, the preview count is unavailable.

Available since: v3.3.1

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `filter` | `string` | A SurveyJS filter expression over record fields. |

**Related APIs:** [`read`](#read), [`insert`](#insert), [`update`](#update), [`remove`](#remove), [`capabilities`](#capabilities)

### `insert()`

**Return value:** `any` &ndash; For a source with `keyField`, the stored record with its assigned key, directly or through a `Promise`. A source that writes by storage index can return `void`.

Adds a record to the source.

The source determines where to store the record and assigns its key if [`keyField`](#keyField) is set. SurveyJS uses the returned key for subsequent edits and deletions.

Available since: v3.3.1

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `record` | `any` | The values of the new record, with the key field omitted. |
| `insertIndex` | `number` | The requested zero-based insertion index, including the page offset. |

**Related APIs:** [`read`](#read), [`update`](#update), [`remove`](#remove), [`count`](#count), [`capabilities`](#capabilities)

### `read()`

**Return value:** `any[] | IDataSourceReadResult | Promise<any[] | IDataSourceReadResult>` &ndash; A record array or result object, directly or through a `Promise`.

Reads records using the requested offset, limit, filter, and sort order.

The request contains the following fields:

- `skip`\
Zero-based offset after filtering and sorting.

- `take`\
Maximum number of records to return. `0` requests all remaining records.

- `filter`\
A SurveyJS expression that combines [`filterExpression`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#filterExpression) with [active Filter control conditions](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel#combinedExpression) using `and`. `""` matches all records.

- `sort`\
An array of `{ field, direction }` objects in priority order. `direction` is `"asc"` or `"desc"`. `[]` keeps source order.

Return a record array or an object with the following fields:

- `records`\
The requested records in order.

- `total`\
Optional count of all matching records across all pages.

- `hasMore`\
Optional flag that tells SurveyJS whether more records follow when `total` is omitted. If both fields are omitted, a page with fewer than `take` records tells SurveyJS it has reached the end of the results.

SurveyJS requests all records in source order with `{ skip: 0, take: 0, filter: "", sort: [] }`.

Available since: v3.3.1

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `request` | `IDataSourceReadRequest` | The criteria for selecting and ordering records. |

**Related APIs:** [`insert`](#insert), [`update`](#update), [`remove`](#remove), [`count`](#count), [`capabilities`](#capabilities)

### `remove()`

**Return value:** `void | Promise<void>` &ndash; `void` or a `Promise<void>` that resolves when the deletion completes.

Deletes the record identified by `key`.

Available since: v3.3.1

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `key` | `any` | The key of the record to delete. |

**Related APIs:** [`read`](#read), [`insert`](#insert), [`update`](#update), [`count`](#count), [`capabilities`](#capabilities)

### `update()`

**Return value:** `void | Promise<void>` &ndash; `void` or a `Promise<void>` that resolves when the update completes.

Updates the record identified by `key`.

Apply only the fields listed in `changedFields` so that other changes to the stored record are preserved.

Available since: v3.3.1

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `key` | `any` | The key of the record to update. |
| `record` | `any` | The question's copy of the record with the changes applied. |
| `changedFields` | `string[]` | The names of the fields that changed. |

**Related APIs:** [`read`](#read), [`insert`](#insert), [`remove`](#remove), [`count`](#count), [`capabilities`](#capabilities)
