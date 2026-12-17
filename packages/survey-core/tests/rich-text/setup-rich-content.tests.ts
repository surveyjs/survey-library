import { describe, expect, test } from "vitest";
import "../../src/survey";
import { JsonObjectProperty, Serializer } from "../../src/jsonobject";
import { setupRichContent } from "../../src/rich-text/setup-rich-content";

function typesOf(className: string): Array<{ prop: JsonObjectProperty, type: string }> {
  const cls = Serializer.findClass(className);
  const props = cls ? cls.properties : [];
  const saved = [];
  for (let i = 0; i < props.length; i++) saved.push({ prop: props[i], type: props[i].type });
  return saved;
}

function restore(saved: Array<{ prop: JsonObjectProperty, type: string }>): void {
  for (let i = 0; i < saved.length; i++) {
    if (saved[i].prop.type !== saved[i].type) saved[i].prop.type = saved[i].type;
  }
}

describe("setupRichContent", () => {
  test("a markdown string becomes inlinehtml and a markdown text becomes html", () => {
    const saved = typesOf("survey").concat(typesOf("page"), typesOf("panelbase"));
    try {
      setupRichContent("survey", "page");

      expect(Serializer.findProperty("survey", "title").type).toBe("inlinehtml");
      expect(Serializer.findProperty("survey", "description").type).toBe("html");
      expect(Serializer.findProperty("survey", "completedHtml").type).toBe("html");
      expect(Serializer.findProperty("survey", "startSurveyText").type).toBe("string");
      expect(Serializer.findProperty("survey", "pagePrevText").type).toBe("string");
      expect(Serializer.findProperty("survey", "locale").type).toBe("string");
      expect(Serializer.findProperty("survey", "width").type).toBe("string");

      expect(Serializer.findProperty("page", "title").type).toBe("html");
      expect(Serializer.findProperty("page", "description").type).toBe("html");
      expect(Serializer.findProperty("page", "navigationTitle").type).toBe("inlinehtml");
      expect(Serializer.findProperty("page", "navigationDescription").type).toBe("string");
      expect(Serializer.findProperty("panelbase", "title").type).toBe("text");
    } finally {
      restore(saved);
    }
  });

  test("an unknown class is ignored and a second call leaves the new types in place", () => {
    const saved = typesOf("survey");
    try {
      setupRichContent("missing-class");
      expect(Serializer.findProperty("survey", "title").type).toBe("string");
      setupRichContent("survey");
      setupRichContent("survey");
      expect(Serializer.findProperty("survey", "title").type).toBe("inlinehtml");
      expect(Serializer.findProperty("survey", "description").type).toBe("html");
    } finally {
      restore(saved);
    }
  });

  test("no arguments covers every serializer class", () => {
    const names = Serializer.getAllClasses();
    const saved = [];
    for (let i = 0; i < names.length; i++) saved.push(...typesOf(names[i]));
    try {
      setupRichContent();
      expect(Serializer.findProperty("itemvalue", "text").type).toBe("inlinehtml");
      expect(Serializer.findProperty("itemvalue", "value").type).toBe("string");
      expect(Serializer.findProperty("question", "title").type).toBe("html");
      expect(Serializer.findProperty("question", "description").type).toBe("html");
      expect(Serializer.findProperty("question", "commentText").type).toBe("inlinehtml");
      expect(Serializer.findProperty("question", "requiredErrorText").type).toBe("text");
      expect(Serializer.findProperty("question", "name").type).toBe("string");
      expect(Serializer.findProperty("survey", "locale").type).toBe("string");
      expect(Serializer.findProperty("text", "placeholder").type).toBe("string");
      expect(Serializer.findProperty("text", "minErrorText").type).toBe("inlinehtml");
      expect(Serializer.findProperty("signaturepad", "placeholder").type).toBe("html");
      expect(Serializer.findProperty("text", "dataList").type).toBe("string[]");
    } finally {
      restore(saved);
    }
  });

  test("a localizable custom property stays plain: its string is created with useMarkdown false", () => {
    Serializer.addProperty("survey", { name: "promo", serializationProperty: "locPromo" });
    Serializer.addProperty("survey", { name: "notes:text", serializationProperty: "locNotes" });
    Serializer.addProperty("survey", { name: "code" });
    const saved = typesOf("survey");
    try {
      setupRichContent("survey");
      expect(Serializer.findProperty("survey", "promo").type).toBe("string");
      expect(Serializer.findProperty("survey", "notes").type).toBe("text");
      expect(Serializer.findProperty("survey", "code").type).toBe("string");
    } finally {
      restore(saved);
      Serializer.removeProperty("survey", "promo");
      Serializer.removeProperty("survey", "notes");
      Serializer.removeProperty("survey", "code");
    }
  });
});
