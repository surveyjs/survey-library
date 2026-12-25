import { Serializer } from "../jsonobject";

// A property created with useMarkdown has to be listed here. The test walks every class and checks it.
// string becomes inlinehtml (one line), text becomes html (line breaks).
export const richContentProperties: { [className: string]: string[] } = {
  boolean: ["labelFalse", "labelTrue"],
  checkbox: ["selectAllText"],
  datetimepicker: ["maxErrorText", "minErrorText", "rangeErrorText"],
  filter: ["title"],
  filterfield: ["title"],
  imagepicker: ["noneText", "otherErrorText", "otherText"],
  itemvalue: ["text"],
  matrixdropdown: ["totalText"],
  matrixdropdownbase: ["singleInputTitleTemplate"],
  matrixdropdowncolumn: ["title"],
  multipletextitem: ["title"],
  nonvalue: ["description", "title"],
  page: ["description", "navigationTitle", "title"],
  panelbase: ["description", "title"],
  paneldynamic: ["tabTitlePlaceholder", "templateDescription", "templateTabTitle", "templateTitle", "templateTitlePlaceholder"],
  question: ["commentText", "description", "title"],
  ranking: ["noneText", "otherErrorText", "otherText", "selectAllText", "selectToRankEmptyRankedAreaText", "selectToRankEmptyUnrankedAreaText"],
  rating: ["maxRateDescription", "minRateDescription"],
  selectbase: ["dontKnowText", "noneText", "otherErrorText", "otherText", "refuseText"],
  signaturepad: ["placeholder", "placeholderReadOnly"],
  survey: ["description", "questionTitleTemplate", "title"],
  surveyvalidator: ["text"],
  text: ["maxErrorText", "minErrorText", "stepErrorText"]
};

export function setupRichContent(...classNames: string[]): void {
  const names = classNames.length > 0 ? classNames : Object.keys(richContentProperties);
  for (let i = 0; i < names.length; i++) {
    const declared = richContentProperties[names[i].toLowerCase()];
    if (!declared) continue;
    const cls = Serializer.findClass(names[i]);
    if (!cls) continue;
    const props = cls.properties;
    for (let j = 0; j < props.length; j++) {
      if (declared.indexOf(props[j].name) < 0) continue;
      if (props[j].type === "string") props[j].type = "inlinehtml";
      else if (props[j].type === "text") props[j].type = "html";
    }
  }
}
