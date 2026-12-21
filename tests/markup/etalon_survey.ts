import { setupLocale, DefaultTheme, ActionContainer } from "survey-core";
import { registerMarkupTests } from "./helper";

const cssVariables = DefaultTheme.cssVariables;
DefaultTheme.cssVariables = {} as any;

registerMarkupTests(
  [
    {
      name: "Test Survey navigation custom buttons",
      json: {
        elements: [
          {
            "type": "html",
            "name": "q1",
            "html": "<div></div>"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey.headerView = "basic";
        survey.navigationBar.setItems([]);
        survey.addNavigationItem({
          id: "custom-action",
          title: "Custom Action",
          tooltip: "Custom Tooltip"
        });
      },
      getElement: (el) => {
        return <HTMLElement>el?.querySelector("form");
      },
      snapshot: "survey-navigation"
    },
    {
      name: "Test Survey do not render empty navigation action bar",
      json: {
        navigationButtonsLocation: "topBottom",
        elements: [
          {
            "type": "html",
            "name": "q1",
            "html": "<div></div>"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey.headerView = "basic";
        survey.showCompleteButton = false;
      },
      getElement: (el) => {
        return <HTMLElement>el?.querySelector("form");
      },
      snapshot: "survey-navigation-empty"
    }, {
      name: "Test Survey theme css variables",
      json: {
        elements: [
          {
            "type": "html",
            "name": "q1",
            "html": "<div></div>"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey.applyTheme({ cssVariables: { "--sjs-test": "val" } });
      },
      getSnapshot: el => {
        el.innerHTML = "";
        el.removeAttribute("data-bind");
        el.removeAttribute("lang");
        el.removeAttribute("dir");
        // The box-shadow reset variables are computed from the environment (resolved
        // colors in a real browser, raw var() tokens in jsdom), so they are stripped
        // to keep the snapshot deterministic; the reset behavior itself is covered by
        // the csp unit tests and the CSP e2e spec.
        [
          "--sjs2-border-effect-surface-default-reset",
          "--sjs2-border-effect-surface-focused-reset",
          "--sjs2-border-effect-component-formbox-default-reset",
          "--sjs2-border-effect-component-formbox-focused-reset"
        ].forEach((name) => el.style.removeProperty(name));
        return el.outerHTML;
      },
      snapshot: "survey-theme-variables"
    }, {
      name: "Test Survey language and direction",
      json: {
        elements: [
          {
            "type": "html",
            "name": "q1",
            "html": "<div></div>"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        setupLocale({ localeCode: "tst", strings: {}, nativeName: "Tst", englishName: "Test", rtl: true });

        survey.locale = "tst";
      },
      getSnapshot: el => {
        el.innerHTML = "";
        el.removeAttribute("data-bind");
        return JSON.stringify({ lang: el.lang, dir: el.dir });
      },
      snapshot: "survey-lang-dir"
    }, {
      name: "Test Survey backgroundImage",
      json: {
        backgroundImage: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEgAAABQCAYAAAC6aDOxAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAATkSURBVHgB5ZxNUhNBFIBf9xBBccFWQulwAvEAUuEEFidQTyCsXIonUE+gN9AbEEOVW3DnjlhGXRo3EBKm2+7AxEmnf2aGzLxX8G0IMxNIPV5/3fNeDwCE+XX78Q4gw4EovUZrQwA8AWRIBuj3UivmDfGRAfQBGZIBklzsS4AYGDsCZMgFqLe8+XYcHIVk0AVkFoAQP+9s7oGEF+n3USK7gAyZDNJSVl9eZY9JSLqADAMCaClPvJOhedJB/3wkMsgWHAW6oDXoAcpKOYuUEn2K16BK2pTyFBx/itegZZBNylm4wJ/iNSgZdCnlj9JzjWT4U7wGJYMcUp6+ZhR9BwLUHiCXlE1GyzdwiHmlPE1/vd8mMYvVlkEhKWdRUzyJGUxTSwblkXIWCmWOlFoCJFRwIId3JhAoc6RUPsS0lNWXjSLvoVDmSKk0QLqmzPxStg4lCmWOlMoCpKUsGXvjvEDAnusUhTJHSiUBSmvK7ivkh+ESf6derNjOrg6+kFgkaioJkLiYsWLrSQnd4a1otzFySpuMoDVzD5BXyjo4km/pRaDg9gBRKXOkzDVAISknjO+uD9pd/XrhXDywXkSkzJEytwDlkfL9k/anzG+ObZepAJPKoLksFMMrZfmhOTh4PX2MbegxZ7n2+mVQHinPHpbWGUwVyq6Xg/JK2XLO+p7BUvQVCHGltoqWss87CfDtKe9cooekyrpjII6U8LZ0BhWWcobzhQI3rngcrZ12dktJupyU/6Nmqhgoc6GGbf2yVAaVkXIWJh1rICLIc76drtcKByhQvug7pTwFK1T+qBOWwM7aqD1ZahQKUHClDPx5Gnnvh2D2m1RstJRXzzrvssdyz2JayqwhDp0XKCk3B53XQJTjldbK4lAcejoqR82TziPzYC5Jh6TMpPy06pEyBRojsef15qWUTXINsZCUzxaj50AY3W7yqSErZZNggOYjZTx+3G21wNNuMqVs4g3QvKSMhVZDJMR713mblE2ckr72UlZqaJ521kM/xyrpGyLlLciBdYjdZCmbzAwxLWWWb4NBrahadXvt9CD4V9dS5kLsOy8oqIapDMrR6EMjT78+j5SLenMSoGD5Apsc/XrvxiylBl2+gIKMJV109wUGoWL+eGOWvLqUTcYBKrz7AgHm2TMU2pg1lvKo3HqNl9l9gUGSRH9tx4Mbs5SUfSvlECQeRUjRi7tbQ/HHds72WILrEYYULeUy3slC6nGohXNnJlszoAopm5AKkHQU0mz9eu9u2StI2YTU82K6Xy9tg97YcVallE1oPXHo6tcD66avq5ayCakMCvXrQ+u1sZTnXGGg5aBAv74OKZvQyiBPv74XVbNSDhEBEcbDh8kdy6l+lKi7RICXrvcqKW89GLa/QQWQGWKBfn1tUjYhEyBPv97ZZCxTvigKoQAV7Ncr74wWeeVlX0KzWIF+vW9j1pyhk0EF+vVcymd1tZvIBEjdb+XLICXle4ODz1ATlBaKwQyqQ8omJALUW26Fs6cmKZvQ+NcUIf/UKGUTEgGKEvHQd75OKc/8bqAA96yia5ayCY0hJllsP16/lE1oZBCT8cwxJCmb0AiQeR+GKGUT9ADpVg8YayBMKZugB2im1YMsZRP0AGXXQBSkbIIeoMkaiIiUTQhImsWUpGyCHiBV5ogpSZkcvaXNp0CYf3BxyTNPele9AAAAAElFTkSuQmCC",
        backgroundImageFit: "cover",
        backgroundImageAttachment: "fixed",
        backgroundOpacity: 0.4,
        elements: [
          {
            "type": "html",
            "name": "q1",
            "html": "<div></div>"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey(survey) {
        survey["needRenderIcons"] = false;
      },
      getSnapshot: el => {
        return el.querySelector(".sd-root_background-image")?.outerHTML || "";
      },
      snapshot: "survey-theme-backgroundImage"
    },
    {
      name: "Test survey logo (attribute sizes)",
      json: {
        headerView: "basic",
        "logo": "https://surveyjs.io/Content/Images/examples/image-picker/lion.jpg",
        "logoPosition": "right",
        "logoWidth": "200px",
        "logoHeight": "300px",
        "title": "Test",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1"
              }
            ]
          }
        ]
      },
      event: "onAfterRenderHeader",
      snapshot: "survey-logo-attribute-sizes",
      getElement: (el) => {
        return <HTMLElement>el?.querySelector(".sd-logo");
      }
    },
    {
      name: "Test survey logo (style sizes)",
      json: {
        headerView: "basic",
        "logo": "https://surveyjs.io/Content/Images/examples/image-picker/lion.jpg",
        "logoPosition": "right",
        "logoWidth": "30%",
        "logoHeight": "auto",
        "title": "Test",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1"
              }
            ]
          }
        ]
      },
      event: "onAfterRenderHeader",
      snapshot: "survey-logo-style-sizes",
      getElement: (el) => {
        return <HTMLElement>el?.querySelector(".sd-logo");
      }
    },
    {
      name: "Test survey description",
      json: {
        headerView: "basic",
        "title": "Test",
        "description": "Description",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1"
              }
            ]
          }
        ]
      },
      event: "onAfterRenderHeader",
      snapshot: "survey-header"
    },
    {
      name: "Test survey description - header advanced mode",
      json: {
        "title": "Test",
        "description": "Description",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1"
              }
            ]
          }
        ]
      },
      event: "onAfterRenderSurvey",
      getElement: el => {
        return <HTMLElement>el?.querySelector(".sv-header__cell.sv-header__cell--bottom.sv-header__cell--left") as HTMLElement;
      },
      snapshot: "survey-header-advanced"
    },
    {
      name: "Test survey description - header advanced mode mobile",
      json: {
        "title": "Test",
        "description": "Description",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1"
              }
            ]
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: survey => survey.setIsMobile(true),
      getElement: el => {
        return <HTMLElement>el?.querySelector(".sv-header--mobile");
      },
      snapshot: "survey-header-advanced-mobile"
    },
    {
      name: "Test Survey questionPerPage body single question class",
      json: {
        questionsOnPageMode: "questionPerPage",
        elements: [
          {
            type: "text",
            name: "q1"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      getSnapshot: (el) => {
        const body = el.querySelector(".sd-body");
        return body ? `<div class="${body.className}"></div>` : "";
      },
      snapshot: "survey-question-per-page"
    },
    {
      name: "Test Survey completed before page",
      json: {
        elements: [
          {
            type: "text",
            name: "q1"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey["needRenderIcons"] = false;
        survey["isCompletedBefore"] = true;
      },
      getSnapshot: (el) => {
        const page = el.querySelector(".sd-completed-before-page");
        return page ? page.outerHTML : "";
      },
      snapshot: "survey-completed-before"
    },
    {
      name: "Test Survey completed before page with html",
      json: {
        completedBeforeHtml: "<h3>Already completed</h3>",
        elements: [
          {
            type: "text",
            name: "q1"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey["needRenderIcons"] = false;
        survey["isCompletedBefore"] = true;
      },
      getSnapshot: (el) => {
        const page = el.querySelector(".sd-completed-before-page");
        return page ? page.outerHTML : "";
      },
      snapshot: "survey-completed-before-html"
    },
    {
      name: "Test Survey complete page is rendered between header and footer layout containers",
      json: {
        elements: [
          {
            type: "text",
            name: "q1"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey["needRenderIcons"] = false;
        ["header", "footer"].forEach((container: any) => {
          const bar = new ActionContainer();
          bar.addAction({ id: container, title: container });
          survey.addLayoutElement({ id: "custom-" + container, container: container, component: "sv-action-bar", data: bar });
        });
        survey.doComplete();
      },
      getSnapshot: (el) => {
        const parts = el.querySelectorAll(".sd-completedpage, .sd-action-bar");
        return Array.prototype.map.call(parts, (part: HTMLElement) =>
          part.classList.contains("sd-completedpage") ? "complete page" : part.textContent?.trim()
        ).join(", ");
      },
      snapshot: "survey-complete-page-layout-containers",
      etalon: "header, complete page, footer"
    },
    {
      name: "Test Survey completed-before page is rendered between header and footer layout containers",
      json: {
        completedBeforeHtml: "<h3>Already completed</h3>",
        elements: [
          {
            type: "text",
            name: "q1"
          }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey["needRenderIcons"] = false;
        survey["isCompletedBefore"] = true;
        ["header", "footer"].forEach((container: any) => {
          const bar = new ActionContainer();
          bar.addAction({ id: container, title: container });
          survey.addLayoutElement({ id: "custom-" + container, container: container, component: "sv-action-bar", data: bar });
        });
      },
      getSnapshot: (el) => {
        const parts = el.querySelectorAll(".sd-completed-before-page, .sd-action-bar");
        return Array.prototype.map.call(parts, (part: HTMLElement) =>
          part.classList.contains("sd-completed-before-page") ? "completed before page" : part.textContent?.trim()
        ).join(", ");
      },
      snapshot: "survey-completed-before-page-layout-containers",
      etalon: "header, completed before page, footer"
    },
    {
      name: "Test Survey progress buttons with the preview step",
      json: {
        showPreviewBeforeComplete: true,
        showPreviewInNavigation: true,
        previewNavigationTitle: "Summary",
        showProgressBar: true,
        progressBarType: "pages",
        progressBarShowPageNumbers: true,
        pages: [
          { name: "page1", navigationTitle: "Page 1", elements: [{ type: "text", name: "q1" }] },
          { name: "page2", navigationTitle: "Page 2", elements: [{ type: "text", name: "q2" }] }
        ]
      },
      event: "onAfterRenderSurvey",
      initSurvey: (survey) => {
        survey.headerView = "basic";
        survey["needRenderIcons"] = false;
      },
      initSurveyAfterIdSetup: (survey) => {
        survey.showPreview();
      },
      getElement: (el) => {
        return <HTMLElement>el?.querySelector(".sd-progress-buttons");
      },
      snapshot: "survey-progress-buttons-preview-step"
    }
  ]);
