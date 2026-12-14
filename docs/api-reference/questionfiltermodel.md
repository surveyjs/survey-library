---
title: QuestionFilterModel
product: Form Library
api-type: class
description: The Filter control lets respondents narrow down the rows or panels displayed by another question.
source: https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel
---

# `QuestionFilterModel`

The Filter control lets respondents narrow down the rows or panels displayed by another question.

Assign the name of the question you want to filter to the [`targetQuestion`](#targetQuestion) property. The Filter control is compatible with the following question types:

- [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list)
- [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model)
- [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model)

Available since: v3.3.0

## Inheritance

[`Base`](https://surveyjs.io/form-library/documentation/api-reference/base.md) &rarr; [`SurveyElementCore`](https://surveyjs.io/form-library/documentation/api-reference/surveyelementcore.md) &rarr; [`SurveyElement`](https://surveyjs.io/form-library/documentation/api-reference/surveyelement.md) &rarr; [`Question`](https://surveyjs.io/form-library/documentation/api-reference/question.md) &rarr; [`QuestionNonValue`](https://surveyjs.io/form-library/documentation/api-reference/questionnonvalue.md) &rarr; `QuestionFilterModel`

## Properties

### `allowAddPresets`

**Type**: `boolean`

Specifies whether users can create [filter presets](#presets) or save the current filter as a preset. Applies when [`showPresets`](#showPresets) is `true`.

Default value: `false`

Available since: v3.3.0

### `allowDeletePresets`

**Type**: `boolean`

Specifies whether users can delete survey-defined [filter presets](#presets). Applies when [`showPresets`](#showPresets) is `true`. User-created presets can be deleted regardless of this setting.

Default value: `false`

To override this setting for an individual preset, set its [`allowDelete`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#allowDelete) property.

Available since: v3.3.0

### `allowEditPresets`

**Type**: `boolean`

Specifies whether users can edit survey-defined [filter presets](#presets). Applies when [`showPresets`](#showPresets) is `true`. User-created presets can be edited regardless of this setting.

Default value: `false`

To override this setting for an individual preset, set its [`allowEdit`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#allowEdit) property.

Available since: v3.3.0

### `combinedExpression`

**Type**: `string`

The expression the Filter control applies to its [`targetQuestion`](#targetQuestion).

When both [`filterExpression`](#filterExpression) and [`searchExpression`](#searchExpression) are present, the control wraps each in parentheses and joins them with `and`. Returns an empty string (`""`) when both are empty.

The target question can have its own [`filterExpression`](https://surveyjs.io/form-library/documentation/api-reference/questionrecordsmodel#filterExpression) pre-filter. In this case, the pre-filter is joined with this control's `combinedExpression` using `and`. Use [`getDataView().filter`](https://surveyjs.io/form-library/documentation/api-reference/questionrecordsmodel#getDataView) on the target question to access the full expression.

For a standalone Filter control, use `combinedExpression` to filter records in your application.

Available since: v3.3.0

### `defaultPreset`

**Type**: `string`

The [name](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#name) of the filter preset from [`presets`](#presets) that the Filter control applies at startup.

Default value: `""` (no default preset)

Available since: v3.3.0

**Related APIs:** [`selectedPreset`](#selectedPreset), [`applyPreset`](#applyPreset)

### `fields`

**Type**: `FilterField[]`

An array of [filter field configuration objects](https://surveyjs.io/form-library/documentation/api-reference/filterfield) in display order. Use an object such as `{ name: "price" }` to include a field by name.

When [`targetQuestion`](#targetQuestion) is set, its visible fields are used by default. Specify `fields` to replace that list with your selection of target fields and any additional fields from the underlying records. Each entry can customize a target field, for example by changing its `title`.

For a standalone Filter control, use this array to define the available fields from scratch.

Available since: v3.3.0

### `filterExpression`

**Type**: `string`

The expression supplied by the [selected preset](#selectedPreset), by conditions set in the Filter control, or by the [`applyFilter()`](#applyFilter) method.

The Filter control includes this expression in [`combinedExpression`](#combinedExpression). Returns an empty string (`""`) when no filter expression is active.

Available since: v3.3.0

### `presets`

**Type**: `FilterPreset[]`

An array of [filter preset objects](https://surveyjs.io/form-library/documentation/api-reference/filterpreset). Users can select a preset to apply its saved filter.

Available since: v3.3.0

**Related APIs:** [`defaultPreset`](#defaultPreset), [`showPresets`](#showPresets)

### `searchExpression`

**Type**: `string`

The expression generated from the current [search text](#searchString) and the [`searchFields`](#searchFields) configuration.

Returns an empty string (`""`) when the search text is blank or there are no fields to search.

Available since: v3.3.0

**Related APIs:** [`combinedExpression`](#combinedExpression)

### `searchFields`

**Type**: `string[]`

An array that specifies which [filter fields](#fields) to search.

Specify each field by name, value name, or dotted path, as in `["name", "address.city"]`.

Default value: `undefined` (searches all available filter fields)

Available since: v3.3.0

### `searchPlaceholder`

**Type**: `string`

The localizable placeholder text displayed when the [search bar](#showSearchBar) is empty.

By default, the placeholder lists the titles of the [fields to search](#searchFields) (for example, `"Search by Name or City"`). If there are no fields to search, the English placeholder is `"Type to search..."`.

Available since: v3.3.0

### `searchString`

**Type**: `string`

The current search text used to generate [`searchExpression`](#searchExpression). Assign a string to search programmatically or `""` to clear the search.

Default value: `""`

Available since: v3.3.0

### `selectedPreset`

**Type**: `string`

The [name](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#name) of the currently selected preset.

Returns an empty string (`""`) when no preset is selected.

Available since: v3.3.0

**Related APIs:** [`defaultPreset`](#defaultPreset), [`applyPreset`](#applyPreset)

### `showAllFiltersButton`

**Type**: `boolean`

Specifies whether the Filter control displays the **All Filters** button. The button opens a dialog where users can set filter conditions for any available field.

Default value: `true`

To hide a field from the dialog and [quick filters](#showQuickFilters), specify a [`fields`](#fields) array that omits it.

Available since: v3.3.0

### `showPresets`

**Type**: `boolean`

Specifies whether users can see and apply [filter presets](#presets) in the Filter control.

Default value: `true`

When this property is disabled, the [`defaultPreset`](#defaultPreset) still applies at startup.

Available since: v3.3.0

### `showQuickFilters`

**Type**: `boolean`

Specifies whether the Filter control displays quick filter chips. Each chip lets users filter by a single field.

Default value: `true`

Quick filters include all available fields by default. To hide a field's chip, set its [`showInQuickFilters`](https://surveyjs.io/form-library/documentation/api-reference/filterfield#showInQuickFilters) property to `false`.

Fields hidden from quick filters remain available in the dialog opened by the [All Filters button](#showAllFiltersButton).

Available since: v3.3.0

### `showSearchBar`

**Type**: `boolean`

Specifies whether the Filter control displays a search bar for finding records.

Default value: `true`

Specify the [`searchFields`](#searchFields) array to choose the fields to search.

Available since: v3.3.0

**Related APIs:** [`searchPlaceholder`](#searchPlaceholder)

### `targetQuestion`

**Type**: `string`

The name of the question whose rows or panels the Filter control narrows down.

The control is compatible with the following question types:

- [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list)
- [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model)
- [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model)

By default, the Filter control builds its field list from the target question's visible fields. Specify the [`fields`](#fields) array to customize that list.

For a standalone Filter control, leave this property empty, define the `fields` array, and apply the control's [`combinedExpression`](#combinedExpression) in your application.

Available since: v3.3.0

## Methods

### `addPreset()`

**Return value:** `FilterPreset` &ndash; The new [`FilterPreset`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset) or `undefined` if the preset could not be added.

Adds a user-created preset to [`presets`](#presets) at runtime. Use [`applyPreset()`](#applyPreset) to select and apply it.

Available since: v3.3.0

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `data` | `IFilterPreset` | The [preset configuration](https://surveyjs.io/form-library/documentation/api-reference/ifilterpreset). Specify a unique `name` and a non-empty, valid `expression`. Set `title` to the label users should see. |

**Related APIs:** [`getPreset`](#getPreset), [`updatePreset`](#updatePreset), [`deletePreset`](#deletePreset)

### `applyFilter()`

Applies a filter expression at runtime.

Applying a valid expression clears the current [preset selection](#selectedPreset) and updates [`filterExpression`](#filterExpression). Expressions with invalid syntax are ignored.

Available since: v3.3.0

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `expression` | `string` | The [filter expression](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) to apply. Pass `""` to clear the filter expression. |

**Related APIs:** [`clearFilter`](#clearFilter)

### `applyPreset()`

Selects a preset at runtime and applies its expression as [`filterExpression`](#filterExpression).

Available since: v3.3.0

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `name` | `string` | The name of a preset in [`presets`](#presets). |

### `clearFilter()`

Clears [`filterExpression`](#filterExpression) and the current [preset selection](#selectedPreset) at runtime.

To clear the search as well, set [`searchString`](#searchString) to `""`.

Available since: v3.3.0

**Related APIs:** [`applyFilter`](#applyFilter)

### `deletePreset()`

Removes a preset from [`presets`](#presets) at runtime. Deleting the selected preset clears the [preset selection](#selectedPreset) and [`filterExpression`](#filterExpression).

Available since: v3.3.0

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `name` | `string` | The name of the preset to delete. |

**Related APIs:** [`getPreset`](#getPreset), [`addPreset`](#addPreset), [`updatePreset`](#updatePreset)

### `getPreset()`

**Return value:** `FilterPreset` &ndash; The matching [`FilterPreset`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset) or `undefined` if the name is empty or unknown.

Returns a filter preset from the [`presets`](#presets) array.

Available since: v3.3.0

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `name` | `string` | The preset's [name](https://surveyjs.io/form-library/documentation/api-reference/filterpreset#name). |

**Related APIs:** [`addPreset`](#addPreset), [`updatePreset`](#updatePreset), [`deletePreset`](#deletePreset)

### `updatePreset()`

**Return value:** `FilterPreset` &ndash; The updated [`FilterPreset`](https://surveyjs.io/form-library/documentation/api-reference/filterpreset) or `undefined` if the preset could not be updated.

Updates an existing preset at runtime.

If the preset is selected, the Filter control applies its updated expression immediately.

Available since: v3.3.0

**Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `data` | `IFilterPreset` | The updated [preset configuration](https://surveyjs.io/form-library/documentation/api-reference/ifilterpreset). Supply the existing preset's `name` and the properties you want to change. |

**Related APIs:** [`getPreset`](#getPreset), [`addPreset`](#addPreset), [`deletePreset`](#deletePreset)
