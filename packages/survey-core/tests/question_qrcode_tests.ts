import qrcode from "qrcode-generator";
import { QuestionQrCodeModel } from "../src/question_qrcode";
import { SurveyModel } from "../src/survey";
import { Serializer } from "../src/jsonobject";
import { ElementFactory, QuestionFactory } from "../src/questionfactory";
import { createQrCodeMatrix, createQrCodeSvg, createQrCodeSvgDataUrl, createQrCodePngDataUrl } from "../src/utils/qrcode";

import { test, expect, vi } from "vitest";

const svgFromDataUrl = (url: string): string => decodeURIComponent(url.substring(url.indexOf(",") + 1));

test("qrcode: serialization", () => {
  const survey = new SurveyModel({
    elements: [{ type: "qrcode", name: "q1", text: "https://surveyjs.io", qrSize: 150, altText: "Open the survey" }]
  });
  const q = <QuestionQrCodeModel>survey.getQuestionByName("q1");
  expect(q.getType()).toBe("qrcode");
  expect(q.text).toBe("https://surveyjs.io");
  expect(q.qrSize).toBe(150);
  expect(q.altText).toBe("Open the survey");
  expect(q.toJSON()).toEqual({ name: "q1", text: "https://surveyjs.io", qrSize: 150, altText: "Open the survey" });

  const q2 = new QuestionQrCodeModel("q2");
  expect(q2.qrSize).toBe(200);
  expect(q2.version).toBe(0);
  expect(q2.errorCorrection).toBe("M");
  expect(q2.margin).toBe(4);
  expect(q2.toJSON()).toEqual({ name: "q2" });
  expect(Serializer.findProperty("qrcode", "text").isLocalizable).toBe(true);
  ["version", "errorCorrection", "margin"].forEach(name => {
    expect(Serializer.findProperty("qrcode", name).visible).toBe(false);
  });

  const q3 = new SurveyModel({
    elements: [{ type: "qrcode", name: "q3", text: "A", version: 1, errorCorrection: "H", margin: 2 }]
  }).getQuestionByName("q3");
  expect(q3.toJSON()).toEqual({ name: "q3", text: "A", version: 1, errorCorrection: "H", margin: 2 });
});

test("qrcode: registered, but not shown in toolbox by default", () => {
  expect(ElementFactory.Instance.getAllTypes()).toContain("qrcode");
  expect(ElementFactory.Instance.getAllToolboxTypes()).not.toContain("qrcode");
  expect(QuestionFactory.Instance.createQuestion("qrcode", "q1").getType()).toBe("qrcode");
});

test("qrcode: localized text", () => {
  const survey = new SurveyModel({
    elements: [{ type: "qrcode", name: "q1", text: { default: "https://surveyjs.io/en", de: "https://surveyjs.io/de" } }]
  });
  const q = <QuestionQrCodeModel>survey.getQuestionByName("q1");
  expect(q.renderedText).toBe("https://surveyjs.io/en");
  survey.locale = "de";
  expect(q.renderedText).toBe("https://surveyjs.io/de");
  survey.locale = "";
});

test("qrcode: rendered image", () => {
  const q = new QuestionQrCodeModel("q1");
  expect(q.renderedImageUrl).toBe("");
  expect(q.hasQrCode).toBe(false);
  q.text = "https://surveyjs.io";
  expect(q.hasQrCode).toBe(true);
  expect(q.renderedImageUrl.indexOf("data:image/svg+xml;charset=utf-8,")).toBe(0);
  const svg = svgFromDataUrl(q.renderedImageUrl);
  expect(svg.indexOf("width=\"200\" height=\"200\"") > -1).toBe(true);
  q.qrSize = 120;
  expect(svgFromDataUrl(q.renderedImageUrl).indexOf("width=\"120\" height=\"120\"") > -1).toBe(true);
  expect(q.renderedImageUrl).toBe(q.renderedImageUrl);
});

test("qrcode: altText falls back to the encoded text", () => {
  const q = new QuestionQrCodeModel("q1");
  q.text = "https://surveyjs.io";
  expect(q.renderedAltText).toBe("https://surveyjs.io");
  q.altText = "Survey link";
  expect(q.renderedAltText).toBe("Survey link");
});

test("qrcode: text with a question value", () => {
  const survey = new SurveyModel({
    elements: [
      { type: "text", name: "ticket" },
      { type: "qrcode", name: "q1", text: "https://example.com/tickets/{ticket}" }
    ]
  });
  const q = <QuestionQrCodeModel>survey.getQuestionByName("q1");
  const urls: Array<string> = [];
  urls.push(q.renderedImageUrl);
  expect(q.renderedText).toBe("https://example.com/tickets/");
  survey.setValue("ticket", "A-15");
  expect(q.renderedText).toBe("https://example.com/tickets/A-15");
  urls.push(q.renderedImageUrl);
  expect(urls[0]).not.toBe(urls[1]);
  expect(urls[1]).toBe(createQrCodeSvgDataUrl("https://example.com/tickets/A-15", { size: 200 }));
});

test("qrcode: too long text", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const q = new QuestionQrCodeModel("q1");
    q.text = "a".repeat(3000);
    expect(q.renderedImageUrl).toBe("");
    expect(q.hasQrCode).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("\"q1\"");
    expect(createQrCodeMatrix("a".repeat(3000))).toBeNull();
  } finally {
    warn.mockRestore();
  }
});

test("qrcode: version, error correction and margin", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const q = new QuestionQrCodeModel("q1");
  q.text = "https://surveyjs.io";
  const auto = q.renderedImageUrl;
  q.errorCorrection = "H";
  expect(q.renderedImageUrl).not.toBe(auto);
  q.errorCorrection = "M";
  q.margin = 0;
  expect(svgFromDataUrl(q.renderedImageUrl)).toContain("viewBox=\"0 0 25 25\"");
  q.margin = 4;
  q.version = 1;
  expect(q.renderedImageUrl).toBe("");
  expect(q.renderedVersion).toBe(1);
  q.version = 99;
  expect(q.renderedVersion).toBe(0);
  expect(q.hasQrCode).toBe(true);
  warn.mockRestore();
});

test("createQrCodeMatrix: version and error correction", () => {
  expect(createQrCodeMatrix("A", { version: 1 }).length).toBe(21);
  expect(createQrCodeMatrix("https://surveyjs.io", { version: 1 })).toBeNull();
  expect(createQrCodeMatrix("https://surveyjs.io", { errorCorrection: "H" })).not.toEqual(createQrCodeMatrix("https://surveyjs.io"));
  expect(createQrCodeMatrix("https://surveyjs.io", { version: 99, errorCorrection: "nope" as any })).toEqual(createQrCodeMatrix("https://surveyjs.io"));
});

test("createQrCodeMatrix: size and finder patterns", () => {
  expect(createQrCodeMatrix("")).toBeNull();
  // 19 bytes need version 2 at the M error correction level: 25 modules
  const matrix = createQrCodeMatrix("https://surveyjs.io");
  expect(matrix.length).toBe(25);
  matrix.forEach(row => expect(row.length).toBe(25));
  const last = matrix.length - 1;
  [[0, 0], [0, last], [last, 0], [6, 6], [6, last - 6], [last - 6, 6]].forEach(([row, col]) => {
    expect(matrix[row][col]).toBe(true);
  });
  expect(matrix[7][7]).toBe(false);
});

test("createQrCodeMatrix: encodes text as UTF-8", () => {
  // Cyrillic, CJK and a symbol that take 2, 3 and 3 bytes in UTF-8
  const text = "\u041e\u043f\u0440\u043e\u0441 \u8abf\u67fb \u2713";
  const qr = qrcode(0, "M");
  qr.addData(String.fromCharCode(...Array.from(new TextEncoder().encode(text))), "Byte");
  qr.make();
  const expected: Array<Array<boolean>> = [];
  for (let row = 0; row < qr.getModuleCount(); row++) {
    const cells: Array<boolean> = [];
    for (let col = 0; col < qr.getModuleCount(); col++) cells.push(qr.isDark(row, col));
    expected.push(cells);
  }
  expect(createQrCodeMatrix(text)).toEqual(expected);
});

test("createQrCodeSvg", () => {
  expect(createQrCodeSvg("")).toBe("");
  const svg = createQrCodeSvg("https://surveyjs.io", { size: 300, margin: 2 });
  expect(svg.indexOf("<svg ")).toBe(0);
  expect(svg).toContain("width=\"300\" height=\"300\"");
  expect(svg).toContain("viewBox=\"0 0 29 29\"");
  // The top row of the top-left finder pattern is one run of 7 dark modules
  expect(svg).toContain("M2 2h7v1h-7z");
  const matrix = createQrCodeMatrix("https://surveyjs.io");
  const restored = matrix.map(row => row.map(() => false));
  const pathData = /<path d="([^"]+)"/.exec(svg)[1];
  const runRegex = /M(\d+) (\d+)h(\d+)v1h-\3z/g;
  let run: RegExpExecArray;
  let parsedLength = 0;
  while((run = runRegex.exec(pathData)) !== null) {
    parsedLength += run[0].length;
    for (let i = 0; i < Number(run[3]); i++) {
      restored[Number(run[2]) - 2][Number(run[1]) - 2 + i] = true;
    }
  }
  expect(parsedLength).toBe(pathData.length);
  expect(restored).toEqual(matrix);
  const defaultSvg = createQrCodeSvg("https://surveyjs.io");
  expect(defaultSvg).toContain("width=\"200\" height=\"200\"");
  expect(defaultSvg).toContain("viewBox=\"0 0 33 33\"");
  expect(defaultSvg).toContain("fill=\"#000000\"");
  expect(defaultSvg).toContain("fill=\"#ffffff\"");
});

test("qrcode: getSvg, getSvgDataUrl, getPngDataUrl", () => {
  const q = new QuestionQrCodeModel("q1");
  expect(q.getSvg()).toBe("");
  expect(q.getSvgDataUrl()).toBe("");
  expect(q.getPngDataUrl()).toBe("");

  q.text = "https://surveyjs.io";
  q.qrSize = 120;
  q.margin = 2;
  expect(q.getSvg()).toBe(createQrCodeSvg("https://surveyjs.io", { size: 120, margin: 2 }));
  expect(q.getSvgDataUrl()).toBe(q.renderedImageUrl);
  expect(q.getSvgDataUrl()).toBe(createQrCodeSvgDataUrl("https://surveyjs.io", { size: 120, margin: 2, version: 0, errorCorrection: "M" }));

  const rects: Array<Array<number>> = [];
  const context: any = { fillRect: (x: number, y: number, w: number, h: number) => rects.push([x, y, w, h]) };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => context);
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (this: HTMLCanvasElement) {
    return "data:image/png;base64,size" + this.width + "x" + this.height;
  });
  try {
    expect(q.getPngDataUrl()).toBe("data:image/png;base64,size120x120");
    expect(q.getPngDataUrl()).toBe(createQrCodePngDataUrl("https://surveyjs.io", { size: 120, margin: 2, version: 0, errorCorrection: "M" }));
  } finally {
    getContext.mockRestore();
    toDataURL.mockRestore();
  }
});

test("createQrCodePngDataUrl", () => {
  const rects: Array<Array<number>> = [];
  const context: any = { fillRect: (x: number, y: number, w: number, h: number) => rects.push([x, y, w, h]) };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => context);
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (this: HTMLCanvasElement) {
    return "data:image/png;base64,size" + this.width + "x" + this.height;
  });
  try {
    expect(createQrCodePngDataUrl("")).toBe("");
    expect(createQrCodePngDataUrl("https://surveyjs.io", { size: 1024 })).toBe("data:image/png;base64,size1024x1024");
    expect(rects[0]).toEqual([0, 0, 1024, 1024]);
    const modules = rects.slice(1);
    const darkCount = createQrCodeMatrix("https://surveyjs.io").reduce((sum, row) => sum + row.filter(c => c).length, 0);
    expect(modules.length).toBe(darkCount);
    modules.forEach(([x, y, w, h]) => {
      expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
      expect(w > 0 && h > 0).toBe(true);
      expect(x + w <= 1024 && y + h <= 1024).toBe(true);
    });
  } finally {
    getContext.mockRestore();
    toDataURL.mockRestore();
  }
});
