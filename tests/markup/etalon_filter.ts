import { registerMarkupTests } from "./helper";

registerMarkupTests(
  [
    {
      // The Filter Control (#11890): the presets' chip showing the active preset, with its cross,
      // then the quick-filter chips of two choice fields. No target question, so the chips are measured against
      // nothing: the runners stub ResizeObserver and load no styles, every width is 0 and no chip is cut.
      name: "Test Filter question markup: quick-filter chips and an active preset",
      json: {
        elements: [
          {
            type: "filter",
            name: "name",
            titleLocation: "hidden",
            fields: [
              { name: "country", title: "Country", fieldType: "dropdown",
                choices: [{ value: "de", text: "Germany" }, { value: "fr", text: "France" }] },
              { name: "status", title: "Status", fieldType: "dropdown", choices: ["open", "closed"] }
            ],
            presets: [
              { name: "german", title: "German", expression: "{country} = 'de'" },
              { name: "open", title: "Open", expression: "{status} = 'open'" }
            ],
            defaultPreset: "german"
          }
        ]
      },
      // The search box: React writes value="" on its input, Vue and Angular do not.
      removeValues: true,
      removeIds: true,
      snapshot: "filter-chips-active-preset"
    },
  ]
);
