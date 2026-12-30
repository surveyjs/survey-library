import { createTimeItems, filterTimeItemsAfter } from "../src/time-helper";

import { describe, test, expect } from "vitest";

describe("time helper", () => {
  test("Slots after a bound drop the bound itself and every earlier time", () => {
    const items = createTimeItems("09:00", "11:00", 60, false, value => value);
    expect(filterTimeItemsAfter(items, undefined).map(item => item.value)).toEqual(["09:00", "10:00", "11:00"]);
    expect(filterTimeItemsAfter(items, "10:00").map(item => item.value)).toEqual(["11:00"]);
    expect(filterTimeItemsAfter(items, "11:00")).toEqual([]);
  });
});
