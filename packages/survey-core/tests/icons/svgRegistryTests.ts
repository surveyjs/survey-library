import { settings, ISurveyEnvironment } from "../../src/settings";
import { SvgIconRegistry } from "../../src/svgbundle";
import { describe, test, expect } from "vitest";
describe("SvgRegistryTests", () => {
  test("svg import from raw symbol", () => {
    let svg = new SvgIconRegistry();
    svg.registerIconFromSymbol("a", "<symbol id=\"icon-a\"><circle/></symbol>");
    svg.registerIconFromSymbol("b", "<symbol id=\"icon-b\"><line/></symbol>");

    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol id=\"icon-a\"><circle/></symbol><symbol id=\"icon-b\"><line/></symbol></svg>");
  });

  test("svg import from svg via element", () => {
    let svg = new SvgIconRegistry();
    svg.registerIconFromSvgViaElement("a", "<svg viewBox=\"0 0 100 100\"><circle/></symbol>");
    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol viewBox=\"0 0 100 100\" id=\"icon-a\"><circle></circle></symbol></svg>");
  });

  test("svg import from svg via string", () => {
    let svg = new SvgIconRegistry();
    let res = svg.registerIconFromSvg("a", "<svg viewBox=\"0 0 100 100\"><circle/></svg>");
    expect(res).toBeTruthy();
    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol id=\"icon-a\" viewBox=\"0 0 100 100\"><circle/></symbol></svg>");
  });

  test("svg import custom prefix via element", () => {
    let svg = new SvgIconRegistry();
    svg.registerIconFromSvgViaElement("a", "<svg viewBox=\"0 0 100 100\"><circle/></svg>", "sprite-");
    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol viewBox=\"0 0 100 100\" id=\"sprite-a\"><circle></circle></symbol></svg>");
  });

  test("svg import custom prefix via string", () => {
    let svg = new SvgIconRegistry();
    let res = svg.registerIconFromSvg("a", "<svg viewBox=\"0 0 100 100\"><circle/></svg>", "sprite-");
    expect(res).toBeTruthy();
    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol id=\"sprite-a\" viewBox=\"0 0 100 100\"><circle/></symbol></svg>");
  });

  test("svg import in the custom environment", () => {
    const shadowRootWrapper = document.createElement("div");
    const shadowRoot = shadowRootWrapper.attachShadow({ mode: "open" });

    const svgMountContainer = document.createElement("div");
    shadowRoot.appendChild(svgMountContainer);

    const environment: ISurveyEnvironment = {
      ...settings.environment,
      root: shadowRoot,
      rootElement: shadowRoot,
      svgMountContainer,
    };

    const savedEnvironment = settings.environment;
    settings.environment = environment as any;
    try {
      let svg = new SvgIconRegistry();
      svg.registerIconFromSvgViaElement("a", "<svg viewBox=\"0 0 100 100\"><circle/></svg>", "sprite-");
      expect(svg.iconsRenderedHtml()).toBe("<svg><symbol viewBox=\"0 0 100 100\" id=\"sprite-a\"><circle></circle></symbol></svg>");
    } finally {
      svgMountContainer.remove();
      shadowRootWrapper.remove();
      settings.environment = savedEnvironment;
    }
  });

  test("svg import from svg via element - use prefix", () => {
    let svg = new SvgIconRegistry();
    svg.registerIconFromSvgViaElement("icon-a", "<svg viewBox=\"0 0 100 100\"><circle/></symbol>");
    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol viewBox=\"0 0 100 100\" id=\"icon-a\"><circle></circle></symbol></svg>");
  });

  test("svg import from svg via string - use prefix", () => {
    let svg = new SvgIconRegistry();
    let res = svg.registerIconFromSvg("icon-a", "<svg viewBox=\"0 0 100 100\"><circle/></svg>");
    expect(res).toBeTruthy();
    expect(svg.iconsRenderedHtml()).toBe("<svg><symbol id=\"icon-a\" viewBox=\"0 0 100 100\"><circle/></symbol></svg>");
  });

  test("check that user's svgs with old name will be supported after icons renaming", () => {
    const oldIconName = "icon-changecamera"; // see renamedIcons dictionary
    const newIconName = "icon-flip-24x24";

    let svg = new SvgIconRegistry();
    let res = svg.registerIconFromSvg(oldIconName, "<svg viewBox=\"0 0 100 100\"><circle/></svg>");
    expect(res).toBeTruthy();
    expect(svg.iconsRenderedHtml()).toBe(`<svg><symbol id="${newIconName}" viewBox="0 0 100 100"><circle/></symbol></svg>`);
  });

  test("check that user's svgs with old name will be supported after icons renaming: whithout 'icon-' prefix", () => {
    const oldIconName = "changecamera"; // see renamedIcons dictionary
    const newIconName = "flip-24x24";

    let svg = new SvgIconRegistry();
    let res = svg.registerIconFromSvg(oldIconName, "<svg viewBox=\"0 0 100 100\"><circle/></svg>");
    expect(res).toBeTruthy();
    expect(svg.iconsRenderedHtml()).toBe(`<svg><symbol id="icon-${newIconName}" viewBox="0 0 100 100"><circle/></symbol></svg>`);
  });

  test("rendered icons stay SVG symbols when the markup is parsed outside an <svg>, Bug#12615", () => {
    // Salesforce Lightning Web Security sanitizes innerHTML with DOMPurify, which parses the value as HTML body content
    const svg = new SvgIconRegistry();
    svg.registerIconFromSvg("a", "<svg viewBox=\"0 0 100 100\"><circle/></svg>");
    const div = document.createElement("div");
    div.innerHTML = svg.iconsRenderedHtml();
    const symbol = div.querySelector("#icon-a");
    expect(symbol, "symbol is rendered").toBeTruthy();
    expect(symbol!.namespaceURI, "symbol is an SVG element").toBe("http://www.w3.org/2000/svg");

    const container = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    container.innerHTML = svg.iconsRenderedHtml();
    const symbolInContainer = container.querySelector("#icon-a");
    expect(symbolInContainer, "symbol is rendered in the icon holder").toBeTruthy();
    expect(symbolInContainer!.namespaceURI, "symbol in the icon holder is an SVG element").toBe("http://www.w3.org/2000/svg");
    expect(symbolInContainer!.getAttribute("viewBox")).toBe("0 0 100 100");
  });
});
