import { HashTable } from "../helpers";
import { HashKeyIndex, VariableGetterContext } from "../conditions/conditionProcessValue";
import { Serializer } from "../jsonobject";
import type { Base } from "../base";
import type { SurveyModel } from "../survey";

// Where a DataScope keeps its values: its holder gives one.
export interface IDataStore {
  getKeys(): Array<string>;
  get(key: string): any;
  set(key: string, value: any): void;
  delete(key: string): void;
}

// A hash keyed by names an author chooses (question names, value names, variable names). It has no prototype: a name
// like "constructor" or "valueOf" must not read an Object.prototype member back (Bug#11858)
export function createHash(): HashTable<any> {
  return Object.create(null);
}

// The survey's own hash. The survey's valueHash*DataCallback fields, which a user may assign at any time, can keep the
// values elsewhere; the keys and the expressions are read from the hash all the same.
export class HashDataStore implements IDataStore {
  // Expressions read the hash by name ignoring letter case. Reset whenever the hash gains or loses a key or is replaced.
  private keyIndex: HashKeyIndex = new HashKeyIndex();
  public hash: HashTable<any> = createHash();
  constructor(private survey: SurveyModel) { }
  public reset(): void {
    this.hash = createHash();
    this.keyIndex.reset();
  }
  public getKeys(): Array<string> { return Object.keys(this.hash); }
  public get(key: string): any {
    if (!!this.survey.valueHashGetDataCallback) return this.survey.valueHashGetDataCallback(this.hash, key);
    return this.hash[key];
  }
  public set(key: string, value: any): void {
    const hadKey = this.hasKey(key);
    if (!!this.survey.valueHashSetDataCallback) {
      this.survey.valueHashSetDataCallback(this.hash, key, value);
    } else {
      this.hash[key] = value;
    }
    this.updateKeyIndex(key, hadKey);
  }
  public delete(key: string): void {
    if (!this.survey.valueHashDeleteDataCallback) return this.deleteFromHash(key);
    const hadKey = this.hasKey(key);
    this.survey.valueHashDeleteDataCallback(this.hash, key);
    this.updateKeyIndex(key, hadKey);
  }
  // Without the callback: a variable takes the name over from the hash
  public deleteFromHash(key: string): void {
    const hadKey = this.hasKey(key);
    delete this.hash[key];
    this.updateKeyIndex(key, hadKey);
  }
  // hash: a reader keeps the hash it was created with, also after reset() has replaced it
  public getByName(hash: HashTable<any>, name: string): any { return this.keyIndex.getValue(hash, name); }
  public createContext(hash: HashTable<any>): VariableGetterContext {
    return new VariableGetterContext(hash, (name: string): any => this.getByName(hash, name));
  }
  // The key index follows the key set of the hash, decided from the hash and not from who wrote it: a callback may
  // write the hash or keep the data in a store of its own. A new value under an existing key keeps the index.
  private hasKey(key: string): boolean { return Object.prototype.hasOwnProperty.call(this.hash, key); }
  private updateKeyIndex(key: string, hadKey: boolean): void {
    if (hadKey !== this.hasKey(key)) {
      this.keyIndex.reset();
    }
  }
}

// A record of a row or a panel, a composite's value, or a copy of one: an object with its values by key
export class RecordDataStore implements IDataStore {
  constructor(private record: any) { }
  public getKeys(): Array<string> { return Object.keys(this.record); }
  public get(key: string): any { return this.record[key]; }
  public set(key: string, value: any): void { this.record[key] = value; }
  public delete(key: string): void { delete this.record[key]; }
}

// The properties of an object, edited as answers (SurveyModel.editingObj)
export class ObjectDataStore implements IDataStore {
  constructor(private obj: Base) { }
  public getKeys(): Array<string> { return Serializer.getPropertiesByObj(this.obj).map(prop => prop.name); }
  public get(key: string): any { return Serializer.getObjPropertyValue(this.obj, key); }
  public set(key: string, value: any): void { Serializer.setObjPropertyValue(this.obj, key, value); }
  public delete(key: string): void { (<any>this.obj)[key] = null; }
}
