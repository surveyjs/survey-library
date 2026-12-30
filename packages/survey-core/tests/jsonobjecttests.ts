import {
  JsonObject,
  Serializer,
  JsonUnknownPropertyError,
  JsonObjectProperty,
  JsonRequiredPropertyError,
} from "../src/jsonobject";
import { property } from "../src/decorators";
import { ItemValue } from "../src/itemvalue";
import { Base, Dependencies, PropertyAccessTracker } from "../src/base";
import { ExpressionRunner } from "../src/expressions/expressionRunner";
import { FunctionFactory, registerFunction } from "../src/functionsfactory";
import { Helpers } from "../src/helpers";
import { ILocalizableOwner, LocalizableString } from "../src/localizablestring";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { Question } from "../src/question";
import { QuestionRatingModel } from "../src/question_rating";
import { QuestionCheckboxModel } from "../src/question_checkbox";
import { QuestionRadiogroupModel } from "../src/question_radiogroup";
import { QuestionMatrixModel } from "../src/question_matrix";
import { settings } from "../src/settings";
import { TextValidator } from "../src/validator";
import { englishStrings } from "../src/localization/english";
import { surveyLocalization } from "../src/surveyStrings";
import { SurveyModel } from "../src/survey";
import { CalculatedValue } from "../src/calculatedValue";
import { QuestionHtmlModel } from "../src/question_html";
import { ImageItemValue } from "../src/question_imagepicker";
import { PageModel } from "../src/page";
import { QuestionTextModel } from "../src/question_text";
import { QuestionCommentModel } from "../src/question_comment";
import { QuestionTagboxModel } from "../src/question_tagbox";
import { QuestionFactory } from "../src/questionfactory";
import { ComponentCollection } from "../src/question_custom";
// Not in the Creator toolbox (ElementFactory), yet a JSON "type" creates them.
import "../src/question_buttongroup";
import "../src/flowpanel";
import "../src/question_imagemap";

import { describe, test, expect, vi } from "vitest";
class Car extends Base implements ILocalizableOwner {
  public locale: string;
  constructor() {
    super();
  }
  public name: string;
  public getType(): string {
    return "car";
  }
  getLocale(): string {
    return this.locale;
  }
  getMarkdownHtml(text: string): string {
    return text;
  }
  getRenderer(name: string): string {
    return undefined;
  }
  getRendererContext(locStr: LocalizableString): any {
    return undefined;
  }
  getProcessedText(text: string): string {
    return text;
  }
}
class FastCar extends Car {
  constructor() {
    super();
  }
  public getType(): string {
    return "fast";
  }
}
class BigCar extends Car {
  constructor() {
    super();
  }
  public getType(): string {
    return "big";
  }
}
class SportCar extends FastCar {
  constructor() {
    super();
  }
  public maxSpeed: number;
  public getType(): string {
    return "sport";
  }
}
class Truck extends BigCar {
  constructor() {
    super();
  }
  public maxWeight: number;
  public getType(): string {
    return "truck";
  }
}

class CarOwner extends Base {
  private carValue: Car;
  constructor() {
    super();
    this.carValue = new FastCar();
  }
  public getType(): string {
    return "carowner";
  }
  getDynamicPropertyName(): string {
    return "carType";
  }
  getDynamicType(): string {
    return this.carType;
  }
  public name: string;
  public get car(): Car {
    return this.carValue;
  }
  public get carType(): string {
    return this.carValue.getType();
  }
  public set carType(val: string) {
    if (val == this.carType) return;
    var newCar = <Car>Serializer.createClass(val);
    if (!newCar) return;
    this.removeProperties();
    this.carValue = newCar;
    this.addProperties();
  }
  private removeProperties() {
    var props = Serializer.getDynamicPropertiesByObj(this, this.carType);
    for (var i = 0; i < props.length; i++) {
      delete this[props[i].name];
    }
  }
  private addProperties() {
    var props = Serializer.getDynamicPropertiesByObj(this);
    for (var i = 0; i < props.length; i++) {
      var propName = props[i].name;
      if (!!this[propName]) continue;
      this.defineNewProperty(propName);
    }
  }
  private defineNewProperty(propName: string) {
    var car = this.car;
    var desc = {
      configurable: true,
      get: function () {
        return car[propName];
      },
      set: function (v: any) {
        car[propName] = v;
      },
    };
    Object.defineProperty(this, propName, desc);
  }
}

class Dealer extends Base {
  constructor() {
    super();
  }
  public name: string;
  public unserializedName: string;
  public definedNonSerializable: string;
  public cars = new Array<Car>();
  public stringArray: Array<string> = [];
  public car: Car;
  public truck: Truck;
  public trucks = new Array<Truck>();
  public changeNameOnSet: string;
  public getType(): string {
    return "dealer";
  }
  public get defaultValue(): string {
    return this.getPropertyValue("defaultValue");
  }
  public set defaultValue(val: string) {
    this.setPropertyValue("defaultValue", val);
  }
}

class ItemValueListOwner {
  public items: Array<ItemValue> = new Array<ItemValue>();
  public getType(): string {
    return "itemvaluelistowner";
  }
}

class LongNameItemBase {
  public baseSt: string;
  public getType(): string {
    return "item_thelongpart";
  }
}
class LongNameItemA extends LongNameItemBase {
  public A: number;
  public getType(): string {
    return "itemA_thelongpart";
  }
}
class LongNameItemB extends LongNameItemBase {
  public B: number;
  public getType(): string {
    return "itemB_thelongpart";
  }
}

class LongNamesOwner {
  public items = new Array<LongNameItemBase>();
  public getType(): string {
    return "LongNamesOwner";
  }
}

class NonCreatingObject {
  constructor(public A: number = 0) { }
  public getType(): string {
    return "shouldnotcreate";
  }
}
class CreatingObject extends NonCreatingObject {
  public B: number;
  constructor(public A: number = 0) {
    super(A);
  }
  public getType(): string {
    return "shouldcreate";
  }
}
class CreatingObjectContainer {
  public obj: NonCreatingObject;
  public items = new Array<NonCreatingObject>();
  public getType(): string {
    return "container";
  }
}

class LoadingFromJsonObjBase extends Base {
  public startLoadingFromJsonCounter: number = 0;
  public endLoadingFromJsonCounter: number = 0;
  public name: string;
  startLoadingFromJson(json: any) {
    super.startLoadingFromJson(json);
    this.startLoadingFromJsonCounter++;
  }
  endLoadingFromJson() {
    super.endLoadingFromJson();
    this.endLoadingFromJsonCounter++;
  }
}

class LoadingFromJsonObjItem extends LoadingFromJsonObjBase {
  public getType(): string {
    return "loadingtestitem";
  }
}

class LoadingFromJsonObj extends LoadingFromJsonObjBase {
  public items = new Array<LoadingFromJsonObjItem>();
  public getType(): string {
    return "loadingtest";
  }
}

class TestDeclaredProps extends Car {
  getType() {
    return "new_declared_props";
  }
  @property({ defaultValue: 5 }) numberProp: number;
  @property({ localizable: true }) str1: string;
  @property({ localizable: true }) strProp: string;
  @property({ localizable: { name: "locStrName" } }) str2: string;
  @property({ localizable: { defaultStr: "completeText" } }) str3: string;
}

class DefaultValueClassObj extends Base {
  @property() prop1: number;
  public getType(): string {
    return "defaultvaluefunctest";
  }
}

Serializer.addClass(
  "dealer",
  [
    "name:string",
    { name: "dummyname", layout: "row" },
    "car",
    "stringArray",
    { name: "defaultValue", default: "default" },
    { name: "cars", baseClassName: "car", visible: false },
    {
      name: "truck",
      className: "truck",
      dependsOn: ["car"],
      visibleIf: function (obj: any) {
        return obj.car != null && obj.car.name == "mycar";
      },
    },
    { name: "trucks", className: "truck", visible: false },
    { name: "definedNonSerializable", isSerializable: false },
    {
      name: "changeNameOnSet",
      onSetValue: function (obj: any, value: any, jsonConv: JsonObject) {
        obj.name = value;
      },
    }
  ],
  function () {
    return new Dealer();
  }
);

Serializer.addClass(
  "carowner",
  [
    { name: "carType", default: "fast" },
    { name: "name", dataList: ["item1", "item2"], isUnique: true },
  ],
  function () {
    return new CarOwner();
  }
);

Serializer.addClass(
  "fast",
  [],
  function () {
    return new FastCar();
  },
  "car"
);
Serializer.addClass("big", [], null, "car");

Serializer.addClass("car", ["name"]);
Serializer.addClass(
  "truck",
  [
    {
      name: "maxWeight:number",
      displayName: "Maximum Weight",
      choices: () => {
        return [500, 1500];
      },
    },
    { name: "readOnlyName", readOnly: true },
  ],
  function () {
    return new Truck();
  },
  "big"
);
Serializer.addClass(
  "sport",
  [{ name: "!maxSpeed", choices: [100, 150, 200, 250] }],
  function () {
    return new SportCar();
  },
  "fast"
);

Serializer.addClass("itemvaluelistowner", ["items:itemvalues"]);

Serializer.addClass("item_thelongpart", ["baseSt"]);
Serializer.addClass(
  "itemA_thelongpart",
  ["A"],
  function () {
    return new LongNameItemA();
  },
  "LongNameItemBase"
);
Serializer.addClass(
  "itemB_thelongpart",
  ["B"],
  function () {
    return new LongNameItemB();
  },
  "LongNameItemBase"
);
Serializer.addClass("LongNamesOwner", [
  {
    name: "items",
    baseClassName: "item_thelongpart",
    classNamePart: "_thelongpart",
  },
]);

Serializer.addClass("shouldnotcreate", ["A"], function () {
  return new NonCreatingObject();
});
Serializer.addClass("container", [
  { name: "obj", className: "shouldnotcreate" },
  { name: "items", className: "shouldnotcreate", isLightSerializable: false },
]);
Serializer.overrideClassCreator("shouldnotcreate", function () {
  return new CreatingObject();
});

Serializer.addClass(
  "loadingtest",
  ["name", { name: "items", className: "loadingtestitem" }],
  function () {
    return new LoadingFromJsonObj();
  }
);
Serializer.addClass("loadingtestitem", ["name"], function () {
  return new LoadingFromJsonObjItem();
});

Serializer.addClass("customtruck", ["description"], null, "truck");
Serializer.addProperty("customtruck", {
  name: "isCustom:boolean",
  default: true,
});

Serializer.addClass(
  "customdealer",
  [{ name: "defaultValue", visible: false }],
  undefined,
  "dealer"
);

Serializer.addClass(
  "camelDealer",
  [{ name: "defaultValue", visible: false }],
  undefined,
  "dealer"
);
let defaultValueForProp1 = 5;
Serializer.addClass("defaultvaluefunctest", [{ name: "prop1",
  defaultFunc: () => { return defaultValueForProp1; } }],
() => { return new DefaultValueClassObj(); }, "base");

class CheckGetPropertyValue {
  public directProp: string;
  public getValueProp: string;
  public getValuePropGetter: string;
  public serProperty: string;
  public getSerProperty: CheckGetPropertyValueGetter = new CheckGetPropertyValueGetter();
  public locProperty: string;
  public locPropertyGetter: CheckGetPropertyValueGetter = new CheckGetPropertyValueGetter();
  public getType(): string {
    return "getpropertyvalue";
  }
}

class CheckGetPropertyValueGetter {
  public text: string;
  public getJson(): any {
    return { text: this.text };
  }
}

Serializer.addClass("getpropertyvalue", [
  "directProp",
  {
    name: "getValueProp",
    onGetValue: function (obj: any) {
      return obj.getValuePropGetter;
    },
  },
  { name: "serProperty", serializationProperty: "getSerProperty" },
  { name: "locProperty", serializationProperty: "locPropertyGetter" },
]);

describe("JsonSerializationTests", () => {
  test("Metadata for non inherited class", () => {
    expect(Serializer.getProperties("dealer").length, "Flat properties list").toBe(10);
    expect(Serializer.getProperties("dealer")[0].name, "Name property").toBe("name");
  });
  test("Metadata add at the beginning parent class properties ", () => {
    expect(Serializer.getProperties("truck").length, "2 + 1 parent properties").toBe(3);
    expect(Serializer.getProperties("truck")[0].name, "parent properties first").toBe("name");
  });
  test("One object - one property serialization", () => {
    var dealer = new Dealer();
    dealer.name = "small";
    dealer.unserializedName = "none";
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize just one property").toBe('{"name":"small"}');
  });
  test("String array serialization", () => {
    var dealer = new Dealer();
    dealer.stringArray = ["one", "two"];
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize array").toBe('{"stringArray":["one","two"]}');
  });
  test("Use onGetValue during serialization", () => {
    var dealer = new Dealer();
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "default value of this property is not serialized").toBe("{}");
    dealer.defaultValue = "nondefault";
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize non default property as any other").toBe('{"defaultValue":"nondefault"}');
  });
  test("Serialize object with it's type", () => {
    var dealer = new Dealer();
    var truck = new Truck();
    truck.maxWeight = 10000;
    dealer.car = truck;
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize object with it's type").toBe('{"car":{"type":"truck","maxWeight":10000}}');
  });
  test("Serialize create readOnly custom property using onGetValue", () => {
    Serializer.addProperty("truck", {
      name: "calc",
      onGetValue: function (obj: any): any {
        return !!obj && !!obj.maxWeight ? obj.maxWeight * 2 : 0;
      },
      onSetValue: function (obj: any) { },
    });
    var truck = new Truck();
    truck.maxWeight = 100;
    expect(truck["calc"], "100 * 2").toBe(200);
    Serializer.removeProperty("truck", "calc");
  });
  test("Check isRequired property", () => {
    expect(Serializer.findProperty("sport", "maxSpeed").isRequired, "maxSpeed is required property").toBe(true);
    expect(Serializer.findProperty("truck", "maxWeight").isRequired, "maxWeight is not required property").toBe(false);
  });
  test("Create isRequired properties", () => {
    Serializer.addProperty("sport", "!property1");
    Serializer.addProperty("sport", { name: "property2", isRequired: true });

    expect(Serializer.findProperty("sport", "property1").isRequired, "! makes property required").toBe(true);
    expect(Serializer.findProperty("sport", "property2").isRequired, "attribute isRequired works").toBe(true);

    Serializer.removeProperty("sport", "property1");
    Serializer.removeProperty("sport", "property2");
  });
  test("Serialize arrays with serializable objects", () => {
    var dealer = new Dealer();
    var truck = new Truck();
    truck.maxWeight = 10000;
    var sport = new SportCar();
    sport.maxSpeed = 320;
    dealer.cars = [sport, truck];
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize objects with their type").toBe('{"cars":[{"type":"sport","maxSpeed":320},{"type":"truck","maxWeight":10000}]}');
  });
  test("Serialize 0 for number ", () => {
    expect(Helpers.isValueEmpty(0), "The value is not default").toBe(false);
    var sport = new SportCar();
    sport.maxSpeed = 0;
    var jsObj = new JsonObject().toJsonObject(sport);
    expect(jsObj, "0 should be serialized as well").toEqual({ maxSpeed: 0 });
  });
  test("Serialize object and get type by it's property", () => {
    var dealer = new Dealer();
    var truck = new Truck();
    dealer.truck = new Truck();
    dealer.truck.maxWeight = 10000;
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize object without it's type").toBe('{"truck":{"maxWeight":10000}}');
  });
  test("Serialize arrays with serializable objects and get type by it's property", () => {
    var dealer = new Dealer();
    dealer.trucks.push(new Truck());
    dealer.trucks.push(new Truck());
    dealer.trucks[0].maxWeight = 10000;
    dealer.trucks[1].maxWeight = 15000;
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "serialize objects without their type").toBe('{"trucks":[{"maxWeight":10000},{"maxWeight":15000}]}');
  });

  test("One object - one property deserialization", () => {
    var dealer = new Dealer();
    new JsonObject().toObject({ name: "small" }, dealer);
    expect(dealer.name, "deserialize just one property").toBe("small");
  });
  test("String array deserialization", () => {
    var dealer = new Dealer();
    new JsonObject().toObject({ stringArray: ["one", "two"] }, dealer);
    expect(dealer.stringArray, "deserialize array").toEqual(["one", "two"]);
  });
  test("Deserialize object with it's type", () => {
    var dealer = new Dealer();
    new JsonObject().toObject(
      { car: { type: "truck", maxWeight: 10000 } },
      dealer
    );
    var truck: any = dealer.car;
    expect(truck.maxWeight, "deserialize object with it's type").toBe(10000);
    expect(truck.getType(), "the live object").toBe("truck");
    expect(truck.type, "type is removed").not.toBe("truck");
  });
  test("Deserialize arrays with serializable objects", () => {
    var dealer = new Dealer();
    new JsonObject().toObject(
      {
        cars: [
          { type: "sport", maxSpeed: 320 },
          { type: "truck", maxWeight: 10000 },
        ],
      },
      dealer
    );
    expect(dealer.cars.length, "two objects in array should be deserialized").toBe(2);
    var sport: any = dealer.cars[0];
    var truck: any = dealer.cars[1];
    expect(sport.maxSpeed, "deserialize the first object").toBe(320);
    expect(sport.getType(), "deserialize the first object").toBe("sport");
    expect(truck.maxWeight, "deserialize the second object").toBe(10000);
    expect(truck.getType(), "deserialize the second object").toBe("truck");
  });
  test("Deserialize object and get type by it's property className", () => {
    var dealer = new Dealer();
    new JsonObject().toObject({ truck: { maxWeight: 10000 } }, dealer);
    expect(dealer.truck.maxWeight, "deserialize object with it's type").toBe(10000);
    expect(dealer.truck.getType(), "the live object").toBe("truck");
  });
  test("Deserialize arrays with serializable objects and get type by it's property className", () => {
    var dealer = new Dealer();
    new JsonObject().toObject(
      { trucks: [{ maxWeight: 10000 }, { maxWeight: 15000 }] },
      dealer
    );
    expect(dealer.trucks.length, "two objects in array should be deserialized").toBe(2);
    expect(dealer.trucks[0].maxWeight, "deserialize the first object").toBe(10000);
    expect(dealer.trucks[0].getType(), "deserialize the first object").toBe("truck");
    expect(dealer.trucks[1].maxWeight, "deserialize the second object").toBe(15000);
    expect(dealer.trucks[1].getType(), "deserialize the second object").toBe("truck");
  });
  test("Use on setValue during deserialization", () => {
    var dealer = new Dealer();
    new JsonObject().toObject({ changeNameOnSet: "nameIsChanged" }, dealer);
    expect(dealer.name, "the property name is set").toBe("nameIsChanged");
  });
  test("ItemValueListOwner serialization", () => {
    var list = new ItemValueListOwner();
    list.items.push(new ItemValue(7, "Item 1"));
    list.items.push(new ItemValue(5));
    list.items.push(new ItemValue("item"));

    var jsObj = new JsonObject().toJsonObject(list);
    expect(JSON.stringify(jsObj), "serialize ItemValueListOwner").toBe('{"items":[{"value":7,"text":"Item 1"},5,"item"]}');
  });
  test("ItemValueListOwner deserialization", () => {
    var list = new ItemValueListOwner();
    new JsonObject().toObject(
      { items: [{ value: 7, text: "Item 1" }, 5, "item", "value1|text1"] },
      list
    );
    expect(list.items.length, "there are 4 items").toBe(4);
    expect(list.items[1].value, "set correct value property for the second item").toBe(5);
    expect(list.items[1].calculatedText, "set correct text property for the second item").toBe("5");
    expect(list.items[3].value, "set correct value property for the fourth item").toBe("value1");
    expect(list.items[3].calculatedText, "set correct text property for the fourth item").toBe("text1");
  });
  test("ItemValueListOwner deserialization with empty object, #1667", () => {
    var list = new ItemValueListOwner();
    new JsonObject().toObject({ items: [{}, 1] }, list);
    expect(list.items.length, "there are two items").toBe(2);
    expect(list.items[0].getType(), "the type created correct").toBe("itemvalue");
    expect(list.items[0].value, "The value is null").toBeUndefined();
  });
  test("ItemValueListOwner deserialization, custom property in ItemValue", () => {
    Serializer.addProperty("itemvalue", "price:number");
    var list = new ItemValueListOwner();

    new JsonObject().toObject(
      {
        items: [
          { value: 7, text: "Item 1", price: 55.5 },
          5,
          "item",
          "value1|text1",
        ],
      },
      list
    );
    expect(list.items.length, "there are 4 items").toBe(4);
    expect(list.items[0]["price"], "set custom value correctly").toBe(55.5);
    Serializer.removeProperty("itemvalue", "price");
  });
  test("ItemValueListOwner deserialization, value as object, remove pos", () => {
    var list = new ItemValueListOwner();
    list.items.push(
      new ItemValue({ pos: { start: 1, end: 3 }, id: 1, city: "NY" }, "Item 1")
    );

    var jsObj = new JsonObject().toJsonObject(list);
    expect(jsObj, "serialize ItemValueListOwner").toEqual({ items: [{ value: { id: 1, city: "NY" }, text: "Item 1" }] });
  });
  test("itemvalue.value is required and unique", () => {
    const prop = Serializer.findProperty("itemvalue", "value");
    expect(prop.isRequired, "itemvalue.value is required").toBe(true);
    expect(prop.isUnique, "itemvalue.value is unique").toBe(true);
  });
  test("defaultValue and defaultRowValue deserialization, remove pos", () => {
    var json = {
      name: "q1",
      defaultValue: [
        { pos: { start: 1, end: 5 }, column1: 1, column2: 2 },
        { column1: 3, column2: 4 },
      ],
      defaultRowValue: { pos: { start: 1, end: 5 }, column1: 1, column2: 2 },
    };
    var matrix = new QuestionMatrixDynamicModel("q1");
    new JsonObject().toObject(json, matrix);
    var jsObj = new JsonObject().toJsonObject(matrix);
    expect(jsObj, "serialize ItemValueListOwner").toEqual({
      name: "q1",
      defaultValue: [
        { column1: 1, column2: 2 },
        { column1: 3, column2: 4 },
      ],
      defaultRowValue: { column1: 1, column2: 2 },
    });
  });
  test("Custom object deserialization, remove pos", () => {
    Serializer.addClass("optionstype",
      [
        { name: "itemValue" },
        { name: "colorId" },
        { name: "label:text", isLocalizable: true },
      ], undefined);
    Serializer.addProperty("car", { name: "options:optionstype" });
    Serializer.addProperty("car", { name: "optionsarray:optionstype[]" });
    const json: any = {
      options: {
        pos: { start: 1, end: 5 },
        itemValue: "abcdef",
        label: {
          pos: { start: 10, end: 15 },
          default: "default text",
          en: "en text",
          de: "de text",
        },
        colorId: "black"
      },
      optionsarray: [{
        pos: { start: 20, end: 25 },
        itemValue: "abcdef",
        label: {
          pos: { start: 30, end: 35 },
          default: "default text",
          en: "en text",
          de: "de text",
        },
        colorId: "black"
      }]
    };
    const car: any = new Car();
    car.fromJSON(json);

    expect(car.options.itemValue, "check itemValue").toBe("abcdef");
    expect(car.options.pos.start, "pos1").toBe(1);
    expect(car.options.label.pos.start, "pos2").toBe(10);
    expect(car.optionsarray[0].pos.start, "pos3").toBe(20);
    expect(car.optionsarray[0].label.pos.start, "pos4").toBe(30);

    const car_json = car.toJSON();
    expect(car_json.options["pos"], "no pos1").toBeFalsy();
    expect(car_json.options.label["pos"], "no pos2").toBeFalsy();
    expect(car_json.optionsarray[0]["pos"], "no pos3").toBeFalsy();
    expect(car_json.optionsarray[0].label["pos"], "no pos4").toBeFalsy();

    Serializer.removeProperty("car", "options");
    Serializer.removeProperty("car", "optionsarray");
    Serializer.removeClass("optionstype");
  });
  test("ItemValue and settings.itemValueAlwaysSerializeAsObject = true", () => {
    settings.itemValueAlwaysSerializeAsObject = true;
    const list = new ItemValueListOwner();
    list.items.push(new ItemValue(7, "Item 1"));
    list.items.push(new ItemValue(5));
    list.items.push(new ItemValue("item"));

    const jsObj = new JsonObject().toJsonObject(list);
    expect(jsObj, "serialize ItemValueListOwner").toEqual({ "items": [{ "value": 7, "text": "Item 1" }, { "value": 5 }, { "value": "item" }] });
    settings.itemValueAlwaysSerializeAsObject = false;
  });
  test("ItemValue and settings.itemValueAlwaysSerializeAsObject = true", () => {
    settings.itemValueAlwaysSerializeText = true;
    const list = new ItemValueListOwner();
    list.items.push(new ItemValue(7, "Item 1"));
    list.items.push(new ItemValue(5));
    list.items.push(new ItemValue("item"));
    list.items.push(new ItemValue("A", "A"));
    list.items.push(new ItemValue("a", "A"));

    let jsObj = new JsonObject().toJsonObject(list);
    expect(jsObj, "serialize ItemValueListOwner with text").toEqual({
      "items": [{ "value": 7, "text": "Item 1" },
        { "value": 5, text: "5" },
        { "value": "item", text: "item" },
        { "value": "A", text: "A" },
        { "value": "a", text: "A" }]
    });
    settings.itemValueAlwaysSerializeText = false;
    jsObj = new JsonObject().toJsonObject(list);
    expect(jsObj, "serialize ItemValueListOwner without text").toEqual({ "items": [{ "value": 7, "text": "Item 1" }, 5, "item", "A", { "value": "a", text: "A" }] });
  });
  test("ItemValue and settings.itemValueAlwaysSerializeAsObject = true, do not serialize", () => {
    settings.itemValueAlwaysSerializeText = true;
    const list = new ItemValueListOwner();
    list.items.push(new ItemValue({ val: 1, text: "Item1" }, "Item 1"));
    list.items.push(new ItemValue({ val: 1, text: "Item1" }));
    let jsObj = new JsonObject().toJsonObject(list);
    expect(jsObj, "Do not serialize objects").toEqual({
      "items": [{ value: { val: 1, text: "Item1" }, "text": "Item 1" },
        { val: 1, text: "Item1" }]
    });
    settings.itemValueAlwaysSerializeText = false;
  });

  test("LongNamesOwner serialization", () => {
    var owner = new LongNamesOwner();
    var l1 = new LongNameItemA();
    l1.A = 5;
    var l2 = new LongNameItemB();
    l2.B = 15;
    owner.items.push(l1);
    owner.items.push(l2);
    var jsObj = new JsonObject().toJsonObject(owner);
    expect(JSON.stringify(jsObj), "serialize LongNamesOwner").toBe('{"items":[{"type":"itemA","A":5},{"type":"itemB","B":15}]}');
  });
  test("ItemValueListOwner deserialization", () => {
    var owner = new LongNamesOwner();
    new JsonObject().toObject(
      {
        items: [
          { type: "itemA", A: 5 },
          { type: "itemB_thelongpart", B: 15 },
        ],
      },
      owner
    );
    expect(owner.items.length, "there are 2 items").toBe(2);
    expect(owner.items[0].getType(), "the first object is live").toBe("itemA_thelongpart");
    expect(owner.items[1].getType(), "the second object is live").toBe("itemB_thelongpart");
  });
  test("Do not change Json", () => {
    var json = {
      items: [
        { type: "itemA", A: 5 },
        { type: "itemB_thelongpart", B: 15 },
      ],
    };
    var jsonText = JSON.stringify(json);
    var owner = new LongNamesOwner();
    new JsonObject().toObject(json, owner);
    expect(JSON.stringify(json), "Json object should be the same after deserialization").toBe(jsonText);
  });

  test("Unknown property error on deserialization", () => {
    var owner = new LongNamesOwner();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      {
        unknown1: 4,
        items: [
          { type: "itemA", A: 5 },
          { unknown2: 5, type: "itemB_thelongpart", B: 15 },
        ],
      },
      owner
    );
    expect(jsonObj.errors.length, "it has two errors").toBe(2);
    const error1 = <JsonUnknownPropertyError>jsonObj.errors[0];
    expect(error1.propertyName, "the property Name in the first error").toBe("unknown1");
    expect(error1.element.getType(), "element is set correctly in first error").toBe("LongNamesOwner");
    expect(error1.jsonObj, "jsonObj is here").toBeTruthy();
    expect(error1.className, "the class Name in the first error").toBe("LongNamesOwner");
    const error2 = <JsonUnknownPropertyError>jsonObj.errors[1];
    expect(error2.propertyName, "the property Name in the second error").toBe("unknown2");
    expect(error2.className, "the class Name in the second error").toBe("itemB_thelongpart");
    expect(error2.element.getType(), "the element property in the second error").toBe("itemB_thelongpart");
    expect(error2.jsonObj["B"], "jsonObj is correct").toBe(15);
  });
  test("Unknown property error on deserialization for nested objects (choicesByUrl), Bug#11251", () => {
    const survey = new SurveyModel();
    survey.fromJSON({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choicesByUrl: {
            url: "https://surveyjs.io/api/test",
            unknownNested: 123
          }
        }
      ]
    });
    expect(survey.jsonErrors, "jsonErrors should be set").toBeTruthy();
    expect(survey.jsonErrors.length, "There is one error").toBe(1);
    const error = <JsonUnknownPropertyError>survey.jsonErrors[0];
    expect(error.propertyName, "the property name in the error").toBe("unknownNested");
    expect(error.className, "the class name in the error").toBe("choicesByUrl");
  });
  test("validatePropertyValues for nested objects (choicesByUrl) with custom property choices, Bug#11251", () => {
    Serializer.addProperty("choicesByUrl", { name: "customProp", choices: ["a", "b", "c"] });
    const survey1 = new SurveyModel();
    survey1.fromJSON({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choicesByUrl: {
            url: "https://surveyjs.io/api/test",
            customProp: "b"
          }
        }
      ]
    }, { validatePropertyValues: true });
    expect(survey1.jsonErrors, "There are no errors for valid value").toBeNull();

    const survey2 = new SurveyModel();
    survey2.fromJSON({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choicesByUrl: {
            url: "https://surveyjs.io/api/test",
            customProp: "wrong"
          }
        }
      ]
    }, { validatePropertyValues: true });
    expect(survey2.jsonErrors, "jsonErrors should be set for invalid value").toBeTruthy();
    expect(survey2.jsonErrors.length, "There is one error").toBe(1);
    expect(survey2.jsonErrors[0].message, "errors[0].message")
      .toBe("The property value: 'wrong' is incorrect for property 'customProp'.");
    Serializer.removeProperty("choicesByUrl", "customProp");
  });
  test("validatePropertyValues accepts a dynamic panel's panelCount above 10, Bug#12504", () => {
    const survey = new SurveyModel();
    survey.fromJSON({
      elements: [
        { type: "paneldynamic", name: "q1", templateElements: [{ type: "text", name: "q2" }], panelCount: 12 }
      ]
    }, { validatePropertyValues: true });
    const errors = (survey.jsonErrors || []).map(e => e.message);
    expect(errors, "panelCount 12 is a valid value").toEqual([]);
    expect(survey.getQuestionByName("q1").panelCount, "the value is applied").toBe(12);
  });
  test("Unknown property error on deserialization for nested objects (ItemValue/choices in radiogroup), Bug#11251", () => {
    const survey = new SurveyModel();
    survey.fromJSON({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: [
            { value: "item1", text: "Item 1", unknownNested: 123 }
          ]
        }
      ]
    });
    expect(survey.jsonErrors, "jsonErrors should be set").toBeTruthy();
    expect(survey.jsonErrors.length, "There is one error").toBe(1);
    const error = <JsonUnknownPropertyError>survey.jsonErrors[0];
    expect(error.propertyName, "the property name in the error").toBe("unknownNested");
    expect(error.className, "the class name in the error").toBe("choiceitem");
  });
  test("validatePropertyValues for nested objects (ItemValue/choices in radiogroup) with custom property choices, Bug#11251", () => {
    Serializer.addProperty("itemvalue", { name: "customProp", choices: ["a", "b", "c"] });
    const survey1 = new SurveyModel();
    survey1.fromJSON({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: [
            { value: "item1", text: "Item 1", customProp: "b" }
          ]
        }
      ]
    }, { validatePropertyValues: true });
    expect(survey1.jsonErrors, "There are no errors for valid value").toBeNull();

    const survey2 = new SurveyModel();
    survey2.fromJSON({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: [
            { value: "item1", text: "Item 1", customProp: "wrong" }
          ]
        }
      ]
    }, { validatePropertyValues: true });
    expect(survey2.jsonErrors, "jsonErrors should be set for invalid value").toBeTruthy();
    expect(survey2.jsonErrors.length, "There is one error").toBe(1);
    expect(survey2.jsonErrors[0].message, "errors[0].message")
      .toBe("The property value: 'wrong' is incorrect for property 'customProp'.");
    Serializer.removeProperty("itemvalue", "customProp");
  });
  test("Having 'pos' property for objects with errors", () => {
    var owner = new LongNamesOwner();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      {
        pos: { start: 20, end: 29 },
        unknown1: 4,
        items: [
          { pos: { start: 30, end: 40 }, type: "itemA", A: 5 },
          {
            pos: { start: 41, end: 50 },
            unknown2: 5,
            type: "itemB_thelongpart",
            B: 15,
          },
        ],
      },
      owner
    );
    expect(jsonObj.errors.length, "it should be two errors").toBe(2);
    const error1 = jsonObj.errors[0];
    const error2 = jsonObj.errors[1];
    expect(error1.at).toBe(20);
    expect(error1.end).toBe(29);
    expect(error2.at).toBe(41);
    expect(error2.end).toBe(50);
  });
  test("Do not remove 'pos' property from objects", () => {
    var dealer = new Dealer();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      {
        pos: { start: 1 },
        cars: [
          { pos: { start: 10 }, maxSpeed: 320 },
          { pos: { start: 20 }, type: "truck", maxWeight: 10000 },
        ],
      },
      dealer
    );
    var truck = <Truck>dealer.cars[0];
    expect(truck["pos"].start, "deserialize the second object").toBe(20);
  });
  test("Deserialize arrays with missing type property", () => {
    var dealer = new Dealer();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      { cars: [{ maxSpeed: 320 }, { type: "truck", maxWeight: 10000 }] },
      dealer
    );
    expect(dealer.cars.length, "can only one object deserialized").toBe(1);
    var truck = <Truck>dealer.cars[0];
    expect(truck.maxWeight, "deserialize the second object").toBe(10000);
    expect(truck.getType(), "deserialize the second object").toBe("truck");
    expect(jsonObj.errors.length, "there should be one error").toBe(1);
    expect(jsonObj.errors[0].type, "The missing type property error").toBe("missingtypeproperty");
  });
  test("Deserialize arrays with incorrect type property", () => {
    var dealer = new Dealer();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      {
        cars: [
          { type: "unknown", maxSpeed: 320 },
          { type: "truck", maxWeight: 10000 },
        ],
      },
      dealer
    );
    expect(dealer.cars.length, "can only one object deserialized").toBe(1);
    var truck = <Truck>dealer.cars[0];
    expect(truck.maxWeight, "deserialize the second object").toBe(10000);
    expect(truck.getType(), "deserialize the second object").toBe("truck");
    expect(jsonObj.errors.length, "there should be one error").toBe(1);
    expect(jsonObj.errors[0].type, "The incorrect type property error").toBe("incorrecttypeproperty");
  });
  test("Deserialization - required property error", () => {
    Serializer.addProperty("truck", { name: "req:number", default: 0, isRequired: true });
    const car = new Truck();
    var jsonObj = new JsonObject();
    jsonObj.toObject({ maxWeight: 5000 }, car);
    expect(car.maxWeight, "Property is deserialized").toBe(5000);
    expect(jsonObj.errors.length, "req property is required, but it has a default value").toBe(0);
    Serializer.removeProperty("truck", "req");
  });
  test("Deserialization - required property with default value should not produce error", () => {
    var dealer = new Dealer();
    var jsonObj = new JsonObject();
    jsonObj.toObject({ cars: [{ type: "sport" }] }, dealer);
    expect(dealer.cars.length, "One object is deserialized").toBe(1);
    expect(jsonObj.errors.length, "there should be one error about required property").toBe(1);
    let error1 = <JsonRequiredPropertyError>jsonObj.errors[0];
    expect(error1.type, "The required property error, #1").toBe("requiredproperty");
    expect(error1.propertyName, "propertyName is set, #1").toBe("maxSpeed");
    expect(error1.element.getType(), "element is set into error, #1").toBe("sport");

    Serializer.addProperty("dealer", "!foo");
    jsonObj = new JsonObject();
    jsonObj.toObject({}, dealer);
    expect(jsonObj.errors.length, "dealer: there should be one error about required property").toBe(1);
    error1 = <JsonRequiredPropertyError>jsonObj.errors[0];
    expect(error1.type, "dealer: The required property error, #2").toBe("requiredproperty");
    expect(error1.propertyName, "property name is set, #2").toBe("foo");
    expect(error1.element.getType(), "element is set into error, #2").toBe("dealer");
    expect(error1.message.indexOf("foo") > -1, "dealer: show that 'foo' is missing:" + error1.message).toBe(true);
    Serializer.removeProperty("dealer", "foo");
  });
  test("Deserialization - required property error", () => {
    var children = Serializer.getChildrenClasses("car");
    expect(children.length, "There are 5 children classes").toBe(5);
    children = Serializer.getChildrenClasses("car", true);
    expect(children.length, "There are 3 children classes that can be created.").toBe(3);
  });
  test("Property Type test", () => {
    var properties = Serializer.getProperties("truck");
    expect(properties[0].name, "It is a 'name' property").toBe("name");
    expect(properties[0].type, "Name property is string").toBe("string");
    expect(properties[1].name, "It is a 'maxWeight' property").toBe("maxWeight");
    expect(properties[1].type, "maxWeight property is number").toBe("number");
  });
  test("Property Choices test", () => {
    var properties = Serializer.getProperties("truck");
    expect(properties[0].name, "It is a 'name' property").toBe("name");
    expect(properties[0].type, "Name property is string").toBe("string");
    expect(properties[1].name, "It is a 'maxWeight' property").toBe("maxWeight");
    expect(properties[1].type, "maxWeight property is number").toBe("number");
  });
  test("Property Choices test", () => {
    var properties = Serializer.getProperties("sport");
    expect(properties[1].name, "It is a 'maxSpeed' property").toBe("maxSpeed");
    expect(properties[1].choices, "'maxSpeed' property choices").toEqual([100, 150, 200, 250]);
  });
  test("Property Choices func test", () => {
    var properties = Serializer.getProperties("truck");
    expect(properties[1].name, "It is a 'maxWeight' property").toBe("maxWeight");
    expect(properties[1].choices, "'maxWeight' property choices").toEqual([500, 1500]);
  });
  test("Property set choices test", () => {
    var property = Serializer.addProperty("sport", "choices2");
    property.setChoices([1, 2, 3]);
    expect(property.choices, "set choices array works correctly").toEqual([1, 2, 3]);
    property.setChoices(
      null,
      (obj: any): Array<any> => {
        return [4, 5, 6];
      }
    );
    expect(property.choices, "set choices function works correctly").toEqual([4, 5, 6]);
    Serializer.removeProperty("sport", "choices2");
  });
  test("Create inherited class instead of origional", () => {
    var container = new CreatingObjectContainer();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      { items: [{ type: "shouldnotcreate", A: 320 }], obj: { A: 200 } },
      container
    );
    expect(container.items.length, "one object is added").toBe(1);
    expect(container.items[0].getType(), "created the right class in array").toBe("shouldcreate");
    expect(container.obj.getType(), "created the right class in property").toBe("shouldcreate");
  });

  test("Optionally do not save all properties", () => {
    var container = new CreatingObjectContainer();
    container.items.push(new NonCreatingObject(10));
    container.items.push(new NonCreatingObject(20));
    container.obj = new NonCreatingObject(30);
    var jsonObj = new JsonObject();
    jsonObj.lightSerializing = true;
    var json = jsonObj.toJsonObject(container, false);
    expect(json, "Do not serialize items").toEqual({ obj: { A: 30 } });
  });

  test("toJsonObject should create new instance of objects", () => {
    var dealer = new Dealer();
    var truck = new Truck();
    truck.maxWeight = 10000;
    var sport = new SportCar();
    sport.maxSpeed = 320;
    dealer.cars = [sport, truck];
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(jsObj.cars).not.toBe(dealer.cars);
    expect(jsObj.cars[0]).not.toBe(dealer.cars[0]);
    dealer.cars.push(sport);
    expect(dealer.cars.length).toBe(3);
    expect(jsObj.cars.length).toBe(2);
  });

  test("Add new property to object", () => {
    var propertiesCount = Serializer.getProperties("truck").length;
    Serializer.addProperty("car", "isUsed:boolean");
    var dealer = new Dealer();
    new JsonObject().toObject(
      { truck: { isUsed: true, maxWeight: 10000 } },
      dealer
    );
    expect(dealer.truck["isUsed"], "new property is here").toBe(true);
    expect(propertiesCount + 1, "there is on one property more").toBe(Serializer.getProperties("truck").length);
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "property is serialized").toBe('{"truck":{"isUsed":true,"maxWeight":10000}}');
    Serializer.removeProperty("car", "isUsed");
    expect(propertiesCount, "the additional property is removed").toBe(Serializer.getProperties("truck").length);
  });

  test("Add property into alternative name of class", () => {
    Serializer.addAlterNativeClassName("truck", "trick");
    expect(Serializer.findClass("trick").name, "Find class by alternative name").toBe("truck");
    var propertiesCount = Serializer.getProperties("truck").length;
    Serializer.addProperty("trick", "isUsed:boolean");
    expect(propertiesCount + 1, "there is on one property more").toBe(Serializer.getProperties("truck").length);
    expect(propertiesCount + 1, "alternative name returns correct properties as well").toBe(Serializer.getProperties("trick").length);
    var dealer = new Dealer();
    new JsonObject().toObject(
      { truck: { isUsed: true, maxWeight: 10000 } },
      dealer
    );
    expect(dealer.truck["isUsed"], "new property is here").toBe(true);
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(jsObj, "property is serialized").toEqual({ truck: { isUsed: true, maxWeight: 10000 } });
    Serializer.removeProperty("trick", "isUsed");
    expect(propertiesCount, "the additional property is removed").toBe(Serializer.getProperties("truck").length);
  });

  test("Serializer.setAlias: findClass and getProperties resolve the alias to the base type", () => {
    Serializer.setAlias("comment", "longtext");
    const baseClass = Serializer.findClass("comment");
    expect(Serializer.findClass("longtext"), "The alias is resolved to the base class").toBe(baseClass);
    expect(Serializer.getTypeByAlias("longtext"), "getTypeByAlias returns the base type name").toBe("comment");
    expect(Serializer.getTypeByAlias("comment"), "The base type is not an alias").toBeFalsy();
    expect(Serializer.getProperties("longtext").length, "The alias has the same properties as the base type")
      .toBe(Serializer.getProperties("comment").length);
    expect(Serializer.isDescendantOf("longtext", "comment"), "The alias is a descendant of the base type").toBe(true);
    Serializer.removeAlias("longtext");
    expect(Serializer.getTypeByAlias("longtext"), "The alias is removed").toBeFalsy();
    expect(Serializer.findClass("longtext"), "The alias class can not be found anymore").toBeFalsy();
  });
  test("Serializer.setAlias: createClass creates the base model, getType stays the base type", () => {
    Serializer.setAlias("comment", "longtext");
    const q = Serializer.createClass("longtext", { type: "longtext" });
    expect(q, "The object is created").toBeTruthy();
    expect(q instanceof QuestionCommentModel, "The base model is created").toBe(true);
    expect(q.getType(), "getType is untouched and returns the base type").toBe("comment");
    expect(q.getTemplate(), "getTemplate returns the base type").toBe("comment");
    Serializer.removeAlias("longtext");
  });
  test("Serializer.setAlias: QuestionFactory creates the alias question as the base type", () => {
    Serializer.setAlias("comment", "longtext");
    const q = QuestionFactory.Instance.createQuestion("longtext", "q1");
    expect(q, "The question is created via the factory").toBeTruthy();
    expect(q instanceof QuestionCommentModel, "The base model is created").toBe(true);
    expect(q.name, "The name is set").toBe("q1");
    expect(q.getType(), "getType is untouched and returns the base type").toBe("comment");
    Serializer.removeAlias("longtext");
  });
  test("Serializer.setAlias: load a survey from JSON with an alias type and serialize it back", () => {
    Serializer.setAlias("comment", "longtext");
    const survey = new SurveyModel({
      elements: [{ type: "longtext", name: "q1" }]
    });
    const q = survey.getQuestionByName("q1");
    expect(q, "The question is created").toBeTruthy();
    expect(q instanceof QuestionCommentModel, "The alias question behaves as the base type").toBe(true);
    expect(q.getType(), "getType is untouched and returns the base type").toBe("comment");
    expect(q.getTemplate(), "getTemplate returns the base type").toBe("comment");
    q.value = "some text";
    expect(survey.data.q1, "The alias question stores its value like the base type").toBe("some text");
    const json = survey.toJSON();
    expect(json.pages[0].elements[0].type, "The alias type is preserved on serialization").toBe("longtext");
    Serializer.removeAlias("longtext");
  });
  test("Serializer.setAlias: deserialize base-type properties for an alias question", () => {
    Serializer.setAlias("comment", "longtext");
    const survey = new SurveyModel({
      pages: [{
        name: "page1",
        elements: [{ type: "longtext", name: "q1", rows: 10, maxLength: 25, placeholder: "type here" }]
      }]
    });
    const q = <QuestionCommentModel>survey.getQuestionByName("q1");
    expect(q instanceof QuestionCommentModel, "The alias question is a comment model").toBe(true);
    expect(q.getType(), "getType is untouched and returns the base type").toBe("comment");
    expect(q.rows, "The rows property is deserialized").toBe(10);
    expect(q.maxLength, "The maxLength property is deserialized").toBe(25);
    expect(q.placeholder, "The localizable placeholder property is deserialized").toBe("type here");
    Serializer.removeAlias("longtext");
  });
  test("Serializer.setAlias: serialize an alias question, round trip with the base-type properties", () => {
    Serializer.setAlias("comment", "longtext");
    const elementJson = { type: "longtext", name: "q1", rows: 10, maxLength: 25 };
    const survey = new SurveyModel({ pages: [{ name: "page1", elements: [elementJson] }] });
    const outJson = survey.toJSON();
    expect(outJson.pages[0].elements[0], "Only the type and the modified base-type properties are serialized, type stays the alias")
      .toEqual(elementJson);
    Serializer.removeAlias("longtext");
  });
  test("Serializer.setAlias: JsonObject deserializes/serializes an alias object directly", () => {
    Serializer.setAlias("comment", "longtext");
    const page = new PageModel("page1");
    new JsonObject().toObject({ elements: [{ type: "longtext", name: "q1", rows: 7 }] }, page);
    const q = <QuestionCommentModel>page.questions[0];
    expect(q instanceof QuestionCommentModel, "The alias object is a comment model").toBe(true);
    expect(q.getType(), "getType is untouched and returns the base type").toBe("comment");
    expect(q.rows, "The base-type property is set from JSON").toBe(7);
    const jsObj = new JsonObject().toJsonObject(page);
    expect(jsObj.elements[0], "The alias object is serialized with the alias type")
      .toEqual({ type: "longtext", name: "q1", rows: 7 });
    Serializer.removeAlias("longtext");
  });
  test("Serializer.setAlias: JSON with both the default class name and the alias load into the base type and normalize to the alias", () => {
    Serializer.setAlias("comment", "longtext");
    expect(Serializer.getAliasByType("comment"), "The base type reports its alias").toBe("longtext");
    const survey = new SurveyModel({
      elements: [
        { type: "comment", name: "q1" },
        { type: "longtext", name: "q2" }
      ]
    });
    const q1 = <QuestionCommentModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCommentModel>survey.getQuestionByName("q2");
    expect(q1 instanceof QuestionCommentModel, "The default class name question is a comment model").toBe(true);
    expect(q2 instanceof QuestionCommentModel, "The alias question is a comment model").toBe(true);
    expect(q1.getType(), "The default class name question keeps the base type").toBe("comment");
    expect(q2.getType(), "The alias question keeps the base type").toBe("comment");
    const json = survey.toJSON();
    expect(json.pages[0].elements[0].type, "The base type name is serialized as the alias").toBe("longtext");
    expect(json.pages[0].elements[1].type, "The alias is serialized as the alias").toBe("longtext");
    Serializer.removeAlias("longtext");
    expect(Serializer.getAliasByType("comment"), "The alias is removed").toBeFalsy();
  });
  test("Serializer.setAlias: an unknown property on an alias question raises an error", () => {
    Serializer.setAlias("comment", "longtext");
    const jsonObj = new JsonObject();
    const survey = new SurveyModel();
    jsonObj.toObject({ pages: [{ name: "page1", elements: [{ type: "longtext", name: "q1", unknownProp: 1 }] }] }, survey);
    expect(jsonObj.errors.length, "There is one error for the unknown property").toBe(1);
    expect(jsonObj.errors[0].type, "The error is about the unknown property").toBe("unknownproperty");
    Serializer.removeAlias("longtext");
  });
  test("Add a new number property with default value", () => {
    Serializer.addProperty("car", { name: "tag:number", default: 1 });
    var dealer = new Dealer();
    new JsonObject().toObject({ truck: { tag: 10, maxWeight: 10000 } }, dealer);
    expect(dealer.truck["tag"], "new property is here").toBe(10);
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "property is serialized").toBe('{"truck":{"tag":10,"maxWeight":10000}}');
    dealer.truck["tag"] = 1;
    jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "property is serialized").toBe('{"truck":{"maxWeight":10000}}');

    new JsonObject().toObject({ truck: { maxWeight: 10000 } }, dealer);
    jsObj = new JsonObject().toJsonObject(dealer);
    expect(JSON.stringify(jsObj), "property is serialized").toBe('{"truck":{"maxWeight":10000}}');

    Serializer.removeProperty("car", "tag");
  });

  test("Add a boolean property default value", () => {
    Serializer.addProperty("car", {
      name: "isNew:boolean",
      default: true,
    });
    Serializer.addProperty("itemvalue", {
      name: "isNew:boolean",
      default: true,
    });
    var car = new Truck();
    expect(car["isNew"], "New boolean property is added with correct default value").toBe(true);

    var item = new ItemValue(1);
    expect(item["isNew"], "New boolean property is added with correct default value into itemvalue").toBe(true);

    Serializer.removeProperty("itemvalue", "isNew");
    Serializer.removeProperty("car", "isNew");
  });

  test("A non serializable property", () => {
    var dealer = new Dealer();
    new JsonObject().toObject({ truck: { maxWeight: 10000 } }, dealer);
    dealer.definedNonSerializable = "some value";
    var jsObj = new JsonObject().toJsonObject(dealer);
    expect(jsObj, "definedNonSerializable property is not serialized").toEqual({ truck: { maxWeight: 10000 } });
  });

  test("Get property and readonly", () => {
    var property = Serializer.findProperty("truck", "name");
    expect(property.readOnly, "readOnly is false by default").toBe(false);
    property.readOnly = true;
    var property2 = Serializer.findProperty("truck", "name");
    expect(property2.readOnly, "readOnly is true now").toBe(true);
  });

  test("Set readOnly by default", () => {
    var property = Serializer.findProperty("truck", "readOnlyName");
    expect(property.readOnly, "readOnly is true by default").toBe(true);
  });

  test("Add alternative/misspelled property support, https://github.com/surveyjs/surveyjs/issues/280", () => {
    Serializer.findProperty("truck", "maxWeight").alternativeName =
      "maxaWeight";
    var dealer = new Dealer();
    new JsonObject().toObject(
      {
        cars: [
          { type: "sport", maxSpeed: 320 },
          { type: "truck", maxaWeight: 10000 },
        ],
      },
      dealer
    );
    var truck: any = dealer.cars[1];
    expect(truck.maxWeight, "deserialize the second object").toBe(10000);
  });

  test("Check if visible is set", () => {
    expect(Serializer.findProperty("dealer", "name").visible, "By default the property is visible").toBe(true);
    expect(Serializer.findProperty("dealer", "cars").visible, "Cars is invisible").toBe(false);
  });

  test("Test getPropertyValue and isLocalizable", () => {
    var obj = new CheckGetPropertyValue();
    obj.directProp = "dirValue";
    obj.getValueProp = "getValue_no";
    obj.getValuePropGetter = "getValue_yes";
    obj.serProperty = "serProperty_no";
    obj.getSerProperty.text = "serProperty_yes";
    obj.locProperty = "loc_no";
    obj.locPropertyGetter.text = "loc_yes";

    var property = Serializer.findProperty(obj.getType(), "directProp");
    expect(property.getPropertyValue(obj), "dirProperty works correctly").toBe("dirValue");

    property = Serializer.findProperty(obj.getType(), "getValueProp");
    expect(property.getPropertyValue(obj), "getValueProp works correctly").toBe("getValue_yes");

    property = Serializer.findProperty(obj.getType(), "serProperty");
    expect(property.getPropertyValue(obj), "getValueProp works correctly").toEqual({ text: "serProperty_yes" });

    property = Serializer.findProperty(obj.getType(), "locProperty");
    expect(property.getPropertyValue(obj), "getValueProp works correctly").toBe("loc_yes");
  });
  test("Deserialize number and boolean correctly, bug #439", () => {
    Serializer.addProperty("car", "isUsed:boolean");
    var truck = new Truck();
    new JsonObject().toObject(
      { type: "truck", maxWeight: "10", isUsed: "false" },
      truck
    );
    expect(truck.maxWeight, "deserialize property as number").toBe(10);
    truck.maxWeight += 1;
    expect(truck.maxWeight, "it should becomes 11 now").toBe(11);
    expect(truck["isUsed"], "deserialize property as boolean").toBe(false);
    truck["isUsed"] = !truck["isUsed"];
    expect(truck["isUsed"], "it should become true").toBe(true);
    Serializer.removeProperty("car", "isUsed");
  });

  test("Loading test deserialization", () => {
    var obj = new LoadingFromJsonObj();
    new JsonObject().toObject(
      { name: "obj", items: [{ name: "item1" }, { name: "item2" }] },
      obj
    );
    expect(obj.name).toBe("obj");
    expect(obj.items.length).toBe(2);
    expect(obj.items[1].name).toBe("item2");
    expect(obj.startLoadingFromJsonCounter, "obj: startLoadingFromJson was called one time").toBe(1);
    expect(obj.endLoadingFromJsonCounter, "obj: endLoadingFromJson was called one time").toBe(1);
    expect(obj.items[1].startLoadingFromJsonCounter, "item1: startLoadingFromJson was called one time").toBe(1);
    expect(obj.items[1].endLoadingFromJsonCounter, "item1: endLoadingFromJson was called one time").toBe(1);
  });

  test("Override type property in a successor class", () => {
    var property = Serializer.findProperty("fast", "name");
    expect(property.type, "The default type").toBe("string");
    function findProperty() {
      property = null;
      var properties = Serializer.getProperties("fast");
      for (var i = 0; i < properties.length; i++) {
        if (properties[i].name == "name") {
          property = properties[i];
          break;
        }
      }
    }
    findProperty();
    expect(property.type, "The default type").toBe("string");
    Serializer.addProperty("fast", "name:text");
    property = Serializer.findProperty("fast", "name");
    expect(property.type, "The type is text for fast car").toBe("text");
    property = Serializer.findProperty("car", "name");
    expect(property.type, "The type is string for car").toBe("string");
    findProperty();
    expect(property.type, "The type is text for fast car, getProperties").toBe("text");
  });

  test("Set default value to the custom property", () => {
    Serializer.addProperty("car", {
      name: "isUsed:boolean",
      default: true,
    });
    Serializer.addProperty("car", { name: "tag:number", default: 0 });
    var truck = new Truck();
    expect(truck["isUsed"], "the default boolean value is set").toBe(true);
    expect(truck["tag"], "the default numeric value is set").toBe(0);
    Serializer.removeProperty("car", "isUsed");
    Serializer.removeProperty("car", "tag");
  });
  test("Create localizable property", () => {
    Serializer.addProperty("car", {
      name: "myLocalizableProp:text",
      isLocalizable: true,
    });
    var property = Serializer.findProperty("car", "myLocalizableProp");
    expect(property.serializationProperty, "set correct serializationProperty").toBe("locMyLocalizableProp");
    var truck = new Truck();
    expect(truck["myLocalizableProp"], "It is empty").toBeFalsy();
    expect(property.getPropertyValue(truck), "It is empty, via property").toBeFalsy();

    truck["myLocalizableProp"] = "default_Text";
    expect(property.getPropertyValue(truck), "get value via property").toBe("default_Text");
    expect(truck["myLocalizableProp"], "The default text is here").toBe("default_Text");
    truck.locale = "de";
    truck["myLocalizableProp"] = "de_Text";
    expect(truck["myLocalizableProp"], "The 'de' text is here").toBe("de_Text");
    truck.locale = "en";
    expect(truck["myLocalizableProp"], "Use default value again").toBe("default_Text");
    expect(new JsonObject().toJsonObject(truck), "Serialized correctly").toEqual({ myLocalizableProp: { default: "default_Text", de: "de_Text" } });

    Serializer.removeProperty("car", "myLocalizableProp");
  });

  test("Create localizable property in Item value, use getPropertyValue/setPropertyValue", () => {
    Serializer.addProperty("itemvalue", {
      name: "myLocalizableProp:text",
      isLocalizable: true,
    });
    var property = Serializer.findProperty("itemvalue", "myLocalizableProp");
    var itemValue = new ItemValue(1);
    var car = new Car();
    itemValue.locOwner = car;
    expect(itemValue["myLocalizableProp"], "It is empty").toBeFalsy();
    expect(property.getPropertyValue(itemValue), "It is empty, via property").toBeFalsy();

    //property.setValue(itemValue, "default_Text", null);
    itemValue["myLocalizableProp"] = "default_Text";
    expect(property.getPropertyValue(itemValue), "get value via property").toBe("default_Text");
    expect(itemValue["myLocalizableProp"], "The default text is here").toBe("default_Text");
    car.locale = "de";
    //property.setValue(itemValue, "de_Text", null);
    itemValue["myLocalizableProp"] = "de_Text";
    expect(property.getPropertyValue(itemValue), "The 'de' text is here, via property").toBe("de_Text");
    expect(itemValue["myLocalizableProp"], "The 'de' text is here").toBe("de_Text");
    car.locale = "en";
    expect(itemValue["myLocalizableProp"], "Use default value again").toBe("default_Text");
    expect(property.getPropertyValue(itemValue), "Use default value again via property").toBe("default_Text");

    Serializer.removeProperty("itemvalue", "myLocalizableProp");
  });

  test("Create  object with virtual type by using parent constructor", () => {
    var dealer = new Dealer();
    var jsonObj = new JsonObject();
    jsonObj.toObject(
      {
        cars: [
          { type: "customtruck", maxWeight: 10000, description: "some text" },
        ],
      },
      dealer
    );
    expect(dealer.cars.length, "can only one object deserialized").toBe(1);
    var truck = <Truck>dealer.cars[0];
    expect(truck.maxWeight, "maxWeight is deserialized").toBe(10000);
    expect(truck["description"], "added property is deserialized").toBe("some text");
    expect(truck["isCustom"], "added property created if it is default").toBe(true);
    expect(truck.getType(), "type is customtruck").toBe("customtruck");
    expect(truck.getTemplate(), "template is truck").toBe("truck");
  });

  test("Custom class - do not serialize invisible properties with default value", () => {
    var dealer = <Dealer>Serializer.createClass("customdealer");
    expect(dealer, "The object is created").toBeTruthy();
    expect(dealer.getType(), "type is customdealer").toBe("customdealer");
    expect(dealer.getTemplate(), "template is dealer").toBe("dealer");
    dealer.name = "mydealer";
    var jsonObj = new JsonObject();
    var json = jsonObj.toJsonObject(dealer);
    expect(json, "property with default value is not serialized").toEqual({ name: "mydealer" });
  });

  test("Create class with camel name", () => {
    var dealer = <Dealer>Serializer.createClass("Cameldealer");
    expect(dealer, "The object is created").toBeTruthy();
  });

  test("Generate properties on the fly", () => {
    var carOwner = <CarOwner>Serializer.createClass("carowner");
    expect(carOwner, "The object is created").toBeTruthy();
    expect(carOwner.getType(), "type is carowner").toBe("carowner");
    expect(carOwner.carType, "the default value is fast").toBe("fast");
    expect(carOwner.car.getType(), "the car is fast car").toBe("fast");
    carOwner.carType = "truck";
    expect(carOwner.carType, "the default value is truck").toBe("truck");
    expect(carOwner.car.getType(), "the car is fast truck").toBe("truck");
    carOwner["maxWeight"] = 100;
    expect(carOwner.car["maxWeight"], "The property has been added correctly").toBe(100);
    carOwner.carType = "fast";
    expect(carOwner.car["maxWeight"], "The property doesn't equal 100").not.toBe(100);
    expect(carOwner["maxWeight"], "The property doesn't exist").toBeUndefined();
  });

  test("Serialize/deserialize dynamic properties", () => {
    var carOwner = new CarOwner();
    carOwner.carType = "truck";
    carOwner["maxWeight"] = 100;
    var json = new JsonObject().toJsonObject(carOwner);
    expect(json, "The additional property has serialized").toEqual({ carType: "truck", maxWeight: 100 });
    carOwner.carType = "fast";
    expect(new JsonObject().toJsonObject(carOwner), "There is no additional properties").toEqual({});
    carOwner = new CarOwner();
    new JsonObject().toObject({ carType: "truck", maxWeight: 200 }, carOwner);
    expect(carOwner.carType, "the car type was created correctly").toBe("truck");
    expect(carOwner["maxWeight"], "The dynamic property loaded correctly").toBe(200);
    expect(carOwner.car["maxWeight"], "The dynamic property set correctly").toBe(200);
  });

  test("Add property into questionbase", () => {
    Serializer.addProperty("questionbase", "custom");
    var question = new Question("q1");
    new JsonObject().toObject({ name: "q2", custom: "customValue1" }, question);
    expect(question.name, "name serialzied successful").toBe("q2");
    expect(question["custom"], "custom serialzied successful").toBe("customValue1");
    Serializer.removeProperty("questionbase", "custom");
  });

  test("Add textitems (array) property into questionbase", () => {
    Serializer.addProperty("questionbase", {
      name: "customItems",
      type: "textitems",
    });
    var question = new Question("q1");

    var property = Serializer.findProperty("questionbase", "customItems");
    expect(property.type, "Property should have correct type").toBe("textitem[]");

    Serializer.removeProperty("questionbase", "customItems");
  });

  test("Add itemvalues (array) property into questionbase", () => {
    Serializer.addProperty("questionbase", "customArray:itemvalues");
    var question = new Question("q1");

    var property = Serializer.findProperty("questionbase", "customArray");
    expect(property.type, "Property should have correct type").toBe("itemvalue[]");
    expect(property.className, "Property should have correct className").toBe("itemvalue");

    expect(question["customArray"].length, "customArray deserialzied successful").toBe(0);
    new JsonObject().toObject(
      { name: "q2", custom: "customValue1", customArray: [1, 2, 3, 4] },
      question
    );
    expect(question["customArray"].length, "customArray deserialzied successful").toBe(4);
    expect(question["customArray"][0].value, "customArray content deserialzied successful").toBe(1);

    var json = new JsonObject().toJsonObject(question);
    expect(json.customArray, "customArray serialzied successful").toEqual([1, 2, 3, 4]);

    Serializer.removeProperty("questionbase", "customArray");

    Serializer.addProperty("questionbase", {
      name: "customArray:itemvalues",
      default: [1, 3, 5],
    });
    question = new Question("q2");
    expect(question["customArray"].length, "defaultValue loaded successful").toBe(3);
    Serializer.removeProperty("questionbase", "customArray");
  });

  test("Serialize default values - https://github.com/surveyjs/surveyjs/issues/1386", () => {
    var q1 = new Question("q1");
    var q2 = new Question("q2");

    q1.readOnly = false;
    var json = new JsonObject().toJsonObject(q1, true);

    expect(json["readOnly"], "default value for readOnly property has been serialzied successfully").toBe(false);
    const jsonKeys = Object.keys(json);
    expect(jsonKeys.indexOf("validators"), "no validators").toBe(-1);

    q2.readOnly = true;
    new JsonObject().toObject(json, q2);
    expect(q2.readOnly, "default value for readOnly proeprty has been deserialzied successfully").toBeFalsy();
  });

  test("itemvalues (array) default value", () => {
    Serializer.addProperty("questionbase", {
      name: "customArray:itemvalues",
      default: [0, 25, 50, 75, 100],
    });
    var question = new Question("q1");

    expect(question["customArray"].length, "customArray defaults applied successfully").toBe(5);

    question["customArray"][0].text = "text 1";

    var json = new JsonObject().toJsonObject(question);
    expect(json.customArray, "customArray serialzied successful 1").toEqual([
      {
        text: "text 1",
        value: 0,
      },
      25,
      50,
      75,
      100,
    ]);

    question = new Question("q1");

    new JsonObject().toObject(json, question);
    expect(question["customArray"][0].text, "text deserialized ok").toBe("text 1");

    json = new JsonObject().toJsonObject(question);
    expect(json.customArray, "customArray serialzied successful 2").toEqual([
      {
        text: "text 1",
        value: 0,
      },
      25,
      50,
      75,
      100,
    ]);

    question["customArray"][0].text = "text 2";
    json = new JsonObject().toJsonObject(question);

    expect(json.customArray, "customArray serialzied successful 2").toEqual([
      {
        text: "text 2",
        value: 0,
      },
      25,
      50,
      75,
      100,
    ]);

    Serializer.removeProperty("questionbase", "customArray");
  });

  test("itemvalues (array) save localized text", () => {
    Serializer.addProperty("questionbase", {
      name: "customArray:itemvalues",
      default: [0],
    });
    var question = new Question("q1");

    expect(question["customArray"].length, "customArray defaults applied successfully").toBe(1);

    question["customArray"][0].text = "text 1";
    question.locOwner = <any>{
      getLocale: () => "de",
      doPropertyValueChangedCallback: () => { },
      getMarkdownHtml: (text) => text,
    };
    question["customArray"][0].text = "text de";

    var json = new JsonObject().toJsonObject(question);
    expect(json.customArray, "customArray serialzied successful 1").toEqual([
      {
        text: {
          default: "text 1",
          de: "text de",
        },
        value: 0,
      },
    ]);

    Serializer.removeProperty("questionbase", "customArray");
  });

  test("ItemValue should be deserialized without errors", () => {
    var list = new ItemValueListOwner();

    var jsonObject = new JsonObject();
    jsonObject.toObject(
      {
        items: [
          { value: 7, text: "Item 1" },
          5,
          "item",
          "value1|text1",
        ],
      },
      list
    );
    expect(jsonObject.errors.length, "there are no errors on deserialization").toBe(0);
  });

  test("Extend ItemValue via inheritance with custom property", () => {
    Serializer.addClass(
      "itemvaluesWithPoints",
      ["points:number"],
      null,
      "itemvalue"
    );
    Serializer.addProperty("itemvalue", "guid");
    Serializer.addProperty("questionbase", {
      name: "customArray:itemvalues",
      default: [0],
    });
    var p1 = Serializer.findProperty("questionbase", "customArray");
    p1["typeValue"] = "itemvaluesWithPoints";
    p1["className"] = "itemvaluesWithPoints";
    var question = new Question("q1");

    question["customArray"][0]["points"] = 1;
    expect(question["customArray"][0]["points"], "one should be able to read and write the custom property").toBe(1);
    question["customArray"][0]["guid"] = "2";
    expect(question["customArray"][0]["guid"], "one should be able to read and write the inherited custom property").toBe("2");

    var jsonObject = new JsonObject();
    jsonObject.toObject(
      {
        name: "q1",
        customArray: [
          { value: 7, text: "Item 1", points: 5 },
          5,
          "item",
          "value1|text1",
        ],
      },
      question
    );
    expect(question["customArray"].length, "custom array should be deserialized").toBe(4);
    expect(question["customArray"][0]["points"], "custom property value should be deserialized").toBe(5);
    expect(jsonObject.errors.length, "there are no errors on deserialization").toBe(0);
    Serializer.removeProperty("questionbase", "customArray");
    Serializer.removeProperty("itemvalue", "guid");
  });

  test("isDescendantOf", () => {
    Serializer.addClass(
      "itemvaluesWithPoints",
      ["points:number"],
      null,
      "itemvalue"
    );

    expect(Serializer.isDescendantOf("itemvaluesWithPoints", "itemvalue"), "itemvaluesWithPoints is a descendant of the itemvalue").toBeTruthy();
    expect(Serializer.isDescendantOf("itemvalue", "itemvalue"), "itemvalue is a descendant of the itemvalue").toBeTruthy();
  });
  test("property.isVisible", () => {
    var property = Serializer.findProperty("dealer", "dummyname");
    expect(property.visible, "Property is visible").toBe(true);
    expect(property.isVisible("row"), "Property is visible in row layout").toBe(true);
    expect(property.isVisible("flow"), "Property is invisible in flow layout").toBe(false);
  });
  test("title property.isVisible", () => {
    const prop = Serializer.findProperty("question", "title");
    prop.visibleIf = (obj: any): boolean => {
      return obj.name != "abc";
    };
    const q = new QuestionTextModel("q1");
    expect(prop.isVisible("row", q), "row, #1").toBe(true);
    expect(prop.isVisible("detail", q), "detail #2").toBe(false);
    expect(prop.isVisible("", q), "empty #1").toBe(true);
    q.name = "abc";
    expect(prop.isVisible("row", q), "row, #2").toBe(false);
    expect(prop.isVisible("detail", q), "detail #2").toBe(false);
    expect(prop.isVisible("", q), "empty #2").toBe(false);
    (<any>prop).visibleIf = undefined;
  });

  test("property.baseValue", () => {
    Serializer.addProperty("questionbase", {
      name: "newChoices1:itemvalues",
      baseValue: function () {
        return "Column";
      },
    });
    Serializer.addProperty("questionbase", {
      name: "newChoices2:itemvalues",
      baseValue: "Row",
    });
    expect(Serializer.findProperty("questionbase", "newChoices2").getBaseValue(), "getBaseValue works fine with constant").toBe("Row");
    expect(Serializer.findProperty("questionbase", "newChoices1").getBaseValue(), "getBaseValue works fine with function").toBe("Column");
    expect(Serializer.findProperty("selectbase", "choices").getBaseValue(), "it is item for choices").toBe("item");
    expect(Serializer.findProperty("matrix", "rows").getBaseValue(), "it is Row for rows").toBe("Row");
    expect(Serializer.findProperty("matrix", "columns").getBaseValue(), "it is Column for columns").toBe("Column");

    Serializer.removeProperty("questionbase", "newChoices1");
    Serializer.removeProperty("questionbase", "newChoices2");
  });

  test("Remove class", () => {
    expect(Serializer.findClass("big"), "Class is here").toBeTruthy();
    var classes = [];
    Serializer.getChildrenClasses("car", false).forEach((item) => {
      classes.push(item.name);
    });
    expect(classes.indexOf("big") > -1, "big is in children car classes").toBeTruthy();

    Serializer.removeClass("big");
    expect(Serializer.findClass("big"), "Class is not here").toBeFalsy();
    classes = [];
    Serializer.getChildrenClasses("car", false).forEach((item) => {
      classes.push(item.name);
    });
    expect(classes.indexOf("big") > -1, "big is not in children car classes").toBeFalsy();

    Serializer.addClass("big", [], null, "car");
  });

  test("Get properties dependedOn", () => {
    var propCar = Serializer.findProperty("dealer", "car");
    var propTruck = Serializer.findProperty("dealer", "truck");
    expect(propCar.getDependedProperties()).toEqual(["truck"]);
    expect(propTruck.getDependedProperties()).toEqual([]);

    Serializer.addProperty("dealer", { name: "dp1", dependsOn: "car" });
    expect(propCar.getDependedProperties()).toEqual(["truck", "dp1"]);

    //depends on property from a parent class
    Serializer.addProperty("sport", { name: "dp2", dependsOn: ["name"] });
    var propName = Serializer.findProperty("sport", "name");
    expect(propName.getDependedProperties()).toEqual(["dp2"]);

    Serializer.removeProperty("dealer", "dp1");
    Serializer.removeProperty("sport", "dp2");
  });
  test("property.visibleIf functionality", () => {
    var dealer = new Dealer();
    var propTruck = Serializer.findProperty("dealer", "truck");
    expect(propTruck.isVisible("row", dealer), "It is invisible by default").toBe(false);
    dealer.car = new Truck();
    dealer.car.name = "mycar";
    expect(propTruck.isVisible("row", dealer), "The visibleIf returns true").toBe(true);
  });

  test("Apply defaultValue property serializer attribute for all object in constructor", () => {
    var propDefaultValue = Serializer.findProperty("dealer", "defaultValue");
    var oldValue = propDefaultValue.defaultValue;
    propDefaultValue.defaultValue = "MyValue";
    var dealer = new Dealer();
    expect(dealer.defaultValue).toBe("MyValue");
    propDefaultValue.defaultValue = oldValue;
  });

  test("custom property and onSetValue", () => {
    Serializer.addProperty("car", {
      name: "onSetValueCheck",
      onSetValue: function (obj, value) {
        obj.dummyProperty = value;
      },
    });
    var car = new Car();
    car["onSetValueCheck"] = "dummy";
    expect(car["dummyProperty"], "onSetValue attribute is working").toBe("dummy");
    Serializer.removeProperty("car", "onSetValueCheck");
  });

  class RedefinedNameCar extends Car {
    constructor() {
      super();
    }
    public getType(): string {
      return "numberedcarredefinedname";
    }
  }

  test("re-defnine property in dynamic type", () => {
    var properties = Serializer.getPropertiesByObj(
    <CarOwner>Serializer.createClass("carowner")
    );
    Serializer.addClass(
      "numberedcarredefinedname",
      [],
      () => new RedefinedNameCar(),
      "car"
    );
    Serializer.addProperties("numberedcarredefinedname", [
      {
        name: "name:number",
        default: 100,
      },
    ]);
    var carOwner = <CarOwner>Serializer.createClass("carowner");
    carOwner.carType = "numberedcarredefinedname";
    var newProperties = Serializer.getPropertiesByObj(carOwner);
    expect(properties.length, "We do not add new property, since it has the same name as original").toBe(newProperties.length);
    var nameProperties = newProperties.filter((p) => p.name === "name");
    expect(nameProperties.length, "Only one name property").toBe(1);
    expect(nameProperties[0].type, "We do not change the property").toBe("string");
    Serializer.removeClass("numberedcarredefinedname");
  });

  test("ItemValue notifications", () => {
    Serializer.addClass(
      "itemorder",
      [
        { name: "visibleIf", visible: false },
        { name: "enableIf", visible: false },
      ],
      function () {
        return new ItemValue(null, null, "itemorder");
      },
      "itemvalue"
    );
    Serializer.addProperty("itemorder", {
      name: "price:number",
      default: 0,
    });
    Serializer.addProperty("dealer", {
      name: "orders:itemorder[]",
      category: "general",
    });
    var dealer = new Dealer();
    var propChangeSenderType = "";
    var propChangeName = "";
    var propChangeCounter = 0;
    dealer.onPropertyChanged.add((sender, options) => {
      propChangeSenderType = sender.getType();
      propChangeName = options.name;
      propChangeCounter++;
    });
    var propItemValueChangeSenderType = "";
    var propItemValueChangeObjType = "";
    var propItemValueChangePropertyName = "";
    var propItemValueChangeName = "";
    var propItemValueChangeCounter = 0;
    dealer.onItemValuePropertyChanged.add((sender, options) => {
      propItemValueChangeSenderType = sender.getType();
      propItemValueChangeObjType = options.obj.getType();
      propItemValueChangePropertyName = options.propertyName;
      propItemValueChangeName = options.name;
      propItemValueChangeCounter++;
    });
    dealer["orders"].push(new ItemValue(1, "11", "itemorder"));
    expect(propChangeCounter, "One time was changed").toBe(1);
    expect(propChangeSenderType, "sender type is correct").toBe("dealer");
    expect(propChangeName, "prop name is correct").toBe("orders");
    var orderItem = dealer["orders"][0];
    orderItem.value = 2;
    expect(propItemValueChangeCounter, "ItemValue: One time was changed").toBe(1);
    expect(propItemValueChangeSenderType, "ItemValue: sender type is correct").toBe("dealer");
    expect(propItemValueChangeObjType, "ItemValue: itemvalue type is correct").toBe("itemorder");
    expect(propItemValueChangePropertyName, "ItemValue: property name is correct").toBe("orders");
    expect(propItemValueChangeName, "ItemValue: itemvalue name is correct").toBe("value");
    orderItem.price = 10;
    expect(propItemValueChangeCounter, "ItemValue (price): One time was changed").toBe(2);
    expect(propItemValueChangeSenderType, "ItemValue (price): sender type is correct").toBe("dealer");
    expect(propItemValueChangeObjType, "ItemValue (price): itemvalue type is correct").toBe("itemorder");
    expect(propItemValueChangePropertyName, "ItemValue (price): property name is correct").toBe("orders");
    expect(propItemValueChangeName, "ItemValue (price): itemvalue name is correct").toBe("price");
    Serializer.removeProperty("dealer", "orders");
    Serializer.removeClass("itemorder");
  });

  test("Override invisible property by making it visible", () => {
    Serializer.addProperty("itemvalue", {
      name: "price:number",
      visible: false,
    });
    Serializer.addClass(
      "itemorder",
      [
        {
          name: "price:number",
          visible: true,
        },
      ],
      function () {
        return new ItemValue(null, null, "itemorder");
      },
      "itemvalue"
    );
    var properties = Serializer.getProperties("itemvalue");
    var propertiesOrder = Serializer.getProperties("itemorder");
    expect(properties.length, "The number of properties are the same").toBe(propertiesOrder.length);
    var l = properties.length - 1;
    expect(properties[l].name, "itemvalue: price propeprty").toBe("price");
    expect(properties[l].visible, "itemvalue: price invisible").toBe(false);
    expect(propertiesOrder[l].name, "itemorder: price propeprty").toBe("price");
    expect(propertiesOrder[l].visible, "itemorder: price visible").toBe(true);
    Serializer.removeClass("itemorder");
    Serializer.removeProperty("itemvalue", "price");
  });

  test("ItemValue value changed notifications", () => {
    var itemValue = new ItemValue("item");
    var valueChangedCount = 0;
    itemValue.registerPropertyChangedHandlers(["value"],
      () => {
        valueChangedCount++;
      },
      "val_changed"
    );
    itemValue.value = "Test";
    expect(valueChangedCount, "changed notification has been fired").toBe(1);
    itemValue.unregisterPropertyChangedHandlers(["value"], "val_changed");
  });
  test("property.displayName", () => {
    expect(Serializer.findProperty("truck", "maxWeight").displayName, "property.displayName is correct").toBe("Maximum Weight");
  });
  test("Serializer.getAllClasses() function", () => {
    var classes = Serializer.getAllClasses();
    expect(classes.indexOf("truck") > -1, "Has truck").toBeTruthy();
    expect(classes.indexOf("question") > -1, "Has question").toBeTruthy();
    expect(classes.indexOf("dummy_") > -1, "Has no dummy_").toBeFalsy();
  });
  test("Serializer.getAllPropertiesByName() function", () => {
    var properties = Serializer.getAllPropertiesByName("description");
    expect(properties.length, "survey, panel, page, question, customtruck, nonvalue").toBe(6);
    expect(properties[0].name, "Find property with the correct name").toBe("description");
  });
  test("nextToProperty attribute", () => {
    var prop = Serializer.addProperty("truck", {
      name: "test",
      nextToProperty: "name",
    });
    expect(prop.nextToProperty, "created with correct nextToProperty attribute").toBe("name");
    Serializer.removeProperty("truck", "test");
  });
  test("check dataList attribute", () => {
    var prop = Serializer.findProperty("carowner", "name");
    expect(prop.dataList, "dataList attribute created correctly").toEqual(["item1", "item2"]);
  });
  test("check isUnique attribute", () => {
    var prop = Serializer.findProperty("carowner", "name");
    expect(prop.isUnique, "isUnique attribute created correctly").toEqual(true);
  });
  test("multiplevalues/array property should call onPropertyChanged on modifying array", () => {
    Serializer.addProperty("carowner", "ar:multiplevalues");
    var owner = new CarOwner();
    var propName = "";
    var counter = 0;
    owner.onPropertyChanged.add((sender, options) => {
      propName = options.name;
      counter++;
    });
    owner["ar"] = ["A"];
    owner["ar"].push("B");
    expect([...(owner["ar"])], "property set correctly").toEqual(["A", "B"]);
    expect(counter, "onPropertyChanged called two times").toBe(2);
    expect(propName, "onPropertyChanged called on chaning 'ar' property").toBe("ar");
    Serializer.removeProperty("carowner", "ar");
  });
  test("always return false for a boolean property", () => {
    Serializer.addProperty("truck", "boolProp:boolean");
    var truck = new Truck();
    expect(truck.getPropertyValue("boolProp"), "There is no default value, but we use false as default for boolean ").toBe(false);
    Serializer.removeProperty("truck", "boolProp");
  });
  test("Serialize title with whitespace, Bug#2725", () => {
    var question = new Question("q1");
    question.title = " ";
    expect(question.title, "White space is set").toBe(" ");
    expect(question.locTitle.isEmpty, "Value is not empty").toBe(false);
    expect(question.toJSON(), "Serialize white space").toEqual({ name: "q1", title: " " });
  });
  test("itemvalue enableIf property visibility test", () => {
    var rating = new QuestionRatingModel("q1");
    rating.rateValues.push(new ItemValue(1));
    var checkbox = new QuestionCheckboxModel("q2");
    checkbox.choices.push(new ItemValue(1));

    var property = Serializer.findProperty("itemvalue", "enableIf");
    expect(property, "Property is here").toBeTruthy();
    expect(property.isVisible("form", rating.rateValues[0]), "We do not show enableIf for rateValues").toBe(false);
    expect(property.isVisible("form", checkbox.choices[0]), "We show enableIf for all other properties").toBe(true);
  });
  test("Change default value for question.showNumber", () => {
    expect(new Question("q1").showNumber, "By default showNumber returns true").toBe(true);
    Serializer.findProperty("question", "showNumber").defaultValue = false;
    expect(new Question("q1").showNumber, "We have override showNumber").toBe(false);
    Serializer.findProperty("question", "showNumber").defaultValue = true;
    expect(new Question("q1").showNumber, "We made showNumber true by default again").toBe(true);
  });
  test("Serializer.getProperty()", () => {
    Serializer.addClass("new_dealer", [], null, "dealer");
    let new_dealer: Dealer = Serializer.createClass("new_dealer");
    expect(new_dealer.defaultValue, "Use attribute from dealer for new_dealer").toBe("default");
    Serializer.getProperty("new_dealer", "defaultValue").defaultValue = "new_default";
    new_dealer = Serializer.createClass("new_dealer");
    expect(new_dealer.defaultValue, "Use attribute from new_dealer").toBe("new_default");
    let dealer: Dealer = Serializer.createClass("dealer");
    expect(dealer.defaultValue, "Use attribute from dealer").toBe("default");
    Serializer.removeClass("new_dealer");
  });
  test("Serializer.getProperty For not-arrays and arrays", () => {
    Serializer.addClass("new_selectbase", [], null, "selectbase");
    let hasOtherFind = Serializer.findProperty("new_selectbase", "hasOther");
    expect(hasOtherFind.isArray, "Find hasOther for new_selectbase is not array").toBe(false);
    let hasOtherGet = Serializer.getProperty("new_selectbase", "hasOther");
    expect(hasOtherGet.isArray, "Get hasOther for new_selectbase is not array").toBe(false);

    let choicesPropFind = Serializer.findProperty("new_selectbase", "choices");
    expect(choicesPropFind.isArray, "Find Choices for new_selectbase is array").toBe(true);
    let choicesPropGet = Serializer.getProperty("new_selectbase", "choices");
    expect(choicesPropGet.isArray, "Get Choices for new_selectbase is array").toBe(true);
    Serializer.removeClass("new_selectbase");
  });
  test("Declared @property", () => {
    const obj = new TestDeclaredProps();
    expect(obj.numberProp, "get default number prop").toBe(5);
    expect(obj["locStr1"], "locStr1 exists").toBeTruthy();
    expect(obj["locStr1"].owner, "locStr1 owner is correct").toBe(obj);
    obj["locStr1"].setLocaleText("", "val1", "locStr1 set value");
    expect(obj["locStr1"].getLocaleText(""), "locStr1 get value").toBe("val1");

    expect(obj["locStrName"], "locStrName exists").toBeTruthy();
    expect(obj["locStrName"].owner, "locStrName owner is correct").toBe(obj);
    obj["locStrName"].setLocaleText("", "val2", "locStrName set value");
    expect(obj["locStrName"].getLocaleText(""), "locStrName get value").toBe("val2");
    expect(obj.str2, "str2 get value").toBe("val2");

    expect(obj["locStr3"], "locStr3 exists").toBeTruthy();
    expect(obj["locStr3"].owner, "locStr3 owner is correct").toBe(obj);
    expect(obj.str3, "get default value from localizable strings").toBe("Complete");
    obj["locStr3"].setLocaleText("", "val3", "locStr3 set value");
    expect(obj["locStr3"].getLocaleText(""), "locStr3 get value").toBe("val3");
    expect(obj.str3, "str3 get value").toBe("val3");
    obj.locale = "";
  });
  test("Check Declared @property localizable string defaultStr", () => {
    const obj = new TestDeclaredProps();
    expect(obj["locStr3"], "locStr3 exists").toBeTruthy();
    expect(obj["locStr3"].owner, "locStr3 owner is correct").toBe(obj);
    expect(obj["locStr3"].renderedHtml, "get renderedHtml for loc string from default string").toBe("Complete");
    obj["locStr3"].setLocaleText("", "val3", "locStr3 set value");
    expect(obj["locStr3"].renderedHtml, "get renderedHtml for loc string from changed default string").toBe("val3");
    obj.locale = "";
  });
  test("TextValidator, serialize allowDigits property", () => {
    const validator = new TextValidator();
    expect(validator.toJSON(), "validator is empty").toEqual({});
    validator.allowDigits = false;
    expect(validator.toJSON(), "allowDigits is false").toEqual({ allowDigits: false });
    validator.allowDigits = true;
    expect(validator.toJSON(), "validator is empty again").toEqual({});
    validator.minLength = 1;
    validator.maxLength = 10;
    expect(validator.toJSON(), "minLength and maxLenght are not null").toEqual({ minLength: 1, maxLength: 10 });
  });
  test("Change question isRequired default value", () => {
    expect(new Question("q1").isRequired, "It is false by defult").toBe(false);
    Serializer.findProperty("question", "isRequired").defaultValue = true;
    expect(new Question("q1").isRequired, "It is true now").toBe(true);
    Serializer.findProperty("question", "isRequired").defaultValue = undefined;
    expect(new Question("q1").isRequired, "It is false again").toBe(false);
  });
  test("Change question readOnly default value", () => {
    expect(new Question("q1").readOnly, "It is false by defult").toBe(false);
    Serializer.findProperty("question", "readOnly").defaultValue = true;
    expect(new Question("q1").readOnly, "It is true now").toBe(true);
    expect(new Question("q1").toJSON(), "no readOnly attribute in JSON, #1").toEqual({ name: "q1" });
    Serializer.findProperty("question", "readOnly").defaultValue = undefined;
    expect(new Question("q1").readOnly, "It is false again").toBe(false);
    expect(new Question("q1").toJSON(), "no readOnly attribute in JSON, #2").toEqual({ name: "q1" });
  });
  test("Load localizable @property", () => {
    Serializer.addClass("new_declared_props", [{
      name: "str1",
      serializationProperty: "locStr1",
    }, {
      name: "strProp",
      serializationProperty: "locStrProp"
    }], () => new TestDeclaredProps(), "car");
    const obj = new TestDeclaredProps();
    obj.fromJSON({
      str1: {
        "da": "str1 da",
        "default": "str1 en"
      },
      strProp: {
        "da": "strProp da",
        "default": "strProp en"
      }
    });
    expect(obj.str1, "default string").toBe("str1 en");
    expect(obj.strProp, "default string").toBe("strProp en");
    expect(obj["locStr1"].renderedHtml, "default html string").toBe("str1 en");
    obj.locale = "da";
    expect(obj.str1, "da string").toBe("str1 da");
    expect(obj.strProp, "da string").toBe("strProp da");
    expect(obj["locStr1"].renderedHtml, "da html string").toBe("str1 da");
    Serializer.removeClass("new_declared_props");
  });
  test("Load localizable @property with undefined creator", () => {
    Serializer.addClass("new_declared_props", [{
      name: "str1",
      serializationProperty: "locStr1",
    }, {
      name: "strProp",
      serializationProperty: "locStrProp"
    }], undefined, "car");
    const obj = new TestDeclaredProps();
    obj.fromJSON({
      str1: {
        "da": "str1 da",
        "default": "str1 en"
      },
      strProp: {
        "da": "strProp da",
        "default": "strProp en"
      }
    });
    expect(obj.str1, "default string").toBe("str1 en");
    expect(obj.strProp, "default string").toBe("strProp en");
    expect(obj["locStr1"].renderedHtml, "default html string").toBe("str1 en");
    obj.locale = "da";
    expect(obj.str1, "da string").toBe("str1 da");
    expect(obj.strProp, "da string").toBe("strProp da");
    expect(obj["locStr1"].renderedHtml, "da html string").toBe("str1 da");
    Serializer.removeClass("new_declared_props");
  });
  test("Get default value for custom localizable @property from global localized strings", () => {
    Serializer.addProperty("car", {
      name: "strWithDefaultValue",
      serializationProperty: "locStrWithDefaultValue",
    });
    const obj = new Car();
    expect(obj["strWithDefaultValue"], "It is empty by default").toBeFalsy();
    englishStrings["strWithDefaultValue"] = "default value";
    expect(obj["strWithDefaultValue"], "get value from localization strings").toBe("default value");
    delete englishStrings["strWithDefaultValue"];
    Serializer.removeProperty("car", "strWithDefaultValue");
  });

  test("override defaultValue of @property", () => {
    let settings = {
      defaultNumverValue: 5
    };
    class TestDeclaredProps extends Base {
      getType() {
        return "new_declared_props";
      }
    @property({ getDefaultValue: () => { return settings.defaultNumverValue; } }) numberProp: number;
    }

    settings.defaultNumverValue = 10;
    const obj = new TestDeclaredProps();
    expect(obj.numberProp).toBe(10);
  });

  test("Creator custom ItemValue class, and a property an array of custom ItemValue + default value ", () => {
    Serializer.addClass("coloritemvalue", [
      { name: "text", visible: false },
      { name: "color", type: "color" }],
    null, "itemvalue");
    Serializer.addProperty("car", {
      name: "colors",
      default: [{ value: "A1", color: "#ff0000" }, { value: "A2", color: "#00ff00" }],
      className: "coloritemvalue", type: "coloritemvalue[]"
    });

    const car: any = new Car();
    expect(car.colors.length, "There are two colors by default").toBe(2);
    expect(car.colors[0].value, "value set correctly #1").toBe("A1");
    expect(car.colors[1].color, "color set correctly #2").toBe("#00ff00");
    expect(car.toJSON(), "toJSON. It should be empty #3").toEqual({});
    car.colors.splice(0, 1);
    const newItem = new ItemValue("A3", undefined, "coloritemvalue");
    newItem.color = "#ffffff";
    car.colors.push(newItem);
    expect(car.toJSON(), "toJSON #4").toEqual({ colors: [{ value: "A2", color: "#00ff00" }, { value: "A3", color: "#ffffff" }] });
    car.fromJSON({
      colors: [
        { value: "B1", color: "-ff0000" },
        { value: "B2", color: "-00ff00" },
        { value: "B3", color: "-ffffff" }]
    });
    expect(car.colors.length, "There are three colors loaded #5").toBe(3);
    expect(car.colors[0].value, "value set correctly #6").toBe("B1");
    expect(car.colors[2].color, "color set correctly #7").toBe("-ffffff");

    Serializer.removeProperty("car", "colors");
    Serializer.removeClass("coloritemvalue");
  });
  test("Add condition custom property", () => {
    const newProp = Serializer.addProperty("matrix", {
      name: "showHeaderIf:condition", category: "logic",
      onExecuteExpression: (obj: Base, res: any) => { (<any>obj).showHeader = res === true; }
    });
    expect(newProp.onExecuteExpression, "onExecuteExpression function is set").toBeTruthy();
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrix",
          name: "q1",
          rows: [1, 2, 3],
          columns: [1, 2, 3]
        }
      ]
    });
    const matrix = <QuestionMatrixModel>survey.getQuestionByName("q1");
    expect(matrix.showHeader, "Header is visible").toBe(true);
    matrix.showHeaderIf = "{val1} = 1";
    expect(matrix.showHeader, "Header is invisible #1").toBe(false);
    survey.setValue("val1", 2);
    expect(matrix.showHeader, "Header is invisible #2").toBe(false);
    survey.setValue("val1", 1);
    expect(matrix.showHeader, "Header is visible #3").toBe(true);
    survey.setValue("val1", 3);
    expect(matrix.showHeader, "Header is invisible #4").toBe(false);
    Serializer.removeProperty("matrix", "showHeaderIf");
  });
  test("Add condition custom property into survey", () => {
    const newProp = Serializer.addProperty("survey", {
      name: "showTitleIf:condition", category: "logic",
      onExecuteExpression: (obj: Base, res: any) => { (<any>obj).showTitle = res === true; }
    });
    const survey = new SurveyModel({
      showTitleIf: "{q1} = 1",
      elements: [
        {
          type: "text",
          name: "q1"
        }
      ]
    });
    expect(survey.showTitle, "It is false by default").toBe(false);
    survey.setValue("q1", 1);
    expect(survey.showTitle, "It is shown").toBe(true);
    survey.setValue("q1", 2);
    expect(survey.showTitle, "It is hidden again").toBe(false);
    Serializer.removeProperty("survey", "showTitleIf");
  });
  test("base.isDescendantOf", () => {
    const big = new BigCar();
    const dealer = <Dealer>Serializer.createClass("customdealer");
    expect(big.isDescendantOf("car"), "big->car").toBe(true);
    expect(big.isDescendantOf("big"), "big->big").toBe(true);
    expect(big.isDescendantOf("dealer"), "big->dealer").toBe(false);
    expect(dealer.isDescendantOf("customdealer"), "customdealer->customdealer").toBe(true);
    expect(dealer.isDescendantOf("dealer"), "customdealer->dealer").toBe(true);
    expect(dealer.isDescendantOf("car"), "customdealer->car").toBe(false);
  });
  test("Add custom calculatedValues property into survey, isArray attribute", () => {
    const prop = Serializer.addProperty("survey", {
      name: "customFunctions:calculatedvalues",
      className: "calculatedvalue",
      isArray: true
    });
    expect(prop.isArray, "Custom property is array").toBe(true);
    const survey = new SurveyModel();
    let funcs = <Array<CalculatedValue>>survey.customFunctions;
    expect(funcs.length, "It is false by default").toBe(0);
    const func = new CalculatedValue("func1", "testFunc");
    funcs.push(func);
    expect(funcs.length, "It is false by default").toBe(1);
    const json = survey.toJSON();
    const expectedJson = { customFunctions: [{ name: "func1", expression: "testFunc" }] };
    expect(json, "Serialized successful").toEqual(expectedJson);
    const survey2 = new SurveyModel();
    survey2.fromJSON(json);
    funcs = <Array<CalculatedValue>>survey2.customFunctions;
    expect(funcs.length, "Deserialized one item").toBe(1);
    expect(funcs[0].name, "Deserialized item name").toBe("func1");
    expect(funcs[0].expression, "Deserialized item expression").toBe("testFunc");
    expect(funcs[0].getType(), "Deserialized item has correct type").toBe("calculatedvalue");
    Serializer.removeProperty("survey", "customFunctions");
  });
  test("Store column title in json if it equals to name, but it was set manually", () => {
    const matrix = new QuestionMatrixDynamicModel("q1");
    const column = matrix.addColumn("col1");
    expect(matrix.toJSON(), "title is empty").toEqual({ name: "q1", columns: [{ name: "col1" }] });
    column.title = "Col1";
    expect(matrix.toJSON(), "title is not equal to name").toEqual({ name: "q1", columns: [{ name: "col1", title: "Col1" }] });
    column.title = "";
    expect(matrix.toJSON(), "title is empty, #2").toEqual({ name: "q1", columns: [{ name: "col1" }] });
    column.title = "col1";
    expect(matrix.toJSON(), "title is equal to name").toEqual({ name: "q1", columns: [{ name: "col1", title: "col1" }] });
  });
  test("Store question title in json if it equals to name, but it was set manually", () => {
    const question = new Question("q1");
    expect(question.toJSON(), "title is empty").toEqual({ name: "q1" });
    question.title = "Q1";
    expect(question.toJSON(), "title is not equal to name").toEqual({ name: "q1", title: "Q1" });
    question.title = "";
    expect(question.toJSON(), "title is empty, #2").toEqual({ name: "q1" });
    question.title = "q1";
    expect(question.toJSON(), "title is equal to name").toEqual({ name: "q1", title: "q1" });
  });
  test("One property - array to not array", () => {
    var dealer = new Dealer();
    dealer.name = "4";
    new JsonObject().toObject({ name: ["small"] }, dealer);
    expect(dealer.name, "deserialize property for different types").toBe("4");
  });
  test("Find out are properties addingin in addClass are custom or not", () => {
    Serializer.addClass("testcar", ["name"]);
    expect(Serializer.findProperty("testcar", "name").isCustom, "testcar properties are custom").toBe(true);
    expect(Serializer.findProperty("car", "name").isCustom, "car properties are not custom").toBe(false);
  });
  test("Custom survey serialization, onSerializingProperty", () => {
    const mapping: any = {
      base: { elements: "Questions", visible: { name: "IsHidden", converter: (obj: Base, value: any): any => { return !value; } } },
      question: { choices: "AnswerOptions" },
      survey: { title: "Name", pages: "sections" }
    };
    const getMappedObj = function (type: string, name: string): string {
      const typeMap = mapping[type];
      return !!typeMap ? typeMap[name] : undefined;
    };
    Serializer.onSerializingProperty = (obj: Base, prop: JsonObjectProperty, value: any, json: any): boolean => {
      let typesList = new Array<string>();
      typesList.push(obj.getType());
      if (obj.isDescendantOf("question")) {
        typesList.push("question");
      }
      typesList.push("base");

      for (var i = 0; i < typesList.length; i++) {
        let mapObj = <any>getMappedObj(typesList[i], prop.name);
        if (!mapObj) continue;
        const name = typeof mapObj === "string" ? mapObj : mapObj.name;
        if (typeof mapObj !== "string" && mapObj.converter) {
          value = mapObj.converter(obj, value);
        }
        json[name] = value;
        return true;
      }
      return false;
    };
    const checkJSON = function (origionalJSON: any, expectedJSON: any, attempt: string) {
      const survey = new SurveyModel(origionalJSON);
      expect(survey.toJSON(), "Failed attempt: " + attempt).toEqual(expectedJSON);
    };
    checkJSON({ title: "Your Questionnaire" }, { Name: "Your Questionnaire" }, "survey title => survey Name");
    checkJSON({ pages: [{ name: "page1" }] }, { sections: [{ name: "page1" }] }, "survey pages => survey sections");
    checkJSON(
      { pages: [{ name: "page1", elements: [{ type: "text", name: "q1" }] }] },
      { sections: [{ name: "page1", Questions: [{ type: "text", name: "q1" }] }] }, "page elements => page Questions");
    checkJSON(
      { pages: [{ name: "page1", elements: [{ type: "checkbox", name: "q1", choices: [1, 2] }] }] },
      { sections: [{ name: "page1", Questions: [{ type: "checkbox", name: "q1", AnswerOptions: [1, 2] }] }] }, "choices => page AnswerOptions");
    checkJSON(
      { pages: [{ name: "page1", elements: [{ type: "text", name: "q1", visible: false }] }] },
      { sections: [{ name: "page1", Questions: [{ type: "text", name: "q1", IsHidden: true }] }] }, "visible => isHidden (opposite)");
    Serializer.onSerializingProperty = undefined;
  });
  test("return correct uniquePropertyName", () => {
    const rowsMatrixDropdownProp = Serializer.findProperty("matrixdropdown", "rows");
    expect(rowsMatrixDropdownProp.uniquePropertyName, "matrixdropdown.rows").toBe("value");
    const rowsMatrixProp = Serializer.findProperty("matrix", "rows");
    expect(rowsMatrixProp.uniquePropertyName, "matrix.rows").toBe("value");
    const columnsMatrixProp = Serializer.findProperty("matrix", "columns");
    expect(columnsMatrixProp.uniquePropertyName, "matrix.columns").toBe("value");
  });
  test("default value inheritance", () => {
    const checkboxProp = Serializer.findProperty("checkbox", "itemComponent");
    const rankingProp = Serializer.findProperty("ranking", "itemComponent");
    expect(checkboxProp.defaultValue, "survey-checkbox-item default").toBe("survey-checkbox-item");
    expect(rankingProp.defaultValue, "ranking default is empty").toBe("sv-ranking-item");
  });
  test("Do not load choices and rows without value", () => {
    const q = new QuestionCheckboxModel("q1");
    q.fromJSON({
      name: "q2",
      choices: [1, { value: 2 }, { text: "abc" }]
    });
    expect(q.choices.length).toBe(3);
    expect(q.choices[0].value, "First choice").toBe(1);
    expect(q.choices[1].value, "Second choice").toBe(2);
    expect(q.choices[2].value, "Third choice").toBe("abc");
  });
  test("QuestionMatrixModel and commentText property, Bug#5562", () => {
    const q = new QuestionMatrixModel("q1");
    const prop = Serializer.findProperty(q.getType(), "commentText");
    expect(prop, "Property is here").toBeTruthy();
    expect(prop.isVisible("row", q), "commentText is invisible by default").toBe(false);
    q.showCommentArea = true;
    expect(prop.isVisible("row", q), "commentText is visible now").toBe(true);
    const survey = new SurveyModel({
      elements: [{ type: "matrix", name: "q1", commentText: "comment_text" }]
    });
    expect(survey.getQuestionByName("q1").commentText, "Loaded correctly").toBe("comment_text");
  });
  test("QuestionMatrixModel and commentPlaceholder property, Bug#5569", () => {
    const q = new QuestionMatrixModel("q1");
    const prop = Serializer.findProperty(q.getType(), "commentPlaceholder");
    expect(prop, "Property is here").toBeTruthy();
    expect(prop.isVisible("row", q), "commentPlaceholder is invisible by default").toBe(false);
    q.showCommentArea = true;
    expect(prop.isVisible("row", q), "commentPlaceholder is visible now").toBe(true);
    const survey = new SurveyModel({
      elements: [{ type: "matrix", name: "q1", commentPlaceholder: "comment_text" }]
    });
    expect(survey.getQuestionByName("q1").commentPlaceholder, "Loaded correctly").toBe("comment_text");
  });
  test("Add defaultFunc attribute support, Bug#5615", () => {
    const obj = new DefaultValueClassObj();
    expect(obj.prop1, "The default value is 5").toBe(5);
    defaultValueForProp1 = 7;
    expect(obj.prop1, "The default value is 7 now").toBe(7);
  });
  test("QuestionHtmlModel", () => {
    let html = new QuestionHtmlModel("q1");
    expect(html.renderAs, "default is default").toBe("default");
    Serializer.addProperty("html", { name: "renderAs", default: "auto", choices: ["auto", "standard", "image"] });
    html = new QuestionHtmlModel("q1");
    expect(html.renderAs, "default is auto").toBe("auto");
    Serializer.removeProperty("html", "renderAs");
  });
  test("Ignore type for typed array elements", () => {
    const survey = new SurveyModel({
      "completedHtmlOnCondition": [{
        "type": "runexpression",
        "expression": "{question1} = 'item1'",
        "html": "custom text"
      }]
    });
    const htmls = survey.completedHtmlOnCondition;
    expect(htmls.length, "completedHtmlOnCondition is loaded").toBe(1);
    expect(htmls[0].getType(), "It has corrected type").toBe("htmlconditionitem");
  });
  test("ImageItemValue get imageLink property", () => {
    const prop = new ImageItemValue("val1").getPropertyByName("imageLink");
    expect(prop, "property is return correctly").toBeTruthy();
    expect(new ImageItemValue("val1").locImageLink.disableLocalization, "image link is localizable").toBe(false);
    prop.isLocalizable = false;
    expect(new ImageItemValue("val1").locImageLink.disableLocalization, "image link is not localizable").toBe(true);
    prop.isLocalizable = true;
  });
  test("overridingProperty test", () => {
    expect(Serializer.findProperty("question", "visible").overridingProperty, "visible property check").toBe("visibleIf");
    expect(Serializer.findProperty("question", "readOnly").overridingProperty, "readOnly property check").toBe("enableIf");
    expect(Serializer.findProperty("question", "isRequired").overridingProperty, "isRequired property check").toBe("requiredIf");
  });
  test("multipletextitem, name property should be required and unique", () => {
    const prop = Serializer.findProperty("multipletextitem", "name");
    expect(prop.isRequired, "name property is required").toBe(true);
    expect(prop.isUnique, "name property is unique").toBe(true);
  });
  test("load matrix column, visible property", () => {
    const matrix = new QuestionMatrixDynamicModel("q1");
    const column = matrix.addColumn("col1");
    expect(column.visible, "It is visible by default").toBe(true);
    column.fromJSON({ title: "column1", visible: false });
    expect(column.title, "set column title correctly").toBe("column1");
    expect(column.visible, "column.visible is false").toBe(false);
  });
  test("defaultValue for matrix rowTitleWidth and columnMinWidth properties", () => {
    Serializer.findProperty("matrix", "rowTitleWidth").defaultValue = "110px";
    Serializer.findProperty("matrix", "columnMinWidth").defaultValue = "220px";
    const matrix = new QuestionMatrixModel("q1");
    expect(matrix.rowTitleWidth, "rowTitleWidth").toBe("110px");
    expect(matrix.columnMinWidth, "columnMinWidth").toBe("220px");
    Serializer.findProperty("matrix", "rowTitleWidth").defaultValue = undefined;
    Serializer.findProperty("matrix", "columnMinWidth").defaultValue = undefined;
  });

  test("Check that .toJSON returns clean structure for all question types", () => {
    const name = "q";
    const etalon = { name };
    const classes = Serializer["classes"];

    for (const prop in classes) {
      const cls = classes[prop];
      const qModel: any = Serializer.createClass(cls.name);
      if (!!qModel) {
        qModel.name = name;
        if (qModel.isQuestion && qModel.getType() === cls.name) {
          expect(qModel.toJSON(), `JSON for ${cls.name} is clean`).toEqual(etalon);
        }
      }
    }
  });
  test("Add a quesition into page elements array", () => {
    const prop = Serializer.findProperty("page", "elements");
    expect(prop.isArray, "Elements is an array").toBe(true);
    const survey = new SurveyModel({
      pages: [
        {
          elements: { type: "text", name: "q1" }
        }
      ]
    });
    expect(survey.pages.length, "There is one page").toBe(1);
    expect(survey.pages[0].elements.length, "There is one element in the page").toBe(1);
    expect(survey.pages[0].elements[0].name, "Element has a correct name").toBe("q1");
    expect(survey.jsonErrors.length, "There is a JSON error").toBe(1);
    expect((<any>survey.jsonErrors[0]).propertyName, "Correct property name").toBe("elements");
  });
  test("Add a quesition into survey questions array", () => {
    const prop = Serializer.findProperty("survey", "elements");
    expect(prop.isArray, "Elements is an array").toBe(true);
    const survey = new SurveyModel({
      questions: { type: "text", name: "q1" }
    });
    expect(survey.pages.length, "There is one page").toBe(1);
    expect(survey.pages[0].elements.length, "There is one element in the page").toBe(1);
    expect(survey.pages[0].elements[0].name, "Element has a correct name").toBe("q1");
    expect(survey.jsonErrors.length, "There is a JSON error").toBe(1);
    expect((<any>survey.jsonErrors[0]).propertyName, "Correct property name").toBe("questions");
  });
  test("Add a required property into survey model & check the json error, Bug#10811", () => {
    Serializer.addProperty("survey", "!version");
    const props = Serializer.findClass("survey").getRequiredProperties();
    expect(props.length, "there is one required property").toBe(1);
    expect(props[0].name, "the required property is version").toBe("version");
    const survey = new SurveyModel({
    });
    expect(survey.jsonErrors.length, "There is a JSON error").toBe(1);
    expect((<any>survey.jsonErrors[0]).propertyName, "Correct property name").toBe("version");
    Serializer.removeProperty("survey", "version");
  });
  test("Add a page into survey pages array", () => {
    const prop = Serializer.findProperty("survey", "pages");
    expect(prop.isArray, "Elements is an array").toBe(true);
    const survey = new SurveyModel({
      pages: { questions: { type: "text", name: "q1" } }
    });
    expect(survey.pages.length, "There is one page").toBe(1);
    expect(survey.pages[0].elements.length, "There is one element in the page").toBe(1);
    expect(survey.pages[0].elements[0].name, "Element has a correct name").toBe("q1");
    expect(survey.jsonErrors.length, "There are JSONs error").toBe(2);
    expect((<any>survey.jsonErrors[0]).propertyName, "Correct property name #1").toBe("pages");
    expect((<any>survey.jsonErrors[1]).propertyName, "Correct property name #2").toBe("questions");
  });
  test("selectbase colCount property default value", () => {
    const q = new QuestionCheckboxModel("q");
    expect(q.colCount, "Default value is 1").toBe(1);
    const prop = Serializer.findProperty("checkboxbase", "colCount");
    const defaultVal = prop.defaultValue;
    prop.defaultValue = 0;
    expect(q.colCount, "Default value is 0").toBe(0);
    prop.defaultValue = 2;
    expect(q.colCount, "Default value is 2").toBe(2);
    prop.defaultValue = defaultVal;
    expect(q.colCount, "Default value is 1 again").toBe(1);
  });
  test("Validated property values", () => {
    const survey = new SurveyModel();
    survey.fromJSON({
      clearInvisibleValues: "abc",
      elements: [
        { type: "text", name: "q1", textUpdateMode: "edf" }
      ]
    }, { validatePropertyValues: true });
    expect(survey.getAllQuestions().length, "We have one question loaded").toBe(1);
    expect(survey.jsonErrors.length, "There are two errors").toBe(2);
    expect(survey.jsonErrors[0].message, "errors[0].message").toBe("The property value: 'abc' is incorrect for property 'clearInvisibleValues'.");
    expect(survey.jsonErrors[0].element.getType(), "errors[0].element").toBe("survey");
    expect(survey.jsonErrors[1].message, "errors[1].message").toBe("The property value: 'edf' is incorrect for property 'textUpdateMode'.");
    expect(survey.jsonErrors[1].element.getType(), "errors[1].element").toBe("text");
  });
  test("Validated property values & get choices by obj, Bug#10818", () => {
    Serializer.addProperty("question", { name: "prop1", choices: (obj: Base) => {
      return obj.getType() === "text" ? [1, 2, 3] : [4, 5, 6];
    } });
    const survey = new SurveyModel();
    survey.fromJSON({
      elements: [
        { type: "text", name: "q1", prop1: 2 },
        { type: "checkbox", name: "q2", prop1: 5 }
      ]
    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There are no errors").toBeNull();
    Serializer.removeProperty("question", "prop1");
  });
  test("Validated property values & get choices by obj vs callback function, Bug#10845", () => {
    Serializer.addProperty("question", { name: "prop1", choices: (obj: Base, choicesCallback: (choices: any) => void) => {
      if (obj.getType() === "text") {
        choicesCallback([1, 2, 3]);
      } else {
        choicesCallback([4, 5, 6]);
      }
    } });
    const survey = new SurveyModel();
    survey.fromJSON({
      elements: [
        { type: "text", name: "q1", prop1: 2 },
        { type: "checkbox", name: "q2", prop1: 5 }
      ]
    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There are no errors").toBeNull();
    Serializer.removeProperty("question", "prop1");
  });
  test("Validated property values with boolean property type, Bug#10759", () => {
    const survey = new SurveyModel();
    survey.fromJSON({
      showQuestionNumbers: true

    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There is no errors, #1").toBeNull();
    survey.fromJSON({
      showQuestionNumbers: false

    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There is no errors, #2").toBeNull();
    survey.fromJSON({
      showQuestionNumbers: "abc"

    }, { validatePropertyValues: true });
    expect(survey.jsonErrors.length, "There is one error, #3").toBe(1);
    survey.fromJSON({
      showQuestionNumbers: "recursive"

    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There is no errors, #4").toBeNull();
  });
  test("Validated property values where choices values are objects, Bug#10773", () => {
    Serializer.addProperty("survey", { name: "prop1", choices: [
      { value: { point: 1, color: "red" } },
      { value: { point: 1, color: "blue" } },
      { value: { point: 2, color: "green" } },
    ] });
    const survey = new SurveyModel();
    survey.fromJSON({
      prop1: { }

    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There is no errors, #1").toBeNull();
    Serializer.removeProperty("survey", "prop1");
  });
  test("Validated property values where choices values are objects vs {value, text}, Bug#10813", () => {
    Serializer.addProperty("survey", { name: "prop1", choices: [
      { value: 1, text: "red" },
      { value: 2, text: "blue" },
      { value: 3, text: "green" },
    ] });
    const survey = new SurveyModel();
    survey.fromJSON({
      prop1: 2

    }, { validatePropertyValues: true });
    expect(survey.jsonErrors, "There is no errors, #1").toBeNull();
    Serializer.removeProperty("survey", "prop1");
  });
  test("getRequiredProperties", () => {
    let requiedValues = Serializer.getRequiredProperties("text");
    expect(requiedValues, "required #1").toEqual(["name"]);
    Serializer.findProperty("question", "title").isRequired = true;
    requiedValues = Serializer.getRequiredProperties("text");
    expect(requiedValues, "required #2").toEqual(["name", "title"]);
    Serializer.findProperty("question", "title").isRequired = false;
    requiedValues = Serializer.getRequiredProperties("text");
    expect(requiedValues, "required #3").toEqual(["name"]);
  });
  test("allowEmpty attribute of a custom localizable property, #12625", () => {
    Serializer.addProperty("question", { name: "prop1", isLocalizable: true, default: "Default text" });
    Serializer.addProperty("question", { name: "prop2", isLocalizable: true, default: "Default text", allowEmpty: true });
    try {
      expect(Serializer.findProperty("question", "prop1").allowEmpty, "prop1.allowEmpty").toBeFalsy();
      expect(Serializer.findProperty("text", "prop2").allowEmpty, "prop2.allowEmpty").toBe(true);
      const question = new Question("q1");
      expect(question["prop2"], "prop2 is not set").toBe("Default text");
      question["prop1"] = "";
      question["prop2"] = "";
      expect(question["prop1"], "prop1 is empty").toBe("Default text");
      expect(question["prop2"], "prop2 is empty").toBe("");
      expect(question.toJSON(), "only prop2 is stored").toEqual({ name: "q1", prop2: "" });
      question.resetPropertyValue("prop2");
      expect(question["prop2"], "prop2 is reset").toBe("Default text");
    } finally {
      Serializer.removeProperty("question", "prop1");
      Serializer.removeProperty("question", "prop2");
    }
  });
  test("allowEmpty attribute can be changed for an existing property, #12625", () => {
    const prop = Serializer.findProperty("survey", "completeText");
    expect(new SurveyModel({ completeText: "" }).completeText, "default behavior").toBe("Complete");
    prop.allowEmpty = true;
    try {
      const survey = new SurveyModel({ completeText: "" });
      expect(survey.completeText, "allowEmpty is true").toBe("");
      expect(survey.toJSON(), "allowEmpty is true, JSON").toEqual({ completeText: "" });
    } finally {
      prop.allowEmpty = undefined;
    }
  });
  test("Placeholders, empty state messages and survey HTML texts allow an empty string", () => {
    const check = (type: string, names: Array<string>) => {
      names.forEach(name => {
        const obj = type === "survey" ? new SurveyModel() : Serializer.createClass(type);
        expect(obj[name], type + "." + name + " has the default text").toBeTruthy();
        obj[name] = "";
        expect(obj[name], type + "." + name + " is empty").toBe("");
      });
    };
    check("survey", ["completedHtml", "completedBeforeHtml", "loadingHtml", "emptySurveyText"]);
    check("dropdown", ["placeholder"]);
    check("tagbox", ["placeholder"]);
    check("rating", ["placeholder"]);
    check("buttongroup", ["placeholder"]);
    check("matrixdropdown", ["placeholder"]);
    check("matrixdynamic", ["placeholder", "noRowsText"]);
    check("paneldynamic", ["noEntriesText"]);
    check("ranking", ["selectToRankEmptyRankedAreaText", "selectToRankEmptyUnrankedAreaText"]);
    check("signaturepad", ["placeholder", "placeholderReadOnly"]);
    check("file", ["fileOrPhotoPlaceholder", "photoPlaceholder", "filePlaceholder"]);
  });
  test("Create localizable property with default value", () => {
    Serializer.addProperty("question", { name: "customProp:text", isLocalizable: true, default: "Question text" });
    Serializer.addProperty("page", { name: "customProp:text", isLocalizable: true, default: "Page text" });
    const question = new Question("q1");
    const page = new PageModel("page1");
    expect(question["customProp"], "Question prop #1").toBe("Question text");
    expect(page["customProp"], "Page prop #1").toBe("Page text");
    expect(question.getPropertyValue("customProp"), "Question getPropertyValue #1").toBe("Question text");
    expect(page.getPropertyValue("customProp"), "Page getPropertyValue #1").toBe("Page text");

    question["customProp"] = "Set question val";
    page["customProp"] = "Set page val";
    expect(question["customProp"], "Question prop #2").toBe("Set question val");
    expect(page["customProp"], "Page prop #2").toBe("Set page val");
    expect(question.getPropertyValue("customProp"), "Question getPropertyValue #2").toBe("Set question val");
    expect(page.getPropertyValue("customProp"), "Page getPropertyValue #2").toBe("Set page val");

    question.resetPropertyValue("customProp");
    page.resetPropertyValue("customProp");
    expect(question["customProp"], "Question prop #3").toBe("Question text");
    expect(page["customProp"], "Page prop #3").toBe("Page text");
    expect(question.getPropertyValue("customProp"), "Question getPropertyValue #3").toBe("Question text");
    expect(page.getPropertyValue("customProp"), "Page getPropertyValue #3").toBe("Page text");

    Serializer.removeProperty("question", "customProp");
    Serializer.removeProperty("page", "customProp");
  });
  test("Check existing pos", () => {
    Serializer.addProperty("question", { name: "testProperty", default: { someProperty: "default" } });
    const question = new QuestionTextModel("q1");
    question.fromJSON({ pos: { start: 1, end: 5 }, type: "text", name: "question1", testProperty: { someProperty: "bbb", pos: { start: 10, end: 15 } } });
    const json = question.toJSON();
    expect(json, "no pos in json").toEqual({ name: "question1", testProperty: { someProperty: "bbb" } });
    Serializer.removeProperty("question", "testProperty");
  });
  test("Versions in property", () => {
    const prop = Serializer.addProperty("question", { name: "testProperty", version: "1.9.127" });
    expect(prop.version, "version is set correclty").toBe("1.9.127");
    expect(prop.isAvailableInVersion("1.9.5"), "#1").toBe(false);
    expect(prop.isAvailableInVersion("1.9.200"), "#2").toBe(true);
    expect(prop.isAvailableInVersion("2"), "#3").toBe(true);
    expect(prop.isAvailableInVersion("1"), "#4").toBe(false);
    expect(prop.isAvailableInVersion("1.9.127"), "#5").toBe(true);
    expect(prop.isAvailableInVersion("1.9.126"), "#6").toBe(false);
    expect(prop.isAvailableInVersion("1.9.128"), "#7").toBe(true);
    expect(prop.isAvailableInVersion(""), "#8").toBe(true);
    Serializer.removeProperty("question", "testProperty");
  });
  test("Versions in new property serialization", () => {
    Serializer.addProperty("question", { name: "testProperty", version: "1.9.127" });
    const question = new QuestionTextModel("q1");
    question.testProperty = "abc";
    expect(question.toJSON(), "#1").toEqual({ name: "q1", testProperty: "abc" });
    expect(question.toJSON({ version: "1.9.127" }), "#2").toEqual({ name: "q1", testProperty: "abc" });
    expect(question.toJSON({ version: "1.9.126" }), "#3").toEqual({ name: "q1" });
    Serializer.removeProperty("question", "testProperty");
  });
  test("Versions & alternative name", () => {
    const prop = Serializer.addProperty("question", { name: "testProperty", version: "1.9.127", alternativeName: "testProp" });

    expect(prop.isAvailableInVersion("1.9.5"), "isAvailableInVersion: #1").toBe(true);
    expect(prop.isAvailableInVersion("1.9.200"), "isAvailableInVersion: #2").toBe(true);
    expect(prop.isAvailableInVersion(""), "isAvailableInVersion: #3").toBe(true);
    expect(prop.getSerializedName("1.9.5"), "getSerializedName: #1").toBe("testProp");
    expect(prop.getSerializedName("1.9.200"), "getSerializedName: #2").toBe("testProperty");
    expect(prop.getSerializedName(""), "getSerializedName: #3").toBe("testProperty");

    const question = new QuestionTextModel("q1");
    question.testProperty = "abc";
    expect(question.toJSON(), "#1").toEqual({ name: "q1", testProperty: "abc" });
    expect(question.toJSON({ version: "1.9.127" }), "#2").toEqual({ name: "q1", testProperty: "abc" });
    expect(question.toJSON({ version: "1.9.128" }), "#3").toEqual({ name: "q1", testProperty: "abc" });
    expect(question.toJSON({ version: "1.9.126" }), "#4").toEqual({ name: "q1", testProp: "abc" });
    expect(question.toJSON({ version: "1" }), "#5").toEqual({ name: "q1", testProp: "abc" });
    Serializer.removeProperty("question", "testProperty");
  });
  test("Test showInMultipleColumns prop visibility", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "columns": [
            {
              "name": "Column1",
              "cellType": "checkbox",
              "showInMultipleColumns": true
            }
          ]
        }
      ]
    });
    const column = survey.getQuestionByName("matrix").columns[0];
    const prop = Serializer.findProperty("matrixdropdowncolumn", "showInMultipleColumns");
    expect(prop, "property is here").toBeTruthy();
    expect(prop.isVisible("", column), "column is visible").toBe(true);
  });
  test("displayName, empty string", () => {
    const prop1 = Serializer.addProperty("question", { name: "testProperty1", displayName: "" });
    const prop2 = Serializer.addProperty("question", { name: "testProperty2", displayName: undefined });
    const prop3 = Serializer.addProperty("question", { name: "testProperty3" });

    expect(prop1.displayName, "prop1").toBe("");
    expect(prop2.displayName, "prop2").toBe(undefined);
    expect(prop3.displayName, "prop3").toBe(undefined);

    Serializer.removeProperty("question", "testProperty1");
    Serializer.removeProperty("question", "testProperty2");
    Serializer.removeProperty("question", "testProperty3");
  });
  test("enableIf", () => {
    const prop1 = Serializer.addProperty("question", { name: "testProperty1", readOnly: true });
    const prop2 = Serializer.addProperty("question", { name: "testProperty2", enableIf: (obj) => { return obj.title === "abc"; } });
    const prop3 = Serializer.addProperty("question", { name: "testProperty3" });
    const prop4 = Serializer.addProperty("question", { name: "testProperty4", readOnly: true, enableIf: (obj) => { return true; } });

    const q = new Question("q1");

    expect(prop1.enableIf, "prop1.enableIf").toBeFalsy();
    expect(prop1.isEnable(null), "prop1 #1").toBe(false);
    expect(prop1.isEnable(q), "prop1 #2").toBe(false);

    expect(prop2.enableIf, "prop2.enableIf").toBeTruthy();
    expect(prop2.isEnable(null), "prop2 #1").toBe(true);
    expect(prop2.isEnable(q), "prop2 #2").toBe(false);
    q.title = "abc";
    expect(prop2.isEnable(q), "prop2 #3").toBe(true);

    expect(prop3.enableIf, "prop3.enableIf").toBeFalsy();
    expect(prop3.isEnable(null), "prop3 #1").toBe(true);
    expect(prop3.isEnable(q), "prop3 #2").toBe(true);

    expect(prop4.enableIf, "prop4.enableIf").toBeTruthy();
    expect(prop4.isEnable(null), "prop4 #1").toBe(false);
    expect(prop4.isEnable(q), "prop4 #2").toBe(false);

    Serializer.removeProperty("question", "testProperty1");
    Serializer.removeProperty("question", "testProperty2");
    Serializer.removeProperty("question", "testProperty3");
    Serializer.removeProperty("question", "testProperty4");
  });
  test("circular dependsOn, #8624", () => {
    const prop1 = Serializer.addProperty("question", { name: "testProperty1" });
    Serializer.addProperty("question", { name: "testProperty2", dependsOn: "testProperty1" });
    prop1.dependsOn = ["testProperty2"];

    const q: any = new Question("q1");
    q.fromJSON({
      testProperty1: "abc",
      testProperty2: "edf"
    });
    expect(q.testProperty1, "testProperty1 value").toBe("abc");
    expect(q.testProperty2, "testProperty2 value").toBe("edf");

    Serializer.removeProperty("question", "testProperty1");
    Serializer.removeProperty("question", "testProperty2");
  });
  test("Do fire JS unhandled exception on loading empty objects, Bug#8702", () => {
    const survey = new SurveyModel({
      pages: [
        {},
        {
          elements: [
            {},
            {
              type: "panel",
              name: "panel1",
              elements: [
                {},
                { type: "text", name: "q1" }
              ]
            },
            {
              type: "paneldynamic",
              name: "q2",
              templateElements: [
                {},
                { type: "text", name: "q3" }
              ]
            },
            {
              type: "matrixdynamic",
              name: "q4",
              columns: [
                {},
                { cellType: "text", name: "col1" },
                { name: "col2" }
              ],
              detailElements: [
                {},
                { type: "text", name: "q5" }
              ]
            }
          ]
        }
      ],
      triggers: [
        {},
        { expression: "abc" },
      ],
      calculatedValues: [
        {},
        { name: "abc" }
      ]
    });
    const q4 = survey.getQuestionByName("q4");
    const q5 = q4.detailPanel.getQuestionByName("q5");
    expect(q5, "#1").toBeTruthy();
  });
  test("circular dependsOn, #8885", () => {
    let onSetValueObjType = "";
    let onSettingValueObjType = "";
    let onGetValueObjType = "";
    Serializer.addProperty("question", { name: "prop1:boolean",
      onSetValue: (obj, val) => {
        onSetValueObjType = obj.getType();
        obj.setPropertyValue("prop1", val);
      },
      onSettingValue: (obj, val) => {
        onSettingValueObjType = obj.getType();
        return val;
      },
      onGetValue: (obj) => {
        onGetValueObjType = obj.getType();
        return obj.getPropertyValue("prop1");
      }
    });
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1", prop1: true },
        { type: "matrixdynamic", name: "q2", columns: [
          { cellType: "text", name: "col1", prop1: true },
          { cellType: "text", name: "col2" },
          { name: "col3", prop1: true },
        ] }
      ]
    });
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    expect(q1.prop1, "text question").toBe(true);
    expect(q2.columns[0].prop1, "columns[0]").toBe(true);
    expect(q2.columns[1].prop1, "columns[1]").toBe(false);
    expect(q2.columns[2].prop1, "columns[2]").toBe(true);
    expect(onSetValueObjType, "object is not a column in onSetValue").not.toBe(q2.columns[0].getType());
    expect(onSettingValueObjType, "object is not a column in onSettingValue").not.toBe(q2.columns[0].getType());
    expect(onGetValueObjType, "object is not a column in onGetValueObjType").not.toBe(q2.columns[0].getType());
    Serializer.removeProperty("question", "prop1");
  });
  test("Add availableInMatrixColumn attribute", () => {
    const prop1 = Serializer.addProperty("question", { name: "prop1", availableInMatrixColumn: true });
    const prop2 = Serializer.addProperty("question", { name: "prop2", availableInMatrixColumn: false });
    const prop3 = Serializer.addProperty("question", { name: "prop3" });

    expect(prop1.availableInMatrixColumn, "prop1").toBe(true);
    expect(prop2.availableInMatrixColumn, "prop2").toBeUndefined();
    expect(prop3.availableInMatrixColumn, "prop3").toBeUndefined();

    Serializer.removeProperty("question", "prop1");
    Serializer.removeProperty("question", "prop2");
    Serializer.removeProperty("question", "prop3");
  });
  test("Add defaultFunc attribute based on another property & obj parameter, Bug#9108", () => {
    Serializer.addProperty("question", { name: "secondName", defaultFunc: (obj: any) => { return obj.name + "_second"; } });
    const obj: any = new QuestionTextModel("q1");
    expect(obj.secondName, "secondName #1").toBe("q1_second");
    obj.name = "q2";
    expect(obj.secondName, "secondName #2").toBe("q2_second");
    expect(obj.toJSON(), "toJSON #1").toEqual({ name: "q2" });

    obj.secondName = "q3_s";
    expect(obj.secondName, "secondName #3").toBe("q3_s");
    expect(obj.toJSON(), "toJSON #2").toEqual({ name: "q2", secondName: "q3_s" });

    obj.resetPropertyValue("secondName");
    expect(obj.secondName, "secondName #4").toBe("q2_second");
    expect(obj.toJSON(), "toJSON #3").toEqual({ name: "q2" });

    Serializer.removeProperty("question", "secondName");
  });
  test("Page & Panel should have different title&description properties", () => {
    const pageTitle = Serializer.findProperty("page", "title");
    const pageDescription = Serializer.findProperty("page", "description");
    const panelTitle = Serializer.findProperty("panel", "title");
    const panelDescription = Serializer.findProperty("panel", "description");
    const props = [pageTitle, pageDescription, panelTitle, panelDescription];
    const savedPlaceholders = props.map(p => p.placeholder);
    try {
      pageTitle.placeholder = "pageT";
      pageDescription.placeholder = "pageD";
      panelTitle.placeholder = "panelT";
      panelDescription.placeholder = "panelD";
      expect(pageTitle.placeholder, "page title unique").toBe("pageT");
      expect(pageDescription.placeholder, "page description unique").toBe("pageD");
      expect(panelTitle.placeholder, "panel title unique").toBe("panelT");
      expect(panelDescription.placeholder, "panel description unique").toBe("panelD");
    } finally {
      props.forEach((p, i) => { p.placeholder = savedPlaceholders[i]; });
    }
  });
  test("property showMode -> locationInTable, #9291", () => {
    const prop1 = Serializer.addProperty("question", { name: "prop1", showMode: "form" });
    const prop2 = Serializer.addProperty("question", { name: "prop2", locationInTable: "detail" });
    const prop3 = Serializer.addProperty("question", { name: "prop3" });
    const prop4 = Serializer.addProperty("question", { name: "prop4", showMode: "list" });
    const prop5 = Serializer.addProperty("question", { name: "prop5", locationInTable: "column" });
    const prop6 = Serializer.addProperty("question", { name: "prop6", locationInTable: "both" });

    expect(prop1.showMode, "prop1.showMode").toBe("form");
    expect(prop1.locationInTable, "prop1.locationInTable").toBe("detail");
    expect(prop2.showMode, "prop2.showMode").toBe("form");
    expect(prop2.locationInTable, "prop2.locationInTable").toBe("detail");
    expect(prop3.showMode, "prop3.showMode").toBe("");
    expect(prop3.locationInTable, "prop3.locationInTable").toBe("column");
    expect(prop4.showMode, "prop4.showMode").toBe("list");
    expect(prop4.locationInTable, "prop4.locationInTable").toBe("column");
    expect(prop5.showMode, "prop5.showMode").toBe("list");
    expect(prop5.locationInTable, "prop5.locationInTable").toBe("column");
    expect(prop6.showMode, "prop6.showMode").toBe("");
    expect(prop6.locationInTable, "prop6.locationInTable").toBe("both");

    prop1.showMode = "";
    expect(prop1.showMode, "prop1.showMode, #2").toBe("");
    expect(prop1.locationInTable, "prop1.locationInTable, #2").toBe("column");
    prop1.showMode = "list";
    expect(prop1.showMode, "prop1.showMode, #3").toBe("list");
    expect(prop1.locationInTable, "prop1.locationInTable, #3").toBe("column");
    prop1.showMode = "form";
    expect(prop1.showMode, "prop1.showMode, #4").toBe("form");
    expect(prop1.locationInTable, "prop1.locationInTable, #4").toBe("detail");

    prop1.locationInTable = "both";
    expect(prop1.showMode, "prop1.showMode, #5").toBe("");
    expect(prop1.locationInTable, "prop1.locationInTable, #5").toBe("both");
    prop1.locationInTable = "column";
    expect(prop1.showMode, "prop1.showMode, #6").toBe("list");
    expect(prop1.locationInTable, "prop1.locationInTable, #6").toBe("column");
    prop1.locationInTable = "detail";
    expect(prop1.showMode, "prop1.showMode, #7").toBe("form");
    expect(prop1.locationInTable, "prop1.locationInTable, #7").toBe("detail");

    Serializer.removeProperty("question", "prop1");
    Serializer.removeProperty("question", "prop2");
    Serializer.removeProperty("question", "prop3");
    Serializer.removeProperty("question", "prop4");
    Serializer.removeProperty("question", "prop5");
    Serializer.removeProperty("question", "prop6");
  });
  test("property.isSerializabeFunc", () => {
    let ser = true;
    Serializer.addProperty("question", { name: "prop1", isSerializableFunc: (obj) => { return ser; } });
    const q = new Question("q1");
    q.prop1 = "abc";
    expect(q.toJSON(), "#1").toEqual({ name: "q1", prop1: "abc" });
    ser = false;
    expect(q.toJSON(), "#2").toEqual({ name: "q1" });
    Serializer.removeProperty("question", "prop1");
  });
  test("property.isSerializabeFunc", () => {
    const prop = Serializer.findProperty("comment", "allowResize");
    const oldFunc = prop.defaultValueFunc;
    prop.defaultValue = false;
    let q = new QuestionCommentModel("q1");
    expect(q.allowResize, "allowResize is false by default").toBe(false);
    prop.defaultValue = true;
    q = new QuestionCommentModel("q1");
    expect(q.allowResize, "allowResize is true now").toBe(true);
    prop.defaultValueFunc = oldFunc;
    q = new QuestionCommentModel("q1");
    expect(q.allowResize, "allowResize is undefined now").toBe(undefined);
  });
  test("column isRequired vs default value in column&question, Bug#9920", () => {
    const doChecks = (num: number, dv1: boolean | undefined, dv2: boolean | undefined, dv3: boolean | undefined,
      v1: boolean, v2: boolean, v3: boolean): void => {
      const q = new QuestionMatrixDynamicModel("q1");
      const col1 = q.addColumn("col1");
      col1.isRequired = true;
      const col2 = q.addColumn("col2");
      col2.isRequired = false;
      const col3 = q.addColumn("col3");
      expect(col1.toJSON().isRequired, "col1.toJSON() is required, #" + num).toBe(dv1);
      expect(col2.toJSON().isRequired, "col2.toJSON() is required, #" + num).toBe(dv2);
      expect(col3.toJSON().isRequired, "col3.toJSON() is required, #" + num).toBe(dv3);
      expect(col1.isRequired, "col1 is required, #" + num).toBe(v1);
      expect(col2.isRequired, "col2 is required, #" + num).toBe(v2);
      expect(col3.isRequired, "col3 is required, #" + num).toBe(v3);
    };
    const questionProp = Serializer.findProperty("question", "isRequired");
    const columnProp = Serializer.findProperty("matrixdropdowncolumn", "isRequired");
    const oldColumnFunc = columnProp.defaultValueFunc;
    try {
      doChecks(1, true, undefined, undefined, true, false, false);
      questionProp.defaultValue = true;
      doChecks(2, undefined, false, undefined, true, false, true);
      questionProp.defaultValue = undefined;
      doChecks(3, true, undefined, undefined, true, false, false);
      columnProp.defaultValue = true;
      doChecks(4, undefined, false, undefined, true, false, true);
      columnProp.defaultValue = false;
      doChecks(5, true, undefined, undefined, true, false, false);
      columnProp.defaultValue = undefined;
      doChecks(6, true, undefined, undefined, true, false, false);
    } finally {
      questionProp.defaultValue = undefined;
      // A literal default wiped defaultValueFunc, through which the column follows the question's default.
      columnProp.defaultValue = undefined;
      columnProp.defaultValueFunc = oldColumnFunc;
    }
    try {
      questionProp.defaultValue = true;
      doChecks(7, undefined, false, undefined, true, false, true);
    } finally {
      questionProp.defaultValue = undefined;
    }
  });
  test("choiceitem showCommentArea visibilty for different questions", () => {
    const prop = Serializer.findProperty("choiceitem", "showCommentArea");
    const q1 = new QuestionCheckboxModel("q1");
    q1.choices = [1];
    expect(prop.isVisible("", q1.choices[0]), "showCommentArea is visible choice item in checkbox question").toBe(true);
    const q2 = new QuestionTagboxModel("q2");
    q2.choices = [1];
    expect(prop.isVisible("", q2.choices[0]), "showCommentArea is invisible choice item in tagbox question").toBe(false);
  });
  test("Could not override default value for valueName & titleName properties in choicesByUrl object, Bug#10088", () => {
    const valueProp = Serializer.findProperty("choicesbyurl", "valueName");
    const titleProp = Serializer.findProperty("choicesbyurl", "titleName");
    const q = new QuestionCheckboxModel("q1");
    expect(q.choicesByUrl.valueName, "default valueName, #1").toBe("");
    expect(q.choicesByUrl.titleName, "default titleName, #1").toBe("");
    valueProp.defaultValue = "id";
    titleProp.defaultValue = "name";
    expect(q.choicesByUrl.valueName, "default valueName, #2").toBe("id");
    expect(q.choicesByUrl.titleName, "default titleName, #2").toBe("name");
    valueProp.defaultValue = undefined;
    titleProp.defaultValue = undefined;
    expect(q.choicesByUrl.valueName, "default valueName, #3").toBe("");
    expect(q.choicesByUrl.titleName, "default titleName, #3").toBe("");
  });
  test("Make expression question invisible by default, Bug#10135", () => {
    Serializer.getProperty("expression", "visible").defaultValue = false;
    const survey = new SurveyModel({ elements: [
      {
        "type": "expression",
        "name": "q1",
      },
      {
        "type": "expression",
        "name": "q2",
        "visible": true
      },
      {
        "type": "text",
        "name": "q3",
      }
    ] });
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    const q3 = survey.getQuestionByName("q3");
    expect(q1.visible, "expression q1 is invisible by default").toBe(false);
    expect(q2.visible, "expression q2 is visible").toBe(true);
    expect(q3.visible, "text q3 is visible").toBe(true);
    expect(q1.toJSON(), "expression q1 toJSON is empty").toEqual({ name: "q1" });
    expect(q2.toJSON(), "expression q2 toJSON is not empty").toEqual({ name: "q2", visible: true });
    expect(q3.toJSON(), "text q3 toJSON is empty").toEqual({ name: "q3" });
    Serializer.removeProperty("expression", "visible");
  });
  test("Do not create localization string on serializing", () => {
    const q = new QuestionTextModel("q1");
    expect(q.getLocalizableString("description"), "There is no description by default").toBeUndefined();
    q.toJSON();
    expect(q.getLocalizableString("description"), "There is no description after serializing").toBeUndefined();
    q.description = "desc";
    expect(q.getLocalizableString("description"), "There is a description after setting the value").toBeTruthy();
  });
});
// The properties toJSON() of a text question with only a name (and title) reads through getPropertyValueCore
const textQuestionReadKeys = "allowClear autocomplete clearIfInvisible colSpan correctAnswer dataList defaultValue defaultValueExpression " +
  "descriptionLocation enableIf errorLocation indent inputSize inputTextAlignment inputType isRequired maskSettings maskType max maxLength " +
  "maxValueExpression maxWidth min minValueExpression minWidth name randomize randomizeCategory readOnly readOnlyMode renderAs requiredIf resetValueIf " +
  "setValueExpression setValueIf showCommentArea showKeyboardHints showNumber startWithNewLine state step textUpdateMode titleLocation " +
  "useDisplayValuesInDynamicTexts validators valueName visible visibleIf width";
describe("toJSON skips empty properties", () => {
  const customQuestionName = "tojsoncustomdropdown";
  const funcPropName = "funcSerializedProp";
  function withFixtureClasses(func: () => void): void {
    ComponentCollection.Instance.add({
      name: customQuestionName,
      inheritBaseProps: ["allowClear", "placeholder"],
      questionJSON: { type: "dropdown", choices: [1, 2, 3] }
    });
    Serializer.addProperty("text", { name: funcPropName, isSerializable: false, isSerializableFunc: () => true });
    try {
      func();
    } finally {
      ComponentCollection.Instance.remove(customQuestionName);
      Serializer.removeProperty("text", funcPropName);
    }
  }
  function createFixtureSurvey(): SurveyModel {
    const survey = new SurveyModel({
      title: "Survey",
      elements: [
        { type: "text", name: "q1", maskType: "pattern", maskSettings: { pattern: "999-99" }, dataList: ["a", "b"] },
        { type: "checkbox", name: "q2", commentPlaceholder: "Comment",
          choices: [{ value: 1, text: "One" }, 2, { value: 3, visibleIf: "{q1} = 'a'" }, { value: 4, showCommentArea: true, commentPlaceholder: "Why?" }] },
        { type: "panel", name: "p1", title: "Panel",
          elements: [{ type: "text", name: "q3" }, { type: "panel", name: "p2", elements: [{ type: "comment", name: "q4", description: "desc" }] }] },
        { type: "matrixdropdown", name: "q5", cellType: "dropdown", choices: [1, 2], rows: ["r1", "r2"],
          columns: [{ name: "c1", cellType: "text", title: "Column 1" }, { name: "c2" }] },
        { type: "multipletext", name: "q6", items: [{ name: "i1", title: "Item 1" }, { name: "i2", validators: [{ type: "numeric", minValue: 1 }] }] },
        { type: customQuestionName, name: "q7", title: "Custom", allowClear: false, placeholder: "Pick" },
        { type: "text", name: "q8" },
        { type: "text", name: "q9" }
      ],
      triggers: [{ type: "complete", expression: "{q1} = 'x'" }, { type: "setvalue", expression: "{q3} > 10", setToName: "q4", setValue: "big" }],
      calculatedValues: [{ name: "total", expression: "{q3} + 1", includeIntoResult: true }, { name: "double", expression: "{total} * 2" }]
    });
    survey.getQuestionByName("q8")[funcPropName] = "abc";
    return survey;
  }
  test("default options write the same JSON", () => {
    withFixtureClasses(() => {
      const survey = createFixtureSurvey();
      expect(survey.toJSON()).toEqual({
        title: "Survey",
        pages: [
          {
            name: "page1",
            elements: [
              { type: "text", name: "q1", maskType: "pattern", maskSettings: { pattern: "999-99" }, dataList: ["a", "b"] },
              {
                type: "checkbox",
                name: "q2",
                commentPlaceholder: "Comment",
                choices: [
                  { value: 1, text: "One" },
                  2,
                  { value: 3, visibleIf: "{q1} = 'a'" },
                  { value: 4, showCommentArea: true, commentPlaceholder: "Why?" }
                ]
              },
              {
                type: "panel",
                name: "p1",
                elements: [
                  { type: "text", name: "q3" },
                  { type: "panel", name: "p2", elements: [{ type: "comment", name: "q4", description: "desc" }] }
                ],
                title: "Panel"
              },
              {
                type: "matrixdropdown",
                name: "q5",
                columns: [{ name: "c1", title: "Column 1", cellType: "text" }, { name: "c2" }],
                choices: [1, 2],
                rows: ["r1", "r2"]
              },
              {
                type: "multipletext",
                name: "q6",
                items: [{ name: "i1", title: "Item 1" }, { name: "i2", validators: [{ type: "numeric", minValue: 1 }] }]
              },
              { type: customQuestionName, name: "q7", title: "Custom", allowClear: false, placeholder: "Pick" },
              { type: "text", name: "q8", funcSerializedProp: "abc" },
              { type: "text", name: "q9" }
            ]
          }
        ],
        triggers: [
          { type: "complete", expression: "{q1} = 'x'" },
          { type: "setvalue", expression: "{q3} > 10", setToName: "q4", setValue: "big" }
        ],
        calculatedValues: [{ name: "total", expression: "{q3} + 1", includeIntoResult: true }, { name: "double", expression: "{total} * 2" }]
      });
      expect(survey.getQuestionByName("q7").toJSON(), "custom question").toEqual({ name: "q7", title: "Custom", allowClear: false, placeholder: "Pick" });
      expect(survey.getQuestionByName("q5").columns[0].toJSON(), "matrix column").toEqual({ name: "c1", title: "Column 1", cellType: "text" });
      expect(survey.getQuestionByName("q6").items[1].toJSON(), "multiple text item").toEqual({ name: "i2", validators: [{ type: "numeric", minValue: 1 }] });
    });
  });
  test("storeDefaults, storeLocaleStrings and getLocalizationJSON write the same JSON", () => {
    withFixtureClasses(() => {
      const survey = createFixtureSurvey();
      expect(survey.getQuestionByName("q9").toJSON({ storeDefaults: true }), "storeDefaults: text").toEqual({
        name: "q9", state: "default", visible: true, useDisplayValuesInDynamicTexts: true, width: "", minWidth: "", maxWidth: "",
        startWithNewLine: true, indent: 0, titleLocation: "default", descriptionLocation: "default", showNumber: true, valueName: "",
        clearIfInvisible: "default", isRequired: false, errorLocation: "default", readOnly: false, readOnlyMode: "default", renderAs: "default", showCommentArea: false,
        randomize: true, allowClear: false, inputType: "text", textUpdateMode: "default", inputTextAlignment: "auto", maskType: "none", maxLength: -1
      });
      expect(survey.getQuestionByName("q6").items[0].toJSON({ storeDefaults: true }), "storeDefaults: multiple text item").toEqual({
        name: "i1", isRequired: false, inputType: "text", maskType: "none", inputTextAlignment: "auto", title: "Item 1", maxLength: -1
      });
      expect(survey.triggers[0].toJSON({ storeDefaults: true }), "storeDefaults: trigger").toEqual({ operator: "equal", expression: "{q1} = 'x'" });
      expect(survey.calculatedValues[0].toJSON({ storeDefaults: true }), "storeDefaults: calculated value").toEqual({
        name: "total", expression: "{q3} + 1", includeIntoResult: true, calculateOnComplete: false
      });
      expect(survey.toJSON({ storeLocaleStrings: false }), "storeLocaleStrings: false").toEqual({
        pages: [
          {
            name: "page1",
            elements: [
              { type: "text", name: "q1", maskType: "pattern", maskSettings: { pattern: "999-99" }, dataList: ["a", "b"] },
              { type: "checkbox", name: "q2", choices: [1, 2, { value: 3, visibleIf: "{q1} = 'a'" }, { value: 4, showCommentArea: true }] },
              { type: "panel", name: "p1", elements: [{ type: "text", name: "q3" }, { type: "panel", name: "p2", elements: [{ type: "comment", name: "q4" }] }] },
              { type: "matrixdropdown", name: "q5", columns: [{ name: "c1", cellType: "text" }, { name: "c2" }], choices: [1, 2], rows: ["r1", "r2"] },
              { type: "multipletext", name: "q6", items: [{ name: "i1" }, { name: "i2", validators: [{ type: "numeric", minValue: 1 }] }] },
              { type: customQuestionName, name: "q7", allowClear: false },
              { type: "text", name: "q8", funcSerializedProp: "abc" },
              { type: "text", name: "q9" }
            ]
          }
        ],
        triggers: [
          { type: "complete", expression: "{q1} = 'x'" },
          { type: "setvalue", expression: "{q3} > 10", setToName: "q4", setValue: "big" }
        ],
        calculatedValues: [{ name: "total", expression: "{q3} + 1", includeIntoResult: true }, { name: "double", expression: "{total} * 2" }]
      });
      expect(survey.getLocalizationJSON(), "getLocalizationJSON").toEqual({
        title: "Survey",
        pages: [
          {
            name: "page1",
            elements: [
              { type: "text", name: "q1" },
              { type: "checkbox", name: "q2", commentPlaceholder: "Comment", choices: [{ value: 1, text: "One" }, 2, 3, { value: 4, commentPlaceholder: "Why?" }] },
              {
                type: "panel",
                name: "p1",
                elements: [
                  { type: "text", name: "q3" },
                  { type: "panel", name: "p2", elements: [{ type: "comment", name: "q4", description: "desc" }] }
                ],
                title: "Panel"
              },
              { type: "matrixdropdown", name: "q5", columns: [{ name: "c1", title: "Column 1" }] },
              { type: "multipletext", name: "q6", items: [{ name: "i1", title: "Item 1" }] },
              { type: customQuestionName, name: "q7", title: "Custom", placeholder: "Pick" }
            ]
          }
        ]
      });
    });
  });
  test("version options write the same JSON", () => {
    Serializer.addProperty("question", { name: "versionedProp", version: "1.9.127", alternativeName: "versionedPropOld" });
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "matrixdropdown", name: "m1", transposeData: true, columns: [{ name: "c1" }], rows: ["r1"] },
          { type: "text", name: "q1" },
          { type: "text", name: "q2" }
        ]
      });
      survey.getQuestionByName("q1").versionedProp = "abc";
      const getElements = (version: string): Array<any> => survey.toJSON({ version: version }).pages[0].elements;
      expect(getElements("1.9.126"), "1.9.126").toEqual([
        { type: "matrixdropdown", name: "m1", columns: [{ name: "c1" }], columnLayout: "vertical", rows: ["r1"] },
        { type: "text", name: "q1", versionedPropOld: "abc" },
        { type: "text", name: "q2" }
      ]);
      expect(getElements("1.9.127"), "1.9.127").toEqual([
        { type: "matrixdropdown", name: "m1", columns: [{ name: "c1" }], columnLayout: "vertical", rows: ["r1"] },
        { type: "text", name: "q1", versionedProp: "abc" },
        { type: "text", name: "q2" }
      ]);
      expect(getElements("1.9.129"), "1.9.129").toEqual([
        { type: "matrixdropdown", name: "m1", columns: [{ name: "c1" }], columnLayout: "vertical", rows: ["r1"] },
        { type: "text", name: "q1", versionedProp: "abc" },
        { type: "text", name: "q2" }
      ]);
      expect(getElements("1.9.130"), "1.9.130").toEqual([
        { type: "matrixdropdown", name: "m1", columns: [{ name: "c1" }], transposeData: true, rows: ["r1"] },
        { type: "text", name: "q1", versionedProp: "abc" },
        { type: "text", name: "q2" }
      ]);
    } finally {
      Serializer.removeProperty("question", "versionedProp");
    }
  });
  test("onSerializingProperty is called for the written properties in order", () => {
    withFixtureClasses(() => {
      const survey = createFixtureSurvey();
      const names = new Array<string>();
      Serializer.onSerializingProperty = (obj: Base, prop: JsonObjectProperty): boolean => {
        names.push(obj.getType() + "." + prop.name);
        return false;
      };
      try {
        survey.getQuestionByName("q2").toJSON();
        survey.getPanelByName("p1").toJSON();
        survey.getQuestionByName("q7").toJSON();
      } finally {
        Serializer.onSerializingProperty = undefined;
      }
      expect(names).toEqual([
        "checkbox.name", "checkbox.commentPlaceholder",
        "checkboxitem.value", "checkboxitem.text", "checkboxitem.value", "checkboxitem.value", "checkboxitem.visibleIf",
        "checkboxitem.value", "checkboxitem.showCommentArea", "checkboxitem.commentPlaceholder", "checkbox.choices",
        "panel.name", "text.name", "panel.name", "comment.name", "comment.description", "panel.elements", "panel.elements", "panel.title",
        customQuestionName + ".name", customQuestionName + ".title", customQuestionName + ".allowClear", customQuestionName + ".placeholder"
      ]);
    });
  });
  test("getPropertyValueCoreHandler is called for the same keys", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q1", title: "Title" }, { type: "checkbox", name: "q2" }] });
    const getReadKeys = (name: string): { json: any, keys: Array<string> } => {
      const q = survey.getQuestionByName(name);
      const keys = new Set<string>();
      q.getPropertyValueCoreHandler = (hash: any, key: string): any => {
        keys.add(key);
        return hash[key];
      };
      const json = q.toJSON();
      q.getPropertyValueCoreHandler = undefined;
      return { json: json, keys: Array.from(keys).sort() };
    };
    const text = getReadKeys("q1");
    expect(text.json, "text: json").toEqual({ name: "q1", title: "Title" });
    expect(text.keys, "text: keys").toEqual(textQuestionReadKeys.split(" "));
    // The checkbox has no choice elements, so elements is stored in the hash and isSerializableFunc drops it before the empty check
    const checkbox = getReadKeys("q2");
    expect(checkbox.json, "checkbox: json").toEqual({ name: "q2" });
    expect(checkbox.keys, "checkbox: keys").toEqual(("allowClear choiceShortcutsEnabled choiceTextsFromQuestion choiceValuesFromQuestion choices " +
      "choicesByUrl choicesEnableIf choicesFromQuestion choicesFromQuestionMode choicesOrder choicesVisibleIf clearIfInvisible colCount colSpan " +
      "correctAnswer defaultValue defaultValueExpression descriptionLocation enableIf errorLocation hideIfChoicesEmpty indent isRequired " +
      "itemComponent maxSelectedChoices maxWidth minSelectedChoices minWidth name randomize randomizeCategory readOnly readOnlyMode renderAs requiredIf " +
      "resetValueIf separateSpecialChoices setValueExpression setValueIf showCommentArea showDontKnowItem showKeyboardHints showNoneItem showNumber showOtherItem " +
      "showRefuseItem showSelectAllItem startWithNewLine state storeOthersAsComment titleLocation useDisplayValuesInDynamicTexts validators " +
      "valueName valuePropertyName visible visibleIf width").split(" "));
  });
  test("an empty property does not reach getSerializableValue", () => {
    const elements = new Array<any>();
    for (let i = 1; i <= 50; i++) elements.push({ type: "text", name: "q" + i });
    const survey = new SurveyModel({ elements: elements });
    const spy = vi.spyOn(JsonObjectProperty.prototype, "getSerializableValue");
    try {
      expect(survey.toJSON().pages[0].elements.length, "all questions are written").toBe(50);
      // 2974 calls before the empty check moved into the loop. 53 of the 258 write a value. Per question the rest are
      // colSpan and maskSettings (onSerializeValue), saveMaskedValue (maskSettings' own loop) and title (its localizable string always exists).
      expect(spy.mock.calls.length).toBe(258);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("toJSON empty check and the observers of a property read", () => {
  const createSurvey = (): SurveyModel => new SurveyModel({ elements: [{ type: "text", name: "q1" }] });
  const surveyJson = { pages: [{ name: "page1", elements: [{ type: "text", name: "q1" }] }] };
  // Every property survey.toJSON() of createSurvey() reads through getPropertyValueCore, per object
  const surveyReads: { [obj: string]: string } = {
    survey: "$schema allowResizeComment autoAdvanceAllowComplete autoAdvanceEnabled autoFocusFirstError autoFocusFirstQuestion autoGrowComment " +
      "backgroundImage backgroundImageAttachment backgroundImageFit backgroundOpacity calculatedValues checkErrorsMode choiceShortcutsEnabled " +
      "clearInvisibleValues commentAreaRows completedHtmlOnCondition cookieName elements firstPageIsStartPage fitToContainer gridLayoutEnabled " +
      "headerView locale logoFit logoHeight logoPosition logoWidth matrixDragHandleArea maxCommentLength maxTextLength navigateToUrl " +
      "navigateToUrlOnCondition navigationButtonsLocation pages partialSendEnabled previewMode progressBarInheritWidthFrom progressBarLocation " +
      "progressBarNavigationTextLocation progressBarShowNavigationText progressBarShowPageNumbers progressBarType questionDescriptionLocation " +
      "questionErrorLocation questionOrder questionStartIndex questionTitleLocation questionTitlePattern questionsOnPageMode readOnly readOnlyMode " +
      "regionalFormat requiredMark showBrandInfo showCompletePage showKeyboardHints showNavigationButtons showPageNumbers showPageTitles " +
      "showPrevButton showPreviewBeforeComplete showPreviewInNavigation showProgressBar showQuestionNumbers showTOC showTimer showTitle sjsVersion storeOthersAsComment " +
      "surveyId surveyPostId surveyShowDataSaving textUpdateMode timeLimit timeLimitPerPage timerInfoMode timerLocation tocItemComponent " +
      "tocLocation triggers validateVisitedEmptyFields width widthMode",
    page1: "allowAdaptiveActions dataScopeEnabled elements enableIf gridLayoutColumns indent innerIndent isRequired maxWidth minWidth name questionErrorLocation " +
      "questionOrder questionStartIndex questionTitleLocation questionTitleWidth readOnly readOnlyMode requiredIf showNavigationButtons showNumber " +
      "showQuestionNumbers startWithNewLine state timeLimit valueName visible visibleIf width",
    q1: textQuestionReadKeys,
    masksettings: "saveMaskedValue"
  };
  const label = (obj: any): string => obj.isSurvey ? "survey" : (obj.name || obj.getType());
  const expectedSurveyReads = (): Array<string> => {
    const res = new Array<string>();
    Object.keys(surveyReads).forEach(obj => surveyReads[obj].split(" ").forEach(name => res.push(obj + "." + name)));
    return res.sort();
  };
  test("inside a dependency collection, the empty properties toJSON reads are collected", () => {
    const survey = createSurvey();
    const q1 = survey.getQuestionByName("q1");
    let updaterCallCount = 0;
    Base.startCollectDependencies(() => { updaterCallCount++; }, new Base(), "json");
    let deps: Dependencies;
    try {
      expect(survey.toJSON()).toEqual(surveyJson);
    } finally {
      deps = Base.finishCollectDependencies();
    }
    try {
      expect(deps.dependencies.map(dep => label(dep.obj) + "." + dep.prop).sort()).toEqual(expectedSurveyReads());
      q1.visibleIf = "{a} empty";
      expect(updaterCallCount, "visibleIf was empty during toJSON, its change runs the updater").toBe(1);
    } finally {
      deps.dispose();
    }
  });
  test("inside a useCache function, a property toJSON read as empty invalidates the cached result", () => {
    const survey = createSurvey();
    const q1 = survey.getQuestionByName("q1");
    let counter = 0;
    registerFunction({ name: "toJsonObserversFunc", useCache: true, func: (): any => {
      counter++;
      return JSON.stringify(survey.toJSON()).length;
    } });
    try {
      const runner = new ExpressionRunner("toJsonObserversFunc()");
      const firstLength = runner.runValues({});
      expect(counter, "the first run calls the function").toBe(1);
      expect(runner.runValues({}), "the second run").toBe(firstLength);
      expect(counter, "the second run comes from the cache").toBe(1);
      q1.visibleIf = "{a} empty";
      expect(runner.runValues({}), "the JSON has visibleIf").toBeGreaterThan(firstLength);
      expect(counter, "visibleIf was empty during toJSON, its change invalidates the cache").toBe(2);
    } finally {
      FunctionFactory.Instance.unregister("toJsonObserversFunc");
    }
  });
  // getSerializableValue's empty check: ItemValue.toJSON reaches it for every item property,
  // and with storeLocaleStrings: false the loop does not skip, so every question property reaches it too
  test.each([
    ["default options", undefined],
    ["storeLocaleStrings: false", { storeLocaleStrings: false }]
  ])("with %s, an empty choice or question property toJSON reads is collected and invalidates a cached result", (_: string, options: any) => {
    const survey = new SurveyModel({ elements: [{ type: "checkbox", name: "q1", choices: [1, 2] }] });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    let updaterCallCount = 0;
    Base.startCollectDependencies(() => { updaterCallCount++; }, new Base(), "json");
    let deps: Dependencies;
    try {
      survey.toJSON(options);
    } finally {
      deps = Base.finishCollectDependencies();
    }
    let counter = 0;
    registerFunction({ name: "toJsonObserversItemFunc", useCache: true, func: (): any => {
      counter++;
      return JSON.stringify(survey.toJSON(options)).length;
    } });
    try {
      const runner = new ExpressionRunner("toJsonObserversItemFunc()");
      runner.runValues({});
      runner.runValues({});
      expect(counter, "the second run comes from the cache").toBe(1);
      q1.choices[1].visibleIf = "{a} empty";
      expect(updaterCallCount, "a choice's visibleIf: the updater runs").toBeGreaterThan(0);
      runner.runValues({});
      expect(counter, "a choice's visibleIf: the cache is invalidated").toBe(2);
      updaterCallCount = 0;
      q1.visibleIf = "{a} empty";
      expect(updaterCallCount, "the question's visibleIf: the updater runs").toBeGreaterThan(0);
      runner.runValues({});
      expect(counter, "the question's visibleIf: the cache is invalidated").toBe(3);
    } finally {
      deps.dispose();
      FunctionFactory.Instance.unregister("toJsonObserversItemFunc");
    }
  });
  test("under a property-access tracker, toJSON records the properties it reads", () => {
    const survey = createSurvey();
    const q1 = survey.getQuestionByName("q1");
    const changed = new Array<string>();
    // Labelled after tracking: reading a model's name here would be tracked again
    const reads = new Array<{ model: Base, name: string }>();
    class RecordingTracker extends PropertyAccessTracker {
      public onPropertyAccessed(model: Base, propertyName: string) {
        if (!this.isTrackingBlocked()) reads.push({ model: model, name: propertyName });
        super.onPropertyAccessed(model, propertyName);
      }
    }
    const tracker = new RecordingTracker((model: Base, options: any) => { changed.push(label(model) + "." + options.name); });
    tracker.startTracking();
    try {
      expect(survey.toJSON()).toEqual(surveyJson);
    } finally {
      tracker.stopTracking();
    }
    expect(Array.from(new Set(reads.map(read => label(read.model) + "." + read.name))).sort()).toEqual(expectedSurveyReads());
    tracker.subscribe();
    try {
      q1.visibleIf = "{a} empty";
      expect(changed, "visibleIf was empty during toJSON, its change notifies the tracker").toEqual(["q1.visibleIf"]);
    } finally {
      tracker.unsubscribe();
    }
  });
  test("a wrapper keeps the empty check through getOriginalByProperty", () => {
    const customName = "tojsonobserverscustom";
    ComponentCollection.Instance.add({ name: customName, inheritBaseProps: true, questionJSON: { type: "dropdown", choices: [1, 2] } });
    const spies = new Array<any>();
    try {
      const survey = new SurveyModel({ elements: [
        { type: customName, name: "q1", allowClear: false },
        { type: "matrixdropdown", name: "q2", rows: ["r1"], columns: [{ name: "c1", cellType: "text" }, { name: "c2", title: "Column 2" }] },
        { type: "multipletext", name: "q3", items: [{ name: "i1", title: "Item 1" }, { name: "i2" }] }
      ] });
      const q2 = <any>survey.getQuestionByName("q2");
      const q3 = <any>survey.getQuestionByName("q3");
      const wrappers: Array<Base> = [survey.getQuestionByName("q1"), q2.columns[0], q2.columns[1], q3.items[0], q3.items[1]];
      wrappers.forEach(obj => {
        expect(obj.getOriginalObj(), label(obj) + " is a wrapper").not.toBe(obj);
        spies.push(vi.spyOn(obj, "getOriginalByProperty"));
      });
      expect(survey.toJSON()).toEqual({ pages: [{ name: "page1", elements: [
        { type: customName, name: "q1", allowClear: false },
        { type: "matrixdropdown", name: "q2", rows: ["r1"], columns: [{ name: "c1", cellType: "text" }, { name: "c2", title: "Column 2" }] },
        { type: "multipletext", name: "q3", items: [{ name: "i1", title: "Item 1" }, { name: "i2" }] }
      ] }] });
      wrappers.forEach((obj, index) => {
        const names = new Set(spies[index].mock.calls.map((call: Array<any>) => call[0]));
        Serializer.getProperties(obj.getType()).forEach(prop => {
          if (!prop.isSerializable || prop.isSerializableFunc || prop.onSerializeValue) return;
          expect(names.has(prop.name), label(obj) + "." + prop.name + " is checked through getOriginalByProperty").toBe(true);
        });
      });
    } finally {
      spies.forEach(spy => spy.mockRestore());
      ComponentCollection.Instance.remove(customName);
    }
  });
  test("inside survey.toJSON(), an object with getPropertyValueCoreHandler reads every property through it", () => {
    const survey = createSurvey();
    const q1 = survey.getQuestionByName("q1");
    const keys = new Set<string>();
    q1.getPropertyValueCoreHandler = (hash: any, key: string): any => {
      keys.add(key);
      return hash[key];
    };
    try {
      expect(survey.toJSON()).toEqual(surveyJson);
    } finally {
      q1.getPropertyValueCoreHandler = undefined;
    }
    expect(Array.from(keys).sort()).toEqual(textQuestionReadKeys.split(" "));
  });
});

class DefaultCacheParent extends Base {
  public getType(): string {
    return "defaultcacheparent";
  }
}
class DefaultCacheChild extends DefaultCacheParent {
  public getType(): string {
    return "defaultcachechild";
  }
}
const defaultCacheCreatingReads = new Array<any>();
class DefaultCacheCreatingObj extends Base {
  public getType(): string {
    return "defaultcachecreating";
  }
  protected onBaseCreating(): void {
    super.onBaseCreating();
    defaultCacheCreatingReads.push(this.getDefaultPropertyValue("customProp"));
  }
}
Serializer.addClass("defaultcacheparent", [
  { name: "kind", default: "parent" },
  "flag:boolean",
  "plainText:string",
  { name: "items:itemvalue[]", default: [1, 2] }
], () => new DefaultCacheParent());
Serializer.addClass("defaultcachechild", [], () => new DefaultCacheChild(), "defaultcacheparent");

describe("The default of an unset property after a metadata change", () => {
  test("defaultValue set at runtime on a property with a static default", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "kind");
    const obj = new DefaultCacheParent();
    try {
      expect(obj.getDefaultPropertyValue("kind"), "the static default").toBe("parent");
      prop.defaultValue = "changed";
      expect(obj.getDefaultPropertyValue("kind"), "the new default").toBe("changed");
      expect(new DefaultCacheParent().getDefaultPropertyValue("kind"), "the new default, a new object").toBe("changed");
      prop.defaultValue = "parent";
      expect(obj.getDefaultPropertyValue("kind"), "the original default again").toBe("parent");
    } finally {
      prop.defaultValue = "parent";
    }
  });
  test("defaultValueFunc assigned directly, then removed", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "kind");
    const obj = new DefaultCacheParent();
    try {
      expect(obj.getDefaultPropertyValue("kind"), "the static default").toBe("parent");
      prop.defaultValueFunc = (o: Base): any => o === obj ? "func" : "other";
      expect(obj.getDefaultPropertyValue("kind"), "the function's answer").toBe("func");
      expect(new DefaultCacheParent().getDefaultPropertyValue("kind"), "the function's answer for another object").toBe("other");
      prop.defaultValueFunc = undefined;
      expect(obj.getDefaultPropertyValue("kind"), "the static default again").toBe("parent");
    } finally {
      prop.defaultValueFunc = undefined;
    }
  });
  test("Serializer.getProperty overrides a parent's property for a child class", () => {
    const parent = new DefaultCacheParent();
    const child = new DefaultCacheChild();
    try {
      expect(parent.getDefaultPropertyValue("kind"), "parent, before").toBe("parent");
      expect(child.getDefaultPropertyValue("kind"), "child, before").toBe("parent");
      Serializer.getProperty("defaultcachechild", "kind").defaultValue = "child";
      expect(child.getDefaultPropertyValue("kind"), "child follows its own property").toBe("child");
      expect(new DefaultCacheChild().getDefaultPropertyValue("kind"), "a new child object").toBe("child");
      expect(parent.getDefaultPropertyValue("kind"), "parent does not change").toBe("parent");
      expect(new DefaultCacheParent().getDefaultPropertyValue("kind"), "a new parent object").toBe("parent");
    } finally {
      Serializer.removeProperty("defaultcachechild", "kind");
    }
    expect(child.getDefaultPropertyValue("kind"), "child, the override removed").toBe("parent");
  });
  test("addProperty on a parent class of a name that had no property, read on a child-class object", () => {
    const child = new DefaultCacheChild();
    try {
      expect(child.getDefaultPropertyValue("kind"), "child has entries").toBe("parent");
      expect(child.getDefaultPropertyValue("addedLater"), "no property yet").toBeUndefined();
      Serializer.addProperty("defaultcacheparent", { name: "addedLater", default: "added" });
      expect(child.getDefaultPropertyValue("addedLater"), "the new property's default on the child").toBe("added");
      expect(new DefaultCacheParent().getDefaultPropertyValue("addedLater"), "the new property's default on the parent").toBe("added");
      Serializer.removeProperty("defaultcacheparent", "addedLater");
      expect(child.getDefaultPropertyValue("addedLater"), "no property again").toBeUndefined();
    } finally {
      Serializer.removeProperty("defaultcacheparent", "addedLater");
    }
  });
  test("a custom property read while the object is being created", () => {
    Serializer.addClass("defaultcachecreating", [], () => new DefaultCacheCreatingObj());
    Serializer.addProperty("defaultcachecreating", { name: "customProp", default: "custom" });
    defaultCacheCreatingReads.splice(0, defaultCacheCreatingReads.length);
    try {
      const obj1 = new DefaultCacheCreatingObj();
      expect(defaultCacheCreatingReads, "read while creating").toEqual([undefined]);
      expect(obj1.getDefaultPropertyValue("customProp"), "read after construction").toBe("custom");
      const obj2 = new DefaultCacheCreatingObj();
      expect(defaultCacheCreatingReads, "read while creating the second object").toEqual([undefined, undefined]);
      expect(obj2.getDefaultPropertyValue("customProp"), "read after the second construction").toBe("custom");
    } finally {
      Serializer.removeProperty("defaultcachecreating", "customProp");
      Serializer.removeClass("defaultcachecreating");
    }
  });
  test("a localizable property's default text follows survey.locale", () => {
    surveyLocalization.locales["defaultcacheloc"] = { completeText: "Finish" };
    const survey = new SurveyModel();
    try {
      expect(survey.getDefaultPropertyValue("completeText"), "the default locale").toBe("Complete");
      survey.locale = "defaultcacheloc";
      expect(survey.getDefaultPropertyValue("completeText"), "the new locale").toBe("Finish");
      survey.locale = "";
      expect(survey.getDefaultPropertyValue("completeText"), "the default locale again").toBe("Complete");
    } finally {
      survey.locale = "";
      delete surveyLocalization.locales["defaultcacheloc"];
    }
  });
  test("a boolean property with no defaultValue, then defaultValue set at runtime", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "flag");
    const obj = new DefaultCacheParent();
    try {
      expect(obj.getDefaultPropertyValue("flag"), "boolean without a default").toBe(false);
      prop.defaultValue = true;
      expect(obj.getDefaultPropertyValue("flag"), "the new default").toBe(true);
      expect(new DefaultCacheParent().getDefaultPropertyValue("flag"), "the new default, a new object").toBe(true);
    } finally {
      prop.defaultValue = undefined;
    }
    expect(obj.getDefaultPropertyValue("flag"), "no default again").toBe(false);
  });
  test("a property with className (itemvalue[] with a default) is looked up on every read", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "items");
    const obj = new DefaultCacheParent();
    expect(obj.getDefaultPropertyValue("items"), "the first read").toBeUndefined();
    const spy = vi.spyOn(prop, "getDefaultValue");
    try {
      expect(obj.getDefaultPropertyValue("items"), "the second read").toBeUndefined();
      expect(new DefaultCacheParent().getDefaultPropertyValue("items"), "a new object").toBeUndefined();
      expect(spy.mock.calls.length, "no entry: each read reaches the property").toBe(2);
    } finally {
      spy.mockRestore();
    }
  });
  test("a parent-class property's defaultValue changed through the setter, read on a child-class object", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "kind");
    const child = new DefaultCacheChild();
    try {
      expect(child.getDefaultPropertyValue("kind"), "the inherited default").toBe("parent");
      prop.defaultValue = "changed";
      expect(child.getDefaultPropertyValue("kind"), "the changed inherited default").toBe("changed");
    } finally {
      prop.defaultValue = "parent";
    }
    expect(child.getDefaultPropertyValue("kind"), "the original default again").toBe("parent");
  });
  test("a property's type changed to boolean after its default was read", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "plainText");
    const obj = new DefaultCacheParent();
    try {
      expect(obj.getDefaultPropertyValue("plainText"), "a string without a default").toBeUndefined();
      prop.type = "boolean";
      expect(obj.getDefaultPropertyValue("plainText"), "a boolean without a default").toBe(false);
    } finally {
      prop.type = "string";
    }
    expect(obj.getDefaultPropertyValue("plainText"), "a string again").toBeUndefined();
  });
  test("an object's own localizable string under the name of a non-localizable property", () => {
    const plain = new DefaultCacheParent();
    const withLocStr = new DefaultCacheParent();
    withLocStr["createLocalizableString"]("plainText", withLocStr, false, "completeText");
    expect(plain.getDefaultPropertyValue("plainText"), "no localizable string").toBeUndefined();
    expect(withLocStr.getDefaultPropertyValue("plainText"), "the localizable string's default text").toBe("Complete");
    expect(plain.getDefaultPropertyValue("plainText"), "no localizable string, again").toBeUndefined();
    expect(withLocStr.getDefaultPropertyValue("plainText"), "the localizable string's default text, again").toBe("Complete");
  });
  test("a static default is read from the property once per class", () => {
    const prop = Serializer.findProperty("defaultcacheparent", "kind");
    expect(new DefaultCacheParent().getDefaultPropertyValue("kind"), "the first read").toBe("parent");
    const spy = vi.spyOn(prop, "getDefaultValue");
    try {
      expect(new DefaultCacheParent().getDefaultPropertyValue("kind"), "another object").toBe("parent");
      expect(new DefaultCacheParent().getDefaultPropertyValue("kind"), "a third object").toBe("parent");
      expect(spy.mock.calls.length, "the answer comes from the class").toBe(0);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("A choice item is deserialized from its JSON once", () => {
  test("Object choices: setData is not called while loading", () => {
    const spy = vi.spyOn(ItemValue.prototype, "setData");
    let survey: SurveyModel;
    try {
      survey = new SurveyModel({
        elements: [{ type: "radiogroup", name: "q", choices: [{ value: 1, text: "a" }, { value: 2, visibleIf: "{q} = 1" }] }]
      });
      expect(spy, "setData calls while loading").toHaveBeenCalledTimes(0);
    } finally {
      spy.mockRestore();
    }
    const choices = survey.getQuestionByName("q").choices;
    expect(choices.map(item => item.value), "values").toEqual([1, 2]);
    expect(choices.map(item => item.text), "texts").toEqual(["a", "2"]);
    expect(choices.map(item => item.id), "ids").toEqual([1, 2]);
    expect(choices[1].visibleIf, "visibleIf").toBe("{q} = 1");
    expect(choices.map(item => item.toJSON()), "toJSON").toEqual([{ value: 1, text: "a" }, { value: 2, visibleIf: "{q} = 1" }]);
  });
  test("Primitive choices and choices without value", () => {
    const survey = new SurveyModel({
      elements: [{ type: "checkbox", name: "q", choices: [1, "two", { text: "three" }, { text: "four", visibleIf: "true" }] }]
    });
    const choices = survey.getQuestionByName("q").choices;
    expect(choices.slice(0, 3).map(item => item.value), "values").toEqual([1, "two", "three"]);
    expect(choices.slice(0, 3).map(item => item.text), "texts").toEqual(["1", "two", "three"]);
    expect(choices.slice(0, 3).map(item => item.toJSON()), "toJSON").toEqual([{ value: 1 }, { value: "two" }, { value: "three" }]);
    expect(choices[3].value, "the value of a choice with text and another key").toEqual({ text: "four", visibleIf: "true" });
  });
  test("A choice with a custom property", () => {
    Serializer.addProperty("itemvalue", "score:number");
    try {
      const survey = new SurveyModel({
        elements: [{ type: "radiogroup", name: "q", choices: [{ value: 1, score: 5 }, { value: 2 }] }]
      });
      const choices = survey.getQuestionByName("q").choices;
      expect(choices[0].score, "score of item 1").toBe(5);
      expect(choices[1].score, "score of item 2").toBeUndefined();
      expect(choices[0].toJSON(), "toJSON").toEqual({ value: 1, score: 5 });
    } finally {
      Serializer.removeProperty("itemvalue", "score");
    }
  });
  test("A choice with a localized text", () => {
    const survey = new SurveyModel({
      elements: [{ type: "radiogroup", name: "q", choices: [{ value: 1, text: { default: "a", de: "b" } }] }]
    });
    const item = survey.getQuestionByName("q").choices[0];
    expect(item.text, "default locale").toBe("a");
    survey.locale = "de";
    expect(item.text, "de").toBe("b");
    survey.locale = "";
    expect(item.toJSON(), "toJSON").toEqual({ value: 1, text: { default: "a", de: "b" } });
  });
  test("Built-in items and items created for a value", () => {
    const survey = new SurveyModel({
      elements: [{ type: "checkbox", name: "q", choices: [1, 2], showNoneItem: true, showOtherItem: true,
        showRefuseItem: true, showDontKnowItem: true, showSelectAllItem: true }]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q");
    const check = (item: ItemValue, value: any, text: string, id: any, name: string) => {
      expect(item.value, name + " value").toBe(value);
      expect(item.text, name + " text").toBe(text);
      expect(item.id, name + " id").toBe(id);
    };
    check(q.noneItem, "none", "None", "none", "none");
    check(q.otherItem, "other", "Other (describe)", "other", "other");
    expect(q.otherItem.showCommentArea, "other showCommentArea").toBe(true);
    check(q.refuseItem, "refused", "Refuse to answer", "refused", "refuse");
    check(q.dontKnowItem, "dontknow", "Don't know", "dontknow", "dontknow");
    check(q.selectAllItem, "", "Select All", "selectall", "selectAll");
    const nullItem = q.createItemValue(null);
    expect(nullItem.value, "null item value").toBeUndefined();
    expect(nullItem.id, "null item id").toBeUndefined();
    const emptyItem = q.createItemValue("");
    expect(emptyItem.value, "empty item value").toBeUndefined();
    expect(emptyItem.id, "empty item id").toBeUndefined();
    const item = q.createItemValue(0, "zero");
    expect(item.value, "0 item value").toBe(0);
    expect(item.id, "0 item id").toBe(0);
    expect(item.text, "0 item text").toBe("zero");
  });
  test("A custom item class whose creator takes its JSON", () => {
    Serializer.addClass("myitem", [{ name: "extra" }], (json: any) => new ItemValue(json, undefined, "myitem"), "itemvalue");
    Serializer.addProperty("radiogroup", { name: "myitems:myitem[]" });
    try {
      const survey = new SurveyModel({
        elements: [{ type: "radiogroup", name: "q", myitems: [{ value: 1, text: "a", extra: "e" }, { text: "b" }, 3] }]
      });
      const items: Array<ItemValue> = survey.getQuestionByName("q").myitems;
      expect(items.map(item => item.getType()), "types").toEqual(["myitem", "myitem", "myitem"]);
      expect(items.map(item => item.value), "values").toEqual([1, "b", 3]);
      expect(items.map(item => item.text), "texts").toEqual(["a", "b", "3"]);
      expect(items[0].extra, "extra").toBe("e");
      // extra is not serialized for an item created with a type name: as before the item JSON was loaded once.
      expect(items.map(item => item.toJSON()), "toJSON").toEqual([{ value: 1, text: "a" }, { value: "b" }, { value: 3 }]);
    } finally {
      Serializer.removeProperty("radiogroup", "myitems");
      Serializer.removeClass("myitem");
    }
  });
  test("An ItemValue placed in the JSON", () => {
    const survey = new SurveyModel({
      elements: [{ type: "radiogroup", name: "q", choices: [new ItemValue(5, "five"), { value: 6 }] }]
    });
    const choices = survey.getQuestionByName("q").choices;
    expect(choices[0].value, "fromJSON: value").toBe(5);
    expect(choices[0].text, "fromJSON: text").toBe("five");
    expect(choices[1].value, "fromJSON: second value").toBe(6);
    const q = new QuestionRadiogroupModel("q2");
    new JsonObject().toObject({ choices: [new ItemValue(7, "seven")] }, q);
    expect(q.choices[0].value, "toObject: value").toBe(7);
    expect(q.choices[0].text, "toObject: text").toBe("seven");
  });
});

describe("A null item in a JSON array", () => {
  test("a null-only defaultValue loads as an empty value", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q", defaultValue: [null] }] });
    expect(survey.getQuestionByName("q").defaultValue).toEqual([]);
  });
  test.each([
    ["checkbox", { choices: [1, 2] }, 2],
    ["tagbox", { choices: [1, 2] }, 2],
    ["paneldynamic", { templateElements: [{ type: "text", name: "a" }] }, { a: 1 }],
    ["matrixdynamic", { columns: [{ name: "a" }], rowCount: 0 }, { a: 1 }],
  ])("%s defaultValue skips a null item", (type, extra, item) => {
    const create = (defaultValue: any) => new SurveyModel({ elements: [{ type, name: "q", defaultValue, ...extra }] });
    const withNull = create([null, item]);
    const without = create([item]);
    expect(withNull.getQuestionByName("q").value).toEqual(without.getQuestionByName("q").value);
    expect(withNull.data).toEqual(without.data);
  });
  test("a defaultValue without null items is unchanged", () => {
    const survey = new SurveyModel({ elements: [{ type: "checkbox", name: "q", choices: [1, 2], defaultValue: [1, 2] }] });
    expect(survey.getQuestionByName("q").value).toEqual([1, 2]);
  });
  test("structural arrays skip a null item", () => {
    expect(new SurveyModel({ elements: [{ type: "checkbox", name: "q", choices: [1, null, 2] }] })
      .getQuestionByName("q").choices).toHaveLength(2);
    expect(new SurveyModel({ elements: [{ type: "text", name: "a" }, null] }).getAllQuestions()).toHaveLength(1);
    expect(new SurveyModel({ pages: [null, { elements: [{ type: "text", name: "a" }] }] }).pages).toHaveLength(1);
    expect(new SurveyModel({ elements: [{ type: "matrixdynamic", name: "q", columns: [null, { name: "a" }] }] })
      .getQuestionByName("q").columns).toHaveLength(1);
    expect(new SurveyModel({ elements: [{ type: "text", name: "q", validators: [null] }] })
      .getQuestionByName("q").validators).toHaveLength(0);
    expect(new SurveyModel({ triggers: [null] }).triggers).toHaveLength(0);
    expect(new SurveyModel({ calculatedValues: [null] }).calculatedValues).toHaveLength(0);
  });
  test("an undefined item is skipped in a structural array", () => {
    const choices = [1, undefined, 2];
    expect(new SurveyModel({ elements: [{ type: "checkbox", name: "q", choices }] })
      .getQuestionByName("q").choices).toHaveLength(2);
  });
  test("null and undefined items of a custom primitive array property are kept", () => {
    Serializer.addProperty("question", { name: "tags:string[]" });
    try {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "q", tags: ["a", null, "b", undefined] }] });
      expect((<any>survey.getQuestionByName("q")).tags).toEqual(["a", null, "b", undefined]);
    } finally {
      Serializer.removeProperty("question", "tags");
    }
  });
  test("a nested null inside an array defaultValue is kept", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q", defaultValue: [[null]] }] });
    expect(survey.getQuestionByName("q").defaultValue).toEqual([[null]]);
  });
});

describe("A value of the wrong type in the JSON", () => {
  const incorrectErrors = (survey: SurveyModel) => (survey.jsonErrors || []).filter(e => e.type === "incorrectvalue");
  test.each([
    ["question titleLocation", { elements: [{ type: "text", name: "q", title: "T", titleLocation: 1 }] }, "q", "titleLocation"],
    ["text inputType", { elements: [{ type: "text", name: "q", title: "T", inputType: 1 }] }, "q", "inputType"],
    ["survey progressBarLocation", { progressBarLocation: true, title: "T", elements: [{ type: "text", name: "q" }] }, "", "progressBarLocation"],
    ["survey questionErrorLocation", { questionErrorLocation: 1, title: "T", elements: [{ type: "text", name: "q" }] }, "", "questionErrorLocation"],
    ["survey showQuestionNumbers", { showQuestionNumbers: 1, title: "T", elements: [{ type: "text", name: "q" }] }, "", "showQuestionNumbers"],
  ])("a non-string %s loads, keeps its default and is reported", (_, json: any, qName, propName) => {
    const survey = new SurveyModel(json);
    const obj: any = qName ? survey.getQuestionByName(qName) : survey;
    const defaultObj: any = qName ? new QuestionTextModel("q") : new SurveyModel();
    expect(obj[propName]).toBe(defaultObj[propName]);
    expect(obj.title).toBe("T");
    const errors = incorrectErrors(survey);
    expect(errors).toHaveLength(1);
    expect((<any>errors[0]).property.name).toBe(propName);
  });
  test("boolean values the API accepts, and numeric choices, load with no error", () => {
    [true, false].forEach(val => {
      const survey = new SurveyModel({ showProgressBar: val, showQuestionNumbers: val, elements: [{ type: "text", name: "q", indent: 5 }] });
      expect(survey.jsonErrors).toBeFalsy();
      expect(survey.getQuestionByName("q").indent).toBe(5);
    });
  });
  test("a set property such as acceptedCategories keeps an array value", () => {
    const survey = new SurveyModel({ elements: [{ type: "file", name: "q", acceptedCategories: ["image", "video"] }] });
    expect(survey.jsonErrors).toBeFalsy();
    expect((<any>survey.getQuestionByName("q")).acceptedCategories).toEqual(["image", "video"]);
  });
  test("a numeric question, page and panel name loads as a string, and {5} finds the question", () => {
    const survey = new SurveyModel({
      pages: [{ name: 1, elements: [
        { type: "panel", name: 2, elements: [{ type: "text", name: 5 }] },
        { type: "text", name: "q2", visibleIf: "{5} = 'a'" },
      ] }],
    });
    expect(survey.pages[0].name).toBe("1");
    expect(survey.getPanelByName("2")).toBeTruthy();
    const q = survey.getQuestionByName("5");
    expect(q.name).toBe("5");
    expect(survey.getQuestionByName("q2").isVisible).toBe(false);
    q.value = "a";
    expect(survey.getQuestionByName("q2").isVisible).toBe(true);
    expect(survey.data).toEqual({ "5": "a" });
  });
  test("a name of 0 loads as \"0\", and a boolean or object name loads as no name", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: 0 }, { type: "text", name: true }, { type: "text", name: {} }, { type: "text", name: "q4" },
    ] });
    const questions = survey.getAllQuestions();
    expect(questions).toHaveLength(4);
    expect(questions.map(q => q.name)).toEqual(["0", "", "", "q4"]);
  });
  test("effectiveColSpan from JSON or the Serializer goes to colSpan", () => {
    const survey = new SurveyModel({ gridLayoutEnabled: true, elements: [
      { type: "text", name: "q1", effectiveColSpan: 2 },
      { type: "panel", name: "p1", effectiveColSpan: 2, elements: [{ type: "text", name: "q2" }] },
      { type: "text", name: "q3" },
    ] });
    const q1 = survey.getQuestionByName("q1");
    const panel = survey.getPanelByName("p1");
    expect(q1.colSpan).toBe(2);
    expect(panel.colSpan).toBe(2);
    expect(q1.toJSON()).toEqual({ name: "q1", colSpan: 2 });
    const q3 = survey.getQuestionByName("q3");
    Serializer.findProperty("text", "effectiveColSpan").setValue(q3, 2, null);
    expect(q3.colSpan).toBe(2);
    expect(new SurveyModel({ pages: [{ name: "p1", effectiveColSpan: 2, elements: [{ type: "text", name: "q" }] }] }).pages).toHaveLength(1);
  });
  test("a page name that does not resolve leaves the question on its page", () => {
    const survey = new SurveyModel({ pages: [
      { name: "p1", elements: [{ type: "text", name: "q1", page: "missing", title: "T" }] },
      { name: "p2", elements: [{ type: "text", name: "q2", page: "p1" }] },
    ] });
    const q1 = survey.getQuestionByName("q1");
    expect(q1.page.name).toBe("p1");
    expect(q1.title).toBe("T");
    expect(survey.getQuestionByName("q2").page.name).toBe("p1");
  });
  test("a page loaded later in the JSON cannot be reached, so the question stays where it is", () => {
    const survey = new SurveyModel({ pages: [
      { name: "p1", elements: [{ type: "text", name: "q1", page: "p2" }] },
      { name: "p2", elements: [{ type: "text", name: "q2" }] },
    ] });
    expect(survey.getQuestionByName("q1").page.name).toBe("p1");
  });
  test("a numeric sjsVersion loads", () => {
    const survey = new SurveyModel({ sjsVersion: 3, elements: [{ type: "text", name: "q" }] });
    expect(survey.getAllQuestions()).toHaveLength(1);
  });
});

describe("Serializer.isCreatableClass and JsonObjectProperty.getObjClassName", () => {
  test("isCreatableClass answers whether createClass builds an object", () => {
    expect(["buttongroup", "flowpanel", "imagemap", "text", "Text"].map(name => Serializer.isCreatableClass(name)),
      "registered classes with a creator").toEqual([true, true, true, true, true]);
    expect(["", "nosuchclass", "constructor", undefined, null, 5].map(name => Serializer.isCreatableClass(<any>name)),
      "nothing to create, no throw").toEqual([false, false, false, false, false, false]);
    expect(Serializer.isCreatableClass("question"), "a class with no creator in its chain").toBe(false);
    expect(!!Serializer.createClass("question"), "createClass agrees").toBe(false);
  });
  test("isCreatableClass and createClass find a creator on an ancestor", () => {
    Serializer.addClass("textwithoutcreator", [], undefined, "text");
    try {
      expect(Serializer.isCreatableClass("textwithoutcreator")).toBe(true);
      const obj = Serializer.createClass("textwithoutcreator");
      expect(obj.getType(), "created by the text creator as a custom type").toBe("textwithoutcreator");
      expect(obj.getTemplate(), "rendered as a text question").toBe("text");
    } finally {
      Serializer.removeClass("textwithoutcreator");
    }
  });
  test("getObjClassName completes a JSON type with classNamePart", () => {
    const triggers = Serializer.findProperty("survey", "triggers");
    expect(triggers.getObjClassName("setvalue"), "short name").toBe("setvaluetrigger");
    expect(triggers.getObjClassName("SetValueTrigger"), "full name, lower-cased").toBe("setvaluetrigger");
    expect(triggers.getObjClassName("triggerx"), "the part anywhere in the name is kept as is").toBe("triggerx");
    expect(triggers.getObjClassName(""), "empty").toBe("");
    expect(triggers.getObjClassName(undefined as any), "no type").toBeUndefined();
    expect(Serializer.findProperty("question", "validators").getObjClassName("expression")).toBe("expressionvalidator");
  });
  test("getObjClassName: the property's className wins over the JSON type", () => {
    const choices = Serializer.findProperty("selectbase", "choices");
    expect(!!choices.className, "an array of a class").toBe(true);
    expect(choices.getObjClassName("anything")).toBe(choices.className.toLowerCase());
    expect(Serializer.findProperty("question", "name").getObjClassName("Text"), "no className and no part").toBe("text");
  });
});

class EmptyArrayOwner extends Base {
  public itemsDefined: boolean = false;
  public getType(): string { return "emptyarrayowner"; }
  public get items(): Array<string> { return this.getPropertyValue("items", []); }
  public set items(val: Array<string>) { this.setPropertyValue("items", val); }
  public get other(): Array<string> { return this.getPropertyValue("other", []); }
  public set other(val: Array<string>) { this.setPropertyValue("other", val); }
}
describe("JsonObject: serializeEmptyArray", () => {
  test("serializeEmptyArray writes an empty array that onSerializeValue gives; other arrays keep skipping it", () => {
    Serializer.addClass("emptyarrayowner", [
      { name: "items:string[]", serializeEmptyArray: true, onSerializeValue: (obj: EmptyArrayOwner): any => obj.itemsDefined ? obj.items : undefined },
      { name: "other:string[]", onSerializeValue: (obj: EmptyArrayOwner): any => obj.other }
    ], () => new EmptyArrayOwner());
    try {
      const obj = new EmptyArrayOwner();
      let json: any = new JsonObject().toJsonObject(obj);
      expect("items" in json, "#1: undefined from onSerializeValue writes nothing").toBe(false);
      obj.itemsDefined = true;
      json = new JsonObject().toJsonObject(obj);
      expect(json.items, "#2").toEqual([]);
      expect("other" in json, "#3: no attribute, no empty array").toBe(false);
      obj.items = ["a"];
      expect(new JsonObject().toJsonObject(obj).items, "#4").toEqual(["a"]);
    } finally {
      Serializer.removeClass("emptyarrayowner");
    }
  });
});
