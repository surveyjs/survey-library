import { setupLocale } from "survey-core";

export var icelandicSurveyStrings = {
  // "Previous"
  pagePrevText: "Tilbaka",
  // "Next"
  pageNextText: "Áfram",
  // [Auto-translated] "First"
  pageFirstText: "Fyrst",
  // [Auto-translated] "Last"
  pageLastText: "Síðasta",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Veldu síðu",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Raðaðu eftir {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Hátt - Lágt",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Lágt - Hátt",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Stafróf, A - Ö",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Stafróf, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Nýjasta fyrsta",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Elsti fyrsti",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Raðað eftir {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, þá um {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Raðaðu eftir",
  // [Auto-translated] "Default"
  sortDefaultText: "Sjálfgefið",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Röðunarsvið",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Röðun",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Bættu við raðunarstigi",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Fjarlægðu flokkunarstig {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Flokkunarreitur {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Raða röð {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Sýndu öll flokkunarstig",
  // [Auto-translated] "Add New"
  sortAddNewText: "Bættu við Nýju",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Flutningsflokkun á stigi {0}",
  // "Complete"
  completeText: "Lokið",
  // "Preview"
  previewText: "Forskoða",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Forskoðun",
  // "Edit"
  editText: "Breyta",
  // "Start"
  startSurveyText: "Byrjaðu",
  // [Auto-translated] "Please leave a comment"
  commentText: "Vinsamlegast skildu eftir athugasemd",
  // "Other (describe)"
  otherItemText: "Hinn (skýring)",
  // "None"
  noneItemText: "Enginn",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Neita að svara",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Veit ekki",
  // "Select All"
  selectAllItemText: "Velja allt",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Afveljið allt",
  // "Page {0} of {1}"
  progressText: "Síða {0} of {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} af {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Taka upp {0} af {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Pallborð {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Svarað {0} / {1} spurningum",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Spurning {0} af {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Það er enginn síða eða spurningar í þessari könnun.",
  // "Thank you for completing the survey"
  completingSurvey: "Takk fyrir að fyllja út þessa könnun!",
  // "You have already completed this survey."
  completingSurveyBefore: "Skrár okkar sýna að þú hefur þegar lokið þessari könnun.",
  // "Loading Survey..."
  loadingSurvey: "Könnunin er að hlaða...",
  // "Select..."
  placeholder: "Veldu...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Velja...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Velja...",
  // "value"
  value: "gildi",
  // "Response required."
  requiredError: "Vinsamlegast svarið spurningunni.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Þú verður að velja Já til að halda áfram.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Gildið er rangt.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Gildið inniheldur óþekkta lykla: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Vinsamlegast svaraðu að minnsta kosti einni spurningu.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Vinsamlegast svarið spurningum í öllum röðum.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Hver lína verður að hafa einstakt gildi.",
  // "The value should be numeric."
  numericError: "Þetta gildi verður að vera tala.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Gildið má ekki vera lægra en {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Vinsamlegast sláðu inn gildi sem passar við þrepastærð {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Gildið má ekki vera hærra en {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Ógild inntak",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Tölur eru ekki leyfðar.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Vinsamlegast fylltu út gildið til að passa við nauðsynlegt snið.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Það ætti að vera minnst {0} tákn.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Það ætti að vera mest {0} tákn.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Það ætti að vera fleiri en {0} og færri en {1} tákn.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Vinsamlegast fyllið úr að minnsta kosti {0} raðir.",
  // "Please select at least {0} option(s)."
  minSelectError: "Vinsamlegast veljið að minnsta kosti {0} möguleika.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Vinsamlegast veljið ekki fleiri en {0} möguleika.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' ætti að vera meira en eða jafnt og {1} minna en eða jafnt og {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "{0}' ætti að vera meira en eða jafnt og {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' ætti að vera minna en eða jafnt og {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Vinsamlegast sláið inn gilt netfang.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Tjáningin: {0} ætti að skila 'satt'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Beiðninn skilaði eftirfaranadi villu '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Beiðninng skilaði engum gögnum eða slóðinn var röng",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Skráinn skal ekki vera stærri en {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bæti, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Hámarksfjöldi skráa sem þú getur hlaðið upp er {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Ekki er hægt að hlaða upp skrám. Vinsamlegast bættu við rekli fyrir 'onUploadFiles' atvikið.",
  // "Response required: enter another value."
  otherRequiredError: "Vinamlegast fyllið út hitt gildið.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Gildið '{0}' er ekki ein af þeim valkostum sem eru í boði.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Skráinn þín var send. Vinsamlegast bíðið í nokkrar sekúndur og reynið aftur.",
  // "Loading..."
  loadingFile: "Hleður ...",
  // "Choose file(s)..."
  chooseFile: "Veldu skrár ...",
  // "No file selected"
  noFileChosen: "Engin skrá valin",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Dragðu og slepptu skrá hér eða smelltu á hnappinn hér að neðan til að velja skrá til að hlaða upp.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Viltu eyða skránni?",
  // "This value should be unique."
  keyDuplicationError: "Þetta gildi ætti að vera einstakt.",
  // "Add Column"
  addColumn: "Bæta við dálki",
  // "Add Row"
  addRow: "Bæta við röð",
  // "Remove"
  removeRow: "Fjarlægja",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Færðu röð {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Það eru engar raðir.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Röð {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Bæta við nýju",
  // "Remove"
  removePanel: "Fjarlægðu",
  // [Auto-translated] "Show Details"
  showDetails: "Sýna upplýsingar",
  // [Auto-translated] "Hide Details"
  hideDetails: "Fela upplýsingar",
  // "item"
  choices_Item: "hlutur",
  // [Auto-translated] "Choice option"
  choices_Choice: "Valmöguleiki",
  // "Column"
  matrix_column: "Dálkur",
  // "Row"
  matrix_row: "Röð",
  // [Auto-translated] "text"
  multipletext_itemname: "Texti",
  // "The results are being saved on the server..."
  savingData: "Niðurstöðurnar eru að spara á netþjóninum ... ",
  // "An error occurred and we could not save the results."
  savingDataError: "Villa kom upp og við gátum ekki vistað niðurstöðurnar.",
  // "The results were saved successfully!"
  savingDataSuccess: "Árangurinn var vistaður með góðum árangri!",
  // "Try again"
  saveAgainButton: "Reyndu aftur",
  // "min"
  timerMin: "mín",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Þú hefur eytt {0} á þessari síðu og {1} samtals.",
  // "You have spent {0} on this page."
  timerSpentPage: "Þú hefur eytt {0} á þessari síðu.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Þú hefur eytt {0} samtals.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Þú hefur eytt {0} af {1} á þessari síðu og {2} af {3} samtals.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Þú hefur eytt {0} af {1} á þessari síðu.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Þú hefur eytt {0} af {1} samtals.",
  // "Clear"
  clearCaption: "Hreinsa",
  // [Auto-translated] "Select"
  selectCaption: "Velja",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Kvittađu hér",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Engin undirskrift",
  // "Select File"
  chooseFileCaption: "Veldu skrá",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Taka mynd",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Smelltu á hnappinn hér að neðan til að taka mynd með myndavélinni.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Dragðu og slepptu eða veldu skrá til að hlaða upp eða taka mynd með myndavélinni.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Skipta út skrá",
  // "Remove this file"
  removeFileCaption: "Fjarlægðu þessa skrá",
  // "Yes"
  booleanCheckedLabel: "Já",
  // "No"
  booleanUncheckedLabel: "Nei",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Ertu viss um að þú viljir fjarlægja þessa skrá: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Ertu viss um að þú viljir fjarlægja allar skrár?",
  // "Question Title"
  questionTitlePatternText: "Spurningartitill",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Afturkalla",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Nota",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Loka",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Sláðu inn til að leita...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Engin gögn til að birta",
  // [Auto-translated] "Loading..."
  loadingPage: "Hleðsla...",
  // [Auto-translated] "Loading..."
  loadingData: "Hleðsla...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Engar færslur ennþá.\nSmelltu á hnappinn hér að neðan til að bæta við nýrri færslu.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Engar færslur",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nýtt spjald",
  // [Auto-translated] "More"
  more: "Fleiri",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "ÓKEI",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Allir valkostir eru valdir til röðunar",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Dragðu val hér til að raða þeim",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Staða fyrir {0}",
  // [Auto-translated] "OK"
  ok: "ÓKEI",
  // [Auto-translated] "Cancel"
  cancel: "Afturkalla",
  // "Create \"{0}\" item..."
  createCustomItem: "Búðu til \"{0}\" hlut...",
  // [Auto-translated] "Table of contents"
  toc: "Efnisyfirlit",
  // [Auto-translated] "Progress bar"
  progressbar: "Framvindustika",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Síða {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tómt",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ekki tómt",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Jafngildir",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Jafngildir ekki",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Inniheldur",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Inniheldur ekki",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Hvaða sem er",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ekkert af",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Allt",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Meiri en",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Minna en",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Stærri eða jafnt og",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Minna en eða jafnt",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Allar síur",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Allar síur: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Síur",
  // [Auto-translated] "Search"
  filterSearchLabel: "Leita",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Leitaðu eftir {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} eða {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, eða {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Sýna meira",
  // [Auto-translated] "Show Less"
  filterShowLess: "Sýna minna",
  // [Auto-translated] "Clear All"
  filterClearAll: "Hreinsið allt",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Skýrt {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Síu forstillingar",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Vista sem...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Vista",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Bæta við \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Síu forstillingar",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Sýna {0} atriði",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Sýna 1 atriði",
  // [Auto-translated] "Show results"
  filterShowResults: "Niðurstöður sýna",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Ný síuforstilling",
  // [Auto-translated] "Preset name"
  filterPresetName: "Forstillt nafn",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Reitir til að sía eftir",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Síunartjáning",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Sláðu inn fyrirfram ákveðið nafn.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Forstilling með þessu nafni er þegar til.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Veldu að minnsta kosti einn reit til að sía eftir.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Veldu að minnsta kosti eitt gildi fyrir hvern valinn reit.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Sláðu inn tjáningu.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Tjáningin er ekki gild.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Notaðu tjáning",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Veldu reiti",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Sláðu inn orðatiltæki hér...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Breyta foruppsetningu á síu",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Eyða",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Bæta við nýju...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Breyta valið...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Tjáning",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Breyting...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Leitaðu í síum og forstillingum",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Ekkert fannst, prófaðu mismunandi leitarorð",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Búa til síu með gervigreind",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Breyta forstillingu með gervigreind",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Lýstu síunni sem þú vilt...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Búa til síu",
  // [Auto-translated] "Edit"
  filterAiEdit: "Breyta",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Að framleiða...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Klipping...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI gat ekki búið til síu. Reyndu aftur.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Gervigreind gat ekki búið til síu af þessari lýsingu.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "Til að velja",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "til að slökkva á",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Til að rata",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "til að halda áfram",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "að leggja fram",
  // [Auto-translated] "or"
  keyboardHintOrText: "eða",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "fyrir nýja línu",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Í næsta valkost",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "að hreyfa sig",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "til að opna",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "til að loka",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "fyrir feitletrað",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "fyrir skáletrun",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "fyrir undirstrikun",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Uppsetning",
  // [Auto-translated] "Bold"
  richTextBold: "Feitletrað",
  // [Auto-translated] "Italic"
  richTextItalic: "Skáletrað",
  // [Auto-translated] "Underline"
  richTextUnderline: "Undirstrikaðu",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strika í gegn",
  // [Auto-translated] "Link"
  richTextLink: "Tengill",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Punktalisti",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Númeraður listi",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Skýr uppsetning",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Titill tengils",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Fjarlægja tengil",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Afrita tengil",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Breyta hlekk",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// eða mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Sláðu inn tengil sem byrjar á http://, https:// eða mailto:"
};

setupLocale({ localeCode: "is", strings: icelandicSurveyStrings, nativeName: "íslenska", englishName: "Icelandic" });