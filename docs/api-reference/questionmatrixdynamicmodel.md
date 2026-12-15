---
title: QuestionMatrixDynamicModel
product: Form Library
api-type: class
description: A class that describes the Dynamic Matrix question type.
source: https://surveyjs.io/form-library/documentation/api-reference/questionmatrixdynamicmodel
---

# `QuestionMatrixDynamicModel`

A class that describes the Dynamic Matrix question type.

Dynamic Matrix allows respondents to add and delete matrix rows. You can use the [Dropdown](https://surveyjs.io/form-library/documentation/questiondropdownmodel), [Checkboxes](https://surveyjs.io/form-library/documentation/questioncheckboxmodel), [Radio Button Group](https://surveyjs.io/form-library/documentation/questionradiogroupmodel), [Single-Line Input](https://surveyjs.io/form-library/documentation/questiontextmodel), [Long Text](https://surveyjs.io/form-library/documentation/questioncommentmodel), and other question types as cell editors.

[View Demo](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/ (linkStyle))

## Inheritance

[`Base`](https://surveyjs.io/form-library/documentation/api-reference/base.md) &rarr; [`SurveyElementCore`](https://surveyjs.io/form-library/documentation/api-reference/surveyelementcore.md) &rarr; [`SurveyElement`](https://surveyjs.io/form-library/documentation/api-reference/surveyelement.md) &rarr; [`Question`](https://surveyjs.io/form-library/documentation/api-reference/question.md) &rarr; [`QuestionRecordsModel`](https://surveyjs.io/form-library/documentation/api-reference/questionrecordsmodel.md) &rarr; [`QuestionMatrixDropdownModelBase`](https://surveyjs.io/form-library/documentation/api-reference/questionmatrixdropdownmodelbase.md) &rarr; `QuestionMatrixDynamicModel`

## Properties

### `addRowButtonLocation`

**Type**: `string`

Specifies the location of the Add Row button.

Possible values:

- `"top"` - Displays the Add Row button at the top of the matrix.
- `"bottom"` - Displays the Add Row button at the bottom of the matrix.
- `"topBottom"` - Displays the Add Row button at the top and bottom of the matrix.

Default value: `"top"` if [`transposeData`](#transposeData) is `true`; `"bottom"` if `transposeData` is `false` or the matrix is in compact mode.

Available since: v2.0.0

**Related APIs:** [`addRowText`](#addRowText)

### `addRowText`

**Type**: `string`

A caption for the Add Row button.

[View Demo](https://surveyjs.io/form-library/examples/dynamic-matrix-add-new-rows/ (linkStyle))

**Related APIs:** [`addRowButtonLocation`](#addRowButtonLocation)

### `allowAddRows`

**Type**: `boolean`

Specifies whether users are allowed to add new rows.

Default value: `true`

**Related APIs:** [`canAddRow`](#canAddRow), [`allowRemoveRows`](#allowRemoveRows)

### `allowRemoveRows`

**Type**: `boolean`

Specifies whether users are allowed to delete rows.

Default value: `true`

**Related APIs:** [`canRemoveRows`](#canRemoveRows), [`allowAddRows`](#allowAddRows)

### `allowRowReorder`

**Type**: `boolean`

Specifies whether users can drag and drop matrix rows to reorder them. Applies only if [`transposeData`](#transposeData) is `false`.

Default value: `false`

Available since: v2.0.0

### `canAddRow`

**Type**: `boolean`

Indicates whether it is possible to add a new row.

This property returns `true` when all of the following conditions apply:

- Users are allowed to add new rows (`allowAddRows` is `true`).
- The question, its parent panel, or survey is not in read-only state.
- `rowCount` is less than `maxRowCount`.

**Related APIs:** [`allowAddRows`](#allowAddRows), [`isReadOnly`](#isReadOnly), [`rowCount`](#rowCount), [`maxRowCount`](#maxRowCount), [`canRemoveRows`](#canRemoveRows)

### `canRemoveRows`

**Type**: `boolean`

Indicates whether it is possible to delete rows.

This property returns `true` when all of the following conditions apply:

- Users are allowed to delete rows (`allowRemoveRows` is `true`).
- The question, its parent panel, or survey is not in read-only state.
- `rowCount` exceeds `minRowCount`.

**Related APIs:** [`allowRemoveRows`](#allowRemoveRows), [`isReadOnly`](#isReadOnly), [`rowCount`](#rowCount), [`minRowCount`](#minRowCount), [`canAddRow`](#canAddRow)

### `confirmDelete`

**Type**: `boolean`

Specifies whether to display a confirmation dialog when a respondent wants to delete a row.

Default value: `false`

[View Demo](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/ (linkStyle))

**Related APIs:** [`confirmDeleteText`](#confirmDeleteText)

### `confirmDeleteText`

**Type**: `string`

A message displayed in a confirmation dialog that appears when a respondent wants to delete a row.

[View Demo](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/ (linkStyle))

**Related APIs:** [`confirmDelete`](#confirmDelete)

### `copyDefaultValueFromLastEntry`

**Type**: `boolean`

Specifies whether default values for a new row/column should be copied from the last row/column.

If you also specify `defaultValue`, it will be merged with the copied values.

Available since: v2.0.0

**Related APIs:** [`defaultValue`](#defaultValue)

### `dataSource`

**Type**: `IDataSource`

Specifies the data source that supplies rows for this Dynamic Matrix.

Each record represents one row. The matrix sends cell edits, row additions, and row deletions to the source when it supports those operations. The records stay in your database and are not included in [`survey.data`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#data).

Assign `dataSource` in JavaScript code using dot notation. The following code connects a Dynamic Matrix named `orders` to an API that returns `{ items, total }`. The API accepts a zero-based `offset` and an optional `limit`. When `limit` is omitted, it returns all remaining orders.

```js
const orders = survey.getQuestionByName("orders");

orders.pageSize = 25;
orders.dataSource = {
  capabilities: { paging: true },

  async read({ skip, take }) {
    const params = new URLSearchParams({ offset: String(skip) });
    if (take > 0) {
      params.set("limit", String(take));
    }

    const response = await fetch(`/api/orders?${params}`);
    if (!response.ok) {
      throw new Error(`Could not load orders (${response.status}).`);
    }

    const { items, total } = await response.json();
    return { records: items, total };
  }
};
```

[`IDataSource` API Reference](https://surveyjs.io/form-library/documentation/api-reference/idatasource (linkStyle))

Available since: v3.3.1

### `defaultRowValue`

**Type**: `any`

If it is not empty, then this value is set to every new row, including rows created initially, unless the defaultValue is not empty

**Related APIs:** [`defaultValue`](#defaultValue), [`copyDefaultValueFromLastEntry`](#copyDefaultValueFromLastEntry)

### `detailPanelShowOnAdding`

**Type**: `boolean`

Specifies whether to expand the detail section immediately when a respondent adds a new row.

[View Demo](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/ (linkStyle))

**Related APIs:** [`detailPanelMode`](#detailPanelMode)

### `hideColumnsIfEmpty`

**Type**: `boolean`

Specifies whether to hide columns when the matrix does not contain any rows. If you enable this property, the matrix displays the `noRowsText` message and the Add Row button.

Default value: `false`

**Related APIs:** [`noRowsText`](#noRowsText)

### `keyName`

**Type**: `string`

Specifies a key column. Set this property to a column name, and the question will display `keyDuplicationError` if a user tries to enter a duplicate value in this column.

**Related APIs:** [`keyDuplicationError`](#keyDuplicationError)

### `maxRowCount`

**Type**: `number`

A maximum number of rows in the matrix. Users cannot add new rows if `rowCount` equals `maxRowCount`.

Default value: 1000 (inherited from [`settings.matrix.maxRowCount`](/form-library/documentation/api-reference/settings#matrix))

[Demo: Dynamic Matrix](https://surveyjs.io/form-library/examples/dynamic-matrix-add-new-rows/ (linkStyle))

**Related APIs:** [`rowCount`](#rowCount), [`minRowCount`](#minRowCount), [`allowAddRows`](#allowAddRows)

### `minRowCount`

**Type**: `number`

A minimum number of rows in the matrix. Users cannot delete rows if `rowCount` equals `minRowCount`.

Default value: 0

[View Demo](https://surveyjs.io/form-library/examples/dynamic-matrix-add-new-rows/ (linkStyle))

**Related APIs:** [`rowCount`](#rowCount), [`maxRowCount`](#maxRowCount), [`allowRemoveRows`](#allowRemoveRows)

### `noRowsText`

**Type**: `string`

A message displayed when the matrix does not contain any rows. Applies only if `hideColumnsIfEmpty` is enabled.

Available since: v2.0.0

**Related APIs:** [`hideColumnsIfEmpty`](#hideColumnsIfEmpty)

### `removeRowText`

**Type**: `string`

Use this property to change the default value of remove row button text.

[View Demo](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/ (linkStyle))

### `rowCount`

**Type**: `number`

The number of rows in the matrix.

Default value: 2

[View Demo](https://surveyjs.io/form-library/examples/dynamic-matrix-add-new-rows/ (linkStyle))

**Related APIs:** [`minRowCount`](#minRowCount), [`maxRowCount`](#maxRowCount), [`rowCountExpression`](#rowCountExpression)

### `rowCountExpression`

**Type**: `string`

An expression that dynamically calculates the row count. Overrides the static [`rowCount`](#rowCount) property.

The calculation result is clamped to the [`minRowCount`](#minRowCount) and [`maxRowCount`](#maxRowCount) limits: a value below the minimum is set to `minRowCount`, and a value above the maximum is capped at `maxRowCount`. If rows are not split into pages, the global [`settings.matrix.maxRowCount`](/form-library/documentation/api-reference/settings#matrix) setting also limits the maximum.

While this property is set, users cannot add or remove rows manually. The expression is reevaluated when its referenced values or row limits change.

[Expressions](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions (linkStyle))

Available since: v3.0.4

## Methods

### `addRow()`

Creates and adds a new row to the matrix.

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `setFocus` | `boolean` | *(Optional)* Pass `true` to focus the cell in the first column. |

### `removeRow()`

Removes a matrix row with a specified index.

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `index` | `number` | A zero-based row index. |
| `confirmDelete` | `boolean` | *(Optional)* A Boolean value that specifies whether to display a confirmation dialog. If you do not specify this parameter, the [`confirmDelete`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#confirmDelete) property value is used. |
| `onRowRemoved` | `() => void` |  |
