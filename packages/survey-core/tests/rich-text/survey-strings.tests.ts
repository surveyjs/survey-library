import { describe, expect, test } from "vitest";
import { LocalizableString } from "../../src/localizablestring";
import { PageModel } from "../../src/page";
import { PanelModel } from "../../src/panel";
import { Serializer } from "../../src/jsonobject";
import { QuestionTextModel } from "../../src/question_text";
import { SurveyModel } from "../../src/survey";
import { RichText, setupRichContent } from "../../src/rich-text/index";
import "../../src/question_checkbox";
import "../../src/question_imagepicker";
import "../../src/question_matrixdynamic";
import "../../src/question_multipletext";
import "../../src/question_paneldynamic";
import "../../src/question_datetimepicker";

const stringsJson = {
  title: "Rich text <strong>demo</strong>",
  description: "<p>Survey description with <em>italic</em> text.</p><p>Second paragraph.</p>",
  elements: [
    {
      type: "text", name: "s1",
      title: "Title with <em>italic</em>, <strong>bold</strong>, <s>strike</s> and <a href=\"https://surveyjs.io\">a link</a>",
      description: "<p>Line one<br>Line two</p><ul><li>item one</li><li>item two</li></ul>"
    },
    {
      type: "radiogroup", name: "s2", title: "Plain title",
      choices: [
        { value: "bold", text: "<strong>Bold</strong> choice" },
        { value: "plain", text: "Plain choice" },
        { value: "markdown", text: "Markdown **is not** rendered" },
        { value: "tom", text: "Tom & Jerry" }
      ]
    },
    { type: "text", name: "s3", title: "Raw <b>html</b> and <script>alert(1)</script>" },
    { type: "text", name: "s4", title: "<a href=\"javascript:alert(1)\">js link</a>" },
    { type: "text", name: "s5", title: "Table", description: "<table><tr><td>a</td><td>b</td></tr><tr><td>1</td><td>2</td></tr></table>" },
    { type: "text", name: "s6", title: "<ul><li>a list</li><li>in a title</li></ul>" },
    { type: "text", name: "s7", title: "Styled string", description: "<p style=\"color:red\">Red</p><table><tr><td>cell</td></tr></table>" },
    { type: "text", name: "s8", title: "Plain multi-line description", description: "Plain line one\nPlain line two" }
  ]
};

function htmlOf(loc: LocalizableString): string {
  return loc.hasHtml ? loc.html : loc.renderedHtml;
}

// The same opt-in the creator example uses. Question description stays "text".
function withRichTypes(run: () => void): void {
  const questionTitle = Serializer.findProperty("question", "title");
  const surveyDescription = Serializer.findProperty("survey", "description");
  const pageDescription = Serializer.findProperty("page", "description");
  const choiceText = Serializer.findProperty("itemvalue", "text");
  const previous = [questionTitle.type, surveyDescription.type, pageDescription.type, choiceText.type];
  questionTitle.type = "inlinehtml";
  surveyDescription.type = "html";
  pageDescription.type = "html";
  choiceText.type = "inlinehtml";
  try {
    run();
  } finally {
    questionTitle.type = previous[0];
    surveyDescription.type = previous[1];
    pageDescription.type = previous[2];
    choiceText.type = previous[3];
  }
}

describe("survey strings", () => {
  test("loading the plugin does not render strings as HTML", () => {
    const survey = new SurveyModel(stringsJson);
    const title = survey.getQuestionByName("s1").locTitle;
    expect(title.hasHtml).toBe(false);
    expect(title.renderedHtml).toContain("<em>italic</em>");
    expect((RichText as any).renderStringHandler).toBeUndefined();
  });

  test("html renders as a block and inlinehtml as one line, with no handler", () => {
    withRichTypes(() => {
      const survey = new SurveyModel(stringsJson);

      expect(survey.locTitle.hasHtml).toBe(false);
      expect(survey.locTitle.renderedHtml).toContain("<strong>demo</strong>");
      expect(survey.locDescription.html).toBe("<p>Survey description with <em>italic</em> text.</p><p>Second paragraph.</p>");

      const s1 = survey.getQuestionByName("s1");
      expect(s1.locTitle.html).toContain("<strong>bold</strong>");
      expect(s1.locTitle.html).toContain("target=\"_blank\"");
      expect(s1.locTitle.html).toContain("rel=\"noopener noreferrer\"");
      expect(s1.locDescription.hasHtml).toBe(false);
      expect(s1.locDescription.renderedHtml).toContain("<ul>");

      const s6 = survey.getQuestionByName("s6");
      expect(s6.locTitle.html).toBe("a list<br>in a title");

      const s2 = survey.getQuestionByName("s2") as any;
      expect(s2.choices[0].value).toBe("bold");
      expect(s2.choices[0].locText.html).toBe("<strong>Bold</strong> choice");
      expect(s2.choices[2].locText.hasHtml).toBe(false);
      expect(s2.choices[2].locText.renderedHtml).toBe("Markdown **is not** rendered");
      expect(s2.choices[3].locText.hasHtml).toBe(false);
      expect(s2.choices[3].locText.renderedHtml).toBe("Tom & Jerry");
    });
  });

  test("plain text and a plain multi-line description", () => {
    const survey = new SurveyModel(stringsJson);
    const s8 = survey.getQuestionByName("s8");
    expect(s8.locDescription.hasHtml).toBe(false);
    expect(s8.locDescription.renderedHtml).toBe("Plain line one\nPlain line two");
    expect(survey.getQuestionByName("s2").locTitle.hasHtml).toBe(false);
    expect(htmlOf(survey.getQuestionByName("s2").locTitle)).toBe("Plain title");
  });

  test("a handler can replace the automatic HTML, and removing it restores that HTML", () => {
    withRichTypes(() => {
      const survey = new SurveyModel(stringsJson);
      const passThrough = (sender: SurveyModel, options: any): void => {
        options.html = options.text;
      };
      expect(survey.getQuestionByName("s6").locTitle.html).toBe("a list<br>in a title");
      survey.onTextMarkdown.add(passThrough);
      const title = survey.getQuestionByName("s6").locTitle;
      expect(title.html).toContain("<ul>");
      survey.onTextMarkdown.remove(passThrough);
      expect(title.html).toBe("a list<br>in a title");
    });
  });

  test("disallowed markup is dropped on display and does not run", () => {
    withRichTypes(() => {
      const survey = new SurveyModel(stringsJson);
      const s3 = survey.getQuestionByName("s3").locTitle.html;
      expect(s3).toBe("Raw <strong>html</strong> and");
      expect(s3).not.toContain("script");
      expect(survey.getQuestionByName("s4").locTitle.html).toBe("js link");
      expect(survey.getQuestionByName("s5").locDescription.hasHtml).toBe(false);

      survey.description = "<table><tr><td>a</td><td>b</td></tr><tr><td>1</td><td>2</td></tr></table>";
      expect(survey.locDescription.html).toBe("<p>a</p><p>b</p><p>1</p><p>2</p>");
      survey.description = "<p style=\"color:red\">Red</p><table><tr><td>cell</td></tr></table>";
      const styled = survey.locDescription.html;
      expect(styled).not.toContain("style");
      expect(styled).not.toContain("color");
      expect(styled).toContain("Red");
      expect(styled).toContain("cell");
    });
  });

  test("a customer can sanitize some strings and pass the rest through", () => {
    withRichTypes(() => {
      const survey = new SurveyModel(stringsJson);
      survey.onTextMarkdown.add((sender, options) => {
        if (options.name === "title") options.html = "[handler] " + RichText.sanitizeHtml(options.text, { inline: true });
      });
      const s1 = survey.getQuestionByName("s1");
      expect(s1.locTitle.html.indexOf("[handler] ")).toBe(0);
      expect(s1.locTitle.html).toContain("<strong>bold</strong>");
      expect(s1.locDescription.hasHtml).toBe(false);
      expect(s1.locDescription.renderedHtml).toContain("<ul>");
    });
  });

  test("a pass-through handler is left alone", () => {
    const survey = new SurveyModel(stringsJson);
    survey.onTextMarkdown.add((sender, options) => {
      options.html = options.text;
    });
    const description = survey.getQuestionByName("s7").locDescription.html;
    expect(description).toContain("color:red");
    expect(description).toContain("<table>");
  });

  test("a string that does not use markdown is untouched", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q", isRequired: true, requiredErrorText: "<b>need</b> this" }]
    });
    const question = survey.getQuestionByName("q");
    expect(question.locRequiredErrorText.useMarkdown).toBeFalsy();
    expect(question.locRequiredErrorText.hasHtml).toBe(false);
    expect(question.locRequiredErrorText.renderedHtml).toBe("<b>need</b> this");
  });

  test("the facade has none of the removed converter names", () => {
    const names = [
      "renderStringHandler", "textMarkdownHandler", "htmlToMarkdownHandler", "valueToHtml", "htmlToValue",
      "markdownToHtml", "htmlToMarkdown", "isLossless", "getUnsupportedMarkdown", "registerFormat", "getFormat"
    ];
    for (let i = 0; i < names.length; i++) {
      expect((RichText as any)[names[i]], names[i]).toBeUndefined();
    }
  });
});

describe("special choice items", () => {
  // None, Other, Refuse, Don't know and Select All keep their text in a question property
  // (noneText, otherText...), while the localizable string belongs to the item.
  test("render and edit as their question's property, like a regular choice", () => {
    const classes = ["itemvalue", "selectbase", "checkbox"];
    const saved = [];
    classes.forEach(name => Serializer.findClass(name).properties.forEach(prop => saved.push({ prop: prop, type: prop.type })));
    try {
      setupRichContent(...classes);
      const survey = new SurveyModel({
        elements: [{
          type: "checkbox", name: "q", choices: [{ value: 1, text: "<strong>One</strong>" }],
          showNoneItem: true, noneText: "<strong>None</strong>",
          showOtherItem: true, otherText: "<strong>Other</strong> (describe)",
          showRefuseItem: true, refuseText: "<em>Refuse</em>",
          showDontKnowItem: true, dontKnowText: "<em>Don't know</em>",
          showSelectAllItem: true, selectAllText: "<strong>All</strong>"
        }]
      });
      const q = survey.getQuestionByName("q") as any;
      expect(q.choices[0].locText.html).toBe("<strong>One</strong>");
      const expected = {
        noneItem: "<strong>None</strong>",
        otherItem: "<strong>Other</strong> (describe)",
        refuseItem: "<em>Refuse</em>",
        dontKnowItem: "<em>Don't know</em>",
        selectAllItem: "<strong>All</strong>"
      };
      Object.keys(expected).forEach(key => {
        const locText = q[key].locText;
        expect(locText.hasHtml, key).toBe(true);
        expect(locText.html, key).toBe(expected[key]);
        expect(RichText.getStringEditMode(locText.owner, locText.name, locText), key).toBe("inline");
      });
    } finally {
      saved.forEach(item => item.prop.type = item.type);
    }
  });
});

describe("error messages", () => {
  const errorsJson = {
    elements: [
      { type: "text", name: "regex", validators: [{ type: "regex", regex: "^\\d+$", text: "<strong>Digits</strong> only" }] },
      { type: "text", name: "defaultText", validators: [{ type: "email" }] },
      { type: "text", name: "min", inputType: "number", min: 5, minErrorText: "<em>At least</em> {0}" },
      { type: "checkbox", name: "other", choices: [1], showOtherItem: true, otherErrorText: "<strong>Describe</strong> it" },
      { type: "text", name: "required", isRequired: true, requiredErrorText: "<b>need</b> this" }
    ]
  };
  function validatedSurvey(): SurveyModel {
    const survey = new SurveyModel(errorsJson);
    survey.setValue("regex", "abc");
    survey.setValue("defaultText", "abc");
    survey.setValue("min", 2);
    survey.setValue("other", ["other"]);
    survey.validate(true);
    return survey;
  }
  function errorText(survey: SurveyModel, name: string): LocalizableString {
    const errors = survey.getQuestionByName(name).errors;
    expect(errors.length, name).toBe(1);
    return errors[0].locText;
  }
  function withRichErrorTypes(run: () => void): void {
    const classes = ["surveyvalidator", "selectbase", "text"];
    const saved = [];
    classes.forEach(name => Serializer.findClass(name).properties.forEach(prop => saved.push({ prop: prop, type: prop.type })));
    try {
      setupRichContent(...classes);
      run();
    } finally {
      saved.forEach(item => item.prop.type = item.type);
    }
  }

  test("an error renders as HTML when the property its text comes from is rich", () => {
    withRichErrorTypes(() => {
      const survey = validatedSurvey();
      expect(errorText(survey, "regex").html).toBe("<strong>Digits</strong> only");
      expect(errorText(survey, "min").html).toBe("<em>At least</em> 5");
      expect(errorText(survey, "other").html).toBe("<strong>Describe</strong> it");
      const defaultText = errorText(survey, "defaultText");
      expect(defaultText.hasHtml).toBe(false);
      expect(defaultText.renderedHtml).toBe("Please enter a valid e-mail address.");
    });
  });

  test("an error stays plain text when its property is not rich", () => {
    const survey = validatedSurvey();
    ["regex", "min", "other"].forEach(name => expect(errorText(survey, name).hasHtml, name).toBe(false));
    expect(errorText(survey, "regex").renderedHtml).toBe("<strong>Digits</strong> only");
    withRichErrorTypes(() => {
      const required = errorText(validatedSurvey(), "required");
      expect(required.hasHtml).toBe(false);
      expect(required.renderedHtml).toBe("<b>need</b> this");
      expect(required.allowLineBreaks).toBe(false);
    });
  });

  test("a validator's own text renders as the validator's property", () => {
    withRichErrorTypes(() => {
      const survey = new SurveyModel(errorsJson);
      const validator = survey.getQuestionByName("regex").validators[0];
      expect(validator.locText.html).toBe("<strong>Digits</strong> only");
    });
  });

  test("a datetimepicker error renders as HTML when its property is rich", () => {
    const saved = Serializer.findClass("datetimepicker").properties.map(prop => ({ prop: prop, type: prop.type }));
    try {
      setupRichContent("datetimepicker");
      const survey = new SurveyModel({
        elements: [
          { type: "datetimepicker", name: "min", min: "2026-11-05", minErrorText: "<em>Not before</em> {0}" },
          { type: "datetimepicker", name: "max", max: "2026-11-20", maxErrorText: "<em>Not after</em> {0}" },
          { type: "datetimepicker", name: "range", selectionMode: "range", rangeErrorText: "<strong>Wrong</strong> range" }
        ]
      });
      survey.setValue("min", "2026-11-01");
      survey.setValue("max", "2026-11-25");
      const range = <any>survey.getQuestionByName("range");
      range.startInputValue = "11/20/2026";
      range.endInputValue = "11/12/2026";
      survey.validate(true);
      expect(survey.getQuestionByName("min").errors[0].locText.html).toBe("<em>Not before</em> 11/05/2026");
      expect(survey.getQuestionByName("max").errors[0].locText.html).toBe("<em>Not after</em> 11/20/2026");
      expect(range.errors[0].locText.html).toBe("<strong>Wrong</strong> range");
    } finally {
      saved.forEach(item => item.prop.type = item.type);
    }
  });
});

describe("edit mode follows the serializer type", () => {
  test("html stays a block and inlinehtml flattens it, text stays plain", () => {
    withRichTypes(() => {
      const question = new QuestionTextModel("q");
      question.title = "<div>one</div><div>two</div>";
      const survey = new SurveyModel();
      survey.addNewPage("p");
      survey.pages[0].addElement(question);
      expect(question.locTitle.html).toBe("one<br>two");

      survey.description = "<div>one</div><div>two</div>";
      expect(survey.locDescription.html).toBe("<p>one</p><p>two</p>");
      expect(survey.locTitle.hasHtml).toBe(false);

      const page = new PageModel("page");
      expect(RichText.getStringEditMode(page, "description", page.locDescription)).toBe("block");
      expect(RichText.getStringEditMode(page, "title", page.locTitle)).toBe("none");
      const panel = new PanelModel("panel");
      expect(RichText.getStringEditMode(panel, "description", panel.locDescription)).toBe("none");
    });
  });
});

describe("rich strings of nested objects", () => {
  const html = "<strong>x</strong> y";
  const json = {
    elements: [
      { type: "imagepicker", name: "images", choices: [{ value: 1, text: html }] },
      { type: "matrixdynamic", name: "matrix", columns: [{ name: "col", title: html, cellType: "text" }], rowCount: 1 },
      { type: "multipletext", name: "texts", items: [{ name: "item", title: html }] },
      {
        type: "paneldynamic", name: "panels", panelCount: 1, templateTitle: html, templateDescription: html,
        templateElements: [{ type: "panel", name: "inner", title: html, elements: [{ type: "text", name: "q", title: html }] }]
      }
    ]
  };
  function withRich(classes: string[], run: (survey: SurveyModel) => void): void {
    const saved: Array<{ prop: any, type: string }> = [];
    classes.forEach(name => Serializer.findClass(name).properties.forEach(prop => saved.push({ prop: prop, type: prop.type })));
    try {
      setupRichContent(...classes);
      run(new SurveyModel(json));
    } finally {
      saved.forEach(item => item.prop.type = item.type);
    }
  }
  function strings(survey: SurveyModel): { [name: string]: LocalizableString } {
    const get = (name: string): any => survey.getQuestionByName(name);
    const panel = get("panels").panels[0];
    return {
      image: get("images").choices[0].locText,
      column: get("matrix").columns[0].locTitle,
      item: get("texts").items[0].locTitle,
      panelTitle: panel.locTitle,
      panelDescription: panel.locDescription,
      innerPanel: panel.elements[0].locTitle,
      innerQuestion: panel.questions[0].locTitle
    };
  }
  function richNames(survey: SurveyModel): string[] {
    const all = strings(survey);
    return Object.keys(all).filter(name => all[name].hasHtml);
  }

  test("each one follows the property it was declared with", () => {
    withRich(["itemvalue"], survey => expect(richNames(survey)).toEqual(["image"]));
    withRich(["matrixdropdowncolumn"], survey => expect(richNames(survey)).toEqual(["column"]));
    withRich(["multipletextitem"], survey => expect(richNames(survey)).toEqual(["item"]));
    withRich(["paneldynamic"], survey => expect(richNames(survey)).toEqual(["panelTitle", "panelDescription"]));
    withRich(["panelbase"], survey => expect(richNames(survey)).toEqual(["innerPanel"]));
    withRich(["question"], survey => expect(richNames(survey)).toEqual(["innerQuestion"]));
  });

  test("the edit mode follows the same property", () => {
    withRich(["matrixdropdowncolumn", "multipletextitem", "paneldynamic"], survey => {
      const mode = (loc: LocalizableString): string => RichText.getStringEditMode(<any>loc.owner, loc.name, loc);
      const all = strings(survey);
      ["column", "item", "panelTitle", "panelDescription"].forEach(name => expect(mode(all[name]), name).not.toBe("none"));
      expect(mode((survey.getQuestionByName("panels") as any).template.locTitle)).not.toBe("none");
      ["innerPanel", "innerQuestion"].forEach(name => expect(mode(all[name]), name).toBe("none"));
    });
  });

  test("a character reference without tags renders as its character", () => {
    withRichTypes(() => {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "q", title: "AT&amp;T" }, { type: "text", name: "q2", title: "a&lt;b" }] });
      expect(survey.getQuestionByName("q").locTitle.html).toBe("AT&amp;T");
      expect(survey.getQuestionByName("q2").locTitle.html).toBe("a&lt;b");
    });
  });
});
