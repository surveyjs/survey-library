---
title: Implement a Data Source | SurveyJS Form Library
description: Connect a Dynamic Matrix or Dynamic Panel to your API to load records, filter and sort them, paginate results, and save changes.
---

# Implement a Data Source

A data source connects a form to records from your application, such as orders. You can load and browse the records in the form and save changes through your API.

## Supported Question Types

- [Dynamic Matrix](/form-library/documentation/api-reference/dynamic-matrix-table-question-model)
- [Dynamic Panel](/form-library/documentation/api-reference/dynamic-panel-model)

These question types support the [`dataSource`](/form-library/documentation/api-reference/dynamic-matrix-table-question-model#dataSource) property. Assign an [`IDataSource`](/form-library/documentation/api-reference/idatasource) object to this property in JavaScript using dot notation. Form Library calls the object's methods to load records and save changes. Data source records are managed separately from the responses in [`survey.data`](/form-library/documentation/api-reference/survey-data-model#data).

## Load All Data into the Client

If the dataset is small enough to load at once, implement the [`read`](/form-library/documentation/api-reference/idatasource#read) method to fetch all records in one request.

In the example below, `GET /api/orders` returns a JSON array of orders with fields such as `id`, `customer`, and `quantity`. A data source with only `read` makes the question read-only.

```js
async function requestJson(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: data && { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.status === 204 ? undefined : response.json();
}

const dataSource = {
  // [
  //   { "id": 1, "customer": "Jakub Kowalski", "quantity": 11 },
  //   { "id": 2, "customer": "Grace Kim", "quantity": 9 }
  // ]
  read: () => requestJson("/api/orders")
};
```

Match the record field names to the matrix columns or the questions in a panel template. Set [`pageSize`](/form-library/documentation/api-reference/questionrecordsmodel#pageSize) for pagination and [`allowSort`](/form-library/documentation/api-reference/questionrecordsmodel#allowSort) for sorting. A [Filter](/form-library/documentation/api-reference/questionfiltermodel) control targeting `orders` lets users search and filter the loaded records. All these data shaping operations are performed on the client.

```js
import { Model } from "survey-core";

const surveyJson = {
  elements: [
    {
      type: "filter",
      name: "orderFilter",
      targetQuestion: "orders",
      searchFields: ["customer"]
    },
    {
      type: "matrixdynamic",
      name: "orders",
      readOnlyMode: "view",
      pageSize: 10,
      allowSort: true,
      columns: [
        { name: "id", title: "Order #", cellType: "text", readOnly: true },
        { name: "customer", title: "Customer", cellType: "text" },
        { name: "quantity", title: "Quantity", cellType: "text", inputType: "number" }
      ]
    }
  ]
};

async function requestJson(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: data && { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.status === 204 ? undefined : response.json();
}

const dataSource = {
  read: () => requestJson("/api/orders")
};

const survey = new Model(surveyJson);
const orders = survey.getQuestionByName("orders");
orders.dataSource = dataSource;
```

[Demo: Load All Records into the Client](https://surveyjs-php.demos.surveyjs.io/examples/records-load (linkStyle))

## Filter, Sort, and Paginate on the Server

When the dataset is too large to load at once, use the data source's [`capabilities`](/form-library/documentation/api-reference/idatasource#capabilities) object to specify which operations the server handles. Enable `paging`, `sorting`, and `filtering` to delegate all three operations. Form Library calls the `read` method with `skip` (the number of matching records to skip), `take` (the maximum number to return), `filter` (the current filter expression), and `sort` (the sort fields and directions).

The following code uses `toFilterTree` to convert the filter expression into a JSON tree before sending the read request to `/api/orders/query`:

```js
import { Model, toFilterTree } from "survey-core";

const surveyJson = {
  // Omitted for brevity
};

async function requestJson(url, method = "GET", data) {
  // Omitted for brevity
}

const survey = new Model(surveyJson);
const orders = survey.getQuestionByName("orders");
orders.dataSource = {
  capabilities: {
    paging: true,
    sorting: true,
    filtering: true
  },
  read({ skip, take, filter, sort }) {
    return requestJson("/api/orders/query", "POST", {
      skip,
      take,
      filter: toFilterTree(filter),
      sort
    });
  }
};
```

On the server, check that the filter uses only supported fields, such as `quantity` or `customer`. Use the validated filter and the requested sort order to [build the database query](#build-a-query-from-a-read-request) before selecting the requested page. Return `{ records, total }`, where `records` contains the requested page and `total` counts all records that match the filter.

If you delegate only some operations, Form Library may request all records with `take: 0` to process them in the browser.

[Filter, Sort, and Paginate on the Server](https://surveyjs-php.demos.surveyjs.io/examples/records-query (linkStyle))

### Build a Query from a Read Request

SurveyJS provides the following helpers for SQL, MongoDB, and OData in `survey-core/query`. Each helper translates the filter, sort order, and range from a read request.

| Helper | Output |
| --- | --- |
| `toSqlQuery` | SQL fragments and parameter values |
| `toMongoQuery` | A MongoDB filter, sort order, skip, and limit |
| `toODataQuery` | OData query options such as `$filter`, `$orderby`, `$skip`, and `$top` |

The examples below use the same read request. The request sorts orders with a quantity greater than 10 by order ID, skips the first ten matches, and returns up to five. The `fields` option specifies which fields can be filtered or sorted.

```js
import { toFilterTree } from "survey-core";
import { toSqlQuery, toMongoQuery, toODataQuery } from "survey-core/query";

const readRequest = {
  skip: 10,
  take: 5,
  filter: toFilterTree("{quantity} > 10"),
  sort: [{ field: "id", direction: "asc" }]
};
const fields = {
  id: { type: "number" },
  quantity: { type: "number" }
};

const sql = toSqlQuery(readRequest, { fields, dialect: "postgres" });
// {
//   where: '("quantity" IS NOT NULL AND "quantity" > $1)',
//   orderBy: '"id" ASC',
//   range: "LIMIT 5 OFFSET 10",
//   params: [10]
// }

const mongo = toMongoQuery(readRequest, { fields });
// { filter: { quantity: { $gt: 10 } }, sort: { id: 1 }, skip: 10, limit: 5 }

const odata = toODataQuery(readRequest, { fields });
// {
//   $filter: "(quantity ne null and quantity gt 10)",
//   $orderby: "id asc",
//   $skip: 10,
//   $top: 5
// }
```

## Add, Edit, and Delete Data

Set the data source's [`keyField`](/form-library/documentation/api-reference/idatasource#keyField) to the field that uniquely identifies each record. In the orders example, `id` identifies the record to update or delete. Implement the write methods for the actions you want to support:

- [`insert(record)`](/form-library/documentation/api-reference/idatasource#insert)\
  Creates a record. Return the stored record with the key assigned by the backend. Form Library uses that key for later changes.

- [`update(key, record, changedFields)`](/form-library/documentation/api-reference/idatasource#update)\
  Updates the stored record. `changedFields` lists the names of the fields the user edited. Look up their new values in `record` and send those field names and values in the update request. The backend updates only the fields it receives.

- [`remove(key)`](/form-library/documentation/api-reference/idatasource#remove)\
  Deletes the record identified by the key.

The following code reuses the `orders` matrix and `requestJson` helper from [Load All Data into the Client](#load-all-data-into-the-client). The create endpoint returns the saved order as JSON. The update and delete endpoints return `204 No Content`.
In an update request, send `null` for a field you want to clear. If an HTTP request fails, `requestJson` throws an error, and the [`onDataSourceError`](/form-library/documentation/api-reference/survey-data-model#onDataSourceError) handler logs it.

```js
orders.dataSource = {
  read: () => requestJson("/api/orders"),
  keyField: "id",
  insert: (record) => requestJson("/api/orders", "POST", record),
  update(key, record, changedFields) {
    const changes = Object.fromEntries(
      changedFields.map(field => [field, record[field] ?? null])
    );
    return requestJson(`/api/orders/${encodeURIComponent(key)}`, "PATCH", changes);
  },
  remove: (key) => requestJson(`/api/orders/${encodeURIComponent(key)}`, "DELETE")
};
survey.onDataSourceError.add((_, { operation, error }) => {
  console.error(`Order data source operation failed (${operation})`, error);
});
```

[Add, Edit, and Delete Records](https://surveyjs-php.demos.surveyjs.io/examples/records-edit (linkStyle))
