import type { Page } from "@playwright/test";
import { frameworks, url, initSurvey, resizeToMobile, resizeToDesktop, test, expect } from "../helper";

const title = "TOC button on mobile devices";

// Short words fill every line up to the right edge, so a title cannot miss the button by a lucky line break.
const longText = "a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z";
const transparentPixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const headerBackground = { cssVariables: { "--sjs2-color-component-survey-header-default-bg": "rgba(25, 179, 148, 1)" } };

function getJson(options: any = {}) {
  return {
    title: longText,
    showTOC: true,
    autoFocusFirstQuestion: false,
    pages: [1, 2, 3].map(index => ({
      name: "page" + index,
      title: longText,
      elements: [1, 2, 3, 4, 5, 6].map(no => ({ type: "text", name: `q${index}_${no}`, title: longText }))
    })),
    ...options
  };
}

async function applyTheme(page: Page, theme: any) {
  await page.evaluate((theme) => { (window as any).survey.applyTheme(theme); }, theme);
}

// Returns the texts and controls that share the area with the TOC button.
async function getOverlappedContent(page: Page): Promise<Array<string>> {
  return page.evaluate(() => {
    const root = (window as any).survey.rootElement as HTMLElement;
    const toc = root.querySelector(".sv_progress-toc--mobile") as HTMLElement;
    const tocRect = toc.getBoundingClientRect();
    const isOverlapped = (rect: DOMRect) => rect.width > 0 && rect.height > 0 &&
      rect.left < tocRect.right && rect.right > tocRect.left && rect.top < tocRect.bottom && rect.bottom > tocRect.top;
    const res: Array<string> = [];
    // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while(walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent?.trim() || toc.contains(node)) continue;
      // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
      const range = document.createRange();
      range.selectNodeContents(node);
      if (Array.from(range.getClientRects()).some(isOverlapped)) res.push("text: " + node.textContent);
    }
    root.querySelectorAll("input, button, .sd-btn, .sd-progress, .sd-progress-buttons, .sd-element--with-frame").forEach(el => {
      if (!toc.contains(el) && isOverlapped(el.getBoundingClientRect())) res.push("element: " + el.className);
    });
    return res;
  });
}

const headers: Array<{ name: string, json: any, theme?: any }> = [
  { name: "basic header", json: { headerView: "basic" } },
  { name: "basic header without title", json: { headerView: "basic", showTitle: false } },
  { name: "advanced header", json: { headerView: "advanced" } },
  { name: "advanced header without title", json: { headerView: "advanced", showTitle: false } },
  { name: "advanced header with background", json: { headerView: "advanced" }, theme: headerBackground },
  { name: "advanced header with background, without title", json: { headerView: "advanced", showTitle: false }, theme: headerBackground }
];
const progressBars: Array<{ name: string, json: any }> = [
  { name: "no progress bar", json: {} },
  { name: "progress bar above header", json: { showProgressBar: true, progressBarLocation: "aboveHeader" } },
  { name: "progress bar below header", json: { showProgressBar: true, progressBarLocation: "belowHeader" } }
];

frameworks.forEach((framework) => {
  test.describe(framework + " " + title, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    headers.forEach(header => {
      progressBars.forEach(progressBar => {
        test(`The button does not overlap content: ${header.name}, ${progressBar.name}`, async ({ page }) => {
          await initSurvey(page, framework, getJson({ ...header.json, ...progressBar.json }));
          if (header.theme) await applyTheme(page, header.theme);
          await resizeToMobile(page, 390, 800);
          await expect(page.locator(".sv_progress-toc--mobile")).toBeVisible();
          expect(await getOverlappedContent(page)).toEqual([]);

          await page.locator(".sv_progress-toc--mobile > div").click();
          await expect(page.locator(".sv-popup .sv-list__item").filter({ visible: true })).toHaveCount(3);
        });
      });
    });

    test("The button does not overlap the first question in a panelless theme", async ({ page }) => {
      await initSurvey(page, framework, getJson({
        headerView: "basic", showTitle: false, pages: [{ elements: [{ type: "text", name: "q1", title: longText }] }]
      }));
      await applyTheme(page, { isPanelless: true });
      await resizeToMobile(page, 390, 800);
      expect(await getOverlappedContent(page)).toEqual([]);
    });

    test("The button does not overlap navigation buttons on top", async ({ page }) => {
      await initSurvey(page, framework, getJson({ headerView: "basic", showTitle: false, navigationButtonsLocation: "top" }));
      await resizeToMobile(page, 390, 800);
      expect(await getOverlappedContent(page)).toEqual([]);
    });

    test("The button scrolls with content when the background image is fixed", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await initSurvey(page, framework, getJson({
        headerView: "basic", showTitle: false, backgroundImage: transparentPixel, backgroundImageAttachment: "fixed"
      }));
      await page.evaluate(() => {
        const root = (window as any).survey.rootElement as HTMLElement;
        root.style.height = "600px";
      });
      const toc = page.locator(".sv_progress-toc--mobile");
      const pageTitle = page.locator(".sd-page__title");
      const getDistance = async () => (await pageTitle.boundingBox())!.y - (await toc.boundingBox())!.y;
      const distance = await getDistance();
      const scrollTop = await page.locator("form .sv-scroll__scroller").first().evaluate(el => {
        el.scrollTop = 80;
        return el.scrollTop;
      });
      expect(scrollTop).toBe(80);
      expect(await getDistance()).toBeCloseTo(distance, 0);
    });

    test("The space for the button is reserved on mobile devices only", async ({ page }) => {
      await initSurvey(page, framework, getJson({ headerView: "basic" }));
      const container = page.locator(".sd-container-modern");
      await resizeToDesktop(page);
      await expect(container).toHaveCSS("padding-top", "0px");
      await resizeToMobile(page, 390, 800);
      await expect(container).not.toHaveCSS("padding-top", "0px");
    });
  });
});
