import { afterAll, beforeAll, describe, expect, test } from "vitest";
import * as path from "path";
import * as sass from "sass";
import { Browser, chromium, Page } from "playwright";

// jsdom does not resolve CSS variables or the UA `font-weight: bolder` cascade, so
// this suite compiles the default theme and measures the title in Chromium.
describe("rich text bold on a semibold title", () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    const css = sass.compile(path.resolve(__dirname, "../../src/default-theme/default.scss")).css;
    browser = await chromium.launch();
    page = await browser.newPage();
    await page.setContent(`<!DOCTYPE html>
<html>
<head><style>${css}</style></head>
<body>
  <div class="sd-root-modern sd-theme-root">
    <div class="sv-header__title">
      <h3 class="sd-title"><span class="sv-string-viewer" id="plain-survey-title">Title</span></h3>
    </div>
    <div class="sv-header__title">
      <h3 class="sd-title"><span class="sv-string-viewer"><strong id="bold-survey-title">Title</strong></span></h3>
    </div>
    <div class="sd-question__title sd-title sd-element__title">
      <span class="sv-string-viewer" id="plain-question-title">Title</span>
    </div>
    <div class="sd-question__title sd-title sd-element__title">
      <span class="sv-string-viewer"><strong id="bold-question-title">Title</strong></span>
    </div>
    <div class="sv-header__description">
      <div class="sd-description"><span class="sv-string-viewer">Description <strong id="bold-description">text</strong></span></div>
    </div>
    <div class="sd-header__text">
      <div class="sd-title">
        <div class="sd-rich-text">
          <div class="sd-rich-text__area"><strong id="bold-editor-title">Title</strong></div>
        </div>
      </div>
    </div>
  </div>
  <div class="sd-theme-root">
    <div class="sd-rich-text" style="font-size: 28px; font-weight: 600;">
      <div class="sd-rich-text__area"><strong id="bold-standalone-editor">Title</strong></div>
    </div>
  </div>
</body>
</html>`);
  }, 30000);

  afterAll(async () => {
    if (browser) await browser.close();
  });

  async function computed(id: string): Promise<{ fontSize: string, fontWeight: string }> {
    return await page.locator("#" + id).evaluate((el: HTMLElement) => {
      const style = getComputedStyle(el);
      return { fontSize: style.fontSize, fontWeight: style.fontWeight };
    });
  }

  test("survey title strong keeps 28px and uses weight 700, not 900", async () => {
    const plain = await computed("plain-survey-title");
    const bold = await computed("bold-survey-title");
    expect(plain.fontWeight).toBe("600");
    expect(plain.fontSize).toBe("28px");
    expect(bold.fontSize).toBe(plain.fontSize);
    expect(bold.fontWeight).toBe("700");
  });

  test("question title strong keeps the title size and uses weight 700, not 900", async () => {
    const plain = await computed("plain-question-title");
    const bold = await computed("bold-question-title");
    expect(plain.fontWeight).toBe("600");
    expect(bold.fontSize).toBe(plain.fontSize);
    expect(bold.fontWeight).toBe("700");
  });

  test("survey description strong stays 400 to 700", async () => {
    const bold = await computed("bold-description");
    expect(bold.fontWeight).toBe("700");
  });

  test("title editor strong uses weight 700 and keeps the inherited size", async () => {
    const surveyTitle = await computed("bold-editor-title");
    expect(surveyTitle.fontSize).toBe("28px");
    expect(surveyTitle.fontWeight).toBe("700");

    const standalone = await computed("bold-standalone-editor");
    expect(standalone.fontSize).toBe("28px");
    expect(standalone.fontWeight).toBe("700");
  });
});
