import { Helpers } from "../helpers";
import { isProtoKey } from "../utils/utils";
import { isDataValueEqual, isEmptyDataValueRemoved } from "./data-compare";
import type { IDataStore } from "./data-store";
import type { ISurvey } from "../interfaces/survey-interfaces";

// The rules by which a container reads, compares, copies and writes its values by key, over the store it gives.
export class DataScope {
  constructor(private survey: ISurvey, public store: IDataStore) { }
  public getKeys(): Array<string> { return this.store.getKeys(); }
  public get(key: string): any { return this.store.get(key); }
  public getCopy(key: string): any { return Helpers.getUnbindValue(this.store.get(key)); }
  // "__proto__" is never stored (Bug#11858): the data getter copies values into a plain object,
  // where this key would replace the prototype of the returned data instead of adding a key
  public set(key: string, value: any): void {
    if (isProtoKey(key)) return;
    this.store.set(key, value);
  }
  public delete(key: string): void { this.store.delete(key); }
  // Compared only: the stored value is read without a copy. A kept empty value equals undefined and null, yet an
  // empty value that removes the key changes it.
  public isValueChanged(key: string, value: any): boolean {
    const storedValue = !!key ? this.store.get(key) : undefined;
    return !isDataValueEqual(value, storedValue) || storedValue !== undefined &&
      !!this.survey?.runtimeSettings.keepEmptyValues && isEmptyDataValueRemoved(value, this.survey);
  }
  // Returns the value as stored: the copy, or the empty value that removed the key
  public write(key: string, value: any): any {
    if (isEmptyDataValueRemoved(value, this.survey)) {
      this.delete(key);
      return value;
    }
    const res = Helpers.getUnbindValue(value);
    this.set(key, res);
    return res;
  }
  // Values given from outside are stored as they are: no copy, and an empty one keeps its key
  public load(data: any): void {
    // An empty string has keys too: String.prototype.format is enumerable (helpers.ts)
    if (!data) return;
    for (const key in data) {
      this.set(key.trim(), data[key]);
    }
  }
  // Also inside the values. Returns the keys whose value changed.
  public removeEmptyKeys(): Set<string> {
    const res = new Set<string>();
    this.getKeys().forEach((key: string): void => {
      const value = this.get(key);
      const newValue = Helpers.removeEmptyKeys(value);
      if (Helpers.isValueEmpty(newValue)) {
        this.delete(key);
      } else if (newValue !== value) {
        this.set(key, newValue);
      } else return;
      res.add(key);
    });
    return res;
  }
}
