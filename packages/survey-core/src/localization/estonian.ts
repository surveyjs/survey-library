import { setupLocale } from "survey-core";

export var estonianSurveyStrings = {
  // "Previous"
  pagePrevText: "Tagasi",
  // "Next"
  pageNextText: "Edasi",
  // [Auto-translated] "First"
  pageFirstText: "Esimene",
  // [Auto-translated] "Last"
  pageLastText: "Viimane",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Vali lehekülg",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sorteeri {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Kõrge - Madal",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Madal - Kõrge",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Tähestik, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Tähestik, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Uusim esimene",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Vanim esimene",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sorteeritud {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, siis {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sorteeri vastavalt",
  // [Auto-translated] "Default"
  sortDefaultText: "Vaikimisi",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sorteerimisväli",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sorteerimise järjekord",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Lisa sorteerimistase",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Eemalda sorteerimistase {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sorteeri välja {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sorteerimisjärjekord {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Näita kõiki sorteerimistasemeid",
  // [Auto-translated] "Add New"
  sortAddNewText: "Lisa uus",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Liigutuste sorteerimise tase {0}",
  // "Complete"
  completeText: "Lõpeta",
  // "Preview"
  previewText: "Eelvaade",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Eelvaade",
  // "Edit"
  editText: "Muuda",
  // "Start"
  startSurveyText: "Alusta",
  // [Auto-translated] "Please leave a comment"
  commentText: "Palun jäta kommentaar",
  // "Other (describe)"
  otherItemText: "Muu (täpsusta)",
  // "None"
  noneItemText: "Mitte midagi",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Keeldu vastamast",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Ei tea",
  // "Select All"
  selectAllItemText: "Vali kõik",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Kõigi valiku tühistamine",
  // "Page {0} of {1}"
  progressText: "Lehekülg {0}/{1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Kirje {0}/{1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Paneel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Vastatud {0} küsimust {1}-st",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Küsimus {0}/{1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Selles uuringus ei ole ühtki nähtavat lehekülge või küsimust.",
  // "Thank you for completing the survey"
  completingSurvey: "Aitäh, et vastasid ankeedile!",
  // "You have already completed this survey."
  completingSurveyBefore: "Meie andmetel oled sa sellele ankeedile juba vastanud.",
  // "Loading Survey..."
  loadingSurvey: "Laen ankeeti...",
  // "Select..."
  placeholder: "Vali...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Valima...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Valima...",
  // "value"
  value: "väärtus",
  // "Response required."
  requiredError: "Palun vasta küsimusele.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Jätkamiseks pead valima Jah.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Väärtus on vale.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Väärtus sisaldab tundmatuid võtmeid: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Palun vasta vähemalt ühele küsimusele.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Palun anna vastus igal real.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Igal real peab olema kordumatu väärtus.",
  // "The value should be numeric."
  numericError: "See peaks olema numbriline väärtus.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Väärtus ei tohiks olla väiksem kui {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Sisestage väärtus, mis vastab {0} sammu suurusele.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Väärtus ei tohiks olla suurem kui {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Kehtetu sisend",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Numbrid ei ole lubatud.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Palun täida väärtus, et see vastaks nõutud formaadile.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Palun sisesta vähemalt {0} tähemärki.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Palun ära sisesta rohkem kui {0} tähemärki.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Sisesta palun {0} - {1} tähemärki.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Sisesta plaun vähemalt {0} rida.",
  // "Please select at least {0} option(s)."
  minSelectError: "Palun vali vähemalt {0} varianti.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Palun vali kõige rohkem {0} varianti.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' peaks olema võrdne või suurem kui {1} ja võrdne või väiksem kui {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' peaks olema võrdne või suurem kui {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' peaks olema võrnde või väiksem kui {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Sisesta palun korrektne e-posti aadress.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Avaldis: {0} peaks tagastama tõese.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Taotlus tagastas vea „{0}”. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Taotlus tagastas tühjad andmed või atribuut 'path' on vale",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Faili suurus ei tohi ületada {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Baitid, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maksimaalne failide arv, mida saad üles laadida, on {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Faile ei saa üles laadida. Palun lisage sündmuse \"onUploadFiles\" jaoks käitleja.",
  // "Response required: enter another value."
  otherRequiredError: "Sisesta palun muu vastus.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Väärtus '{0}' ei ole üks saadaolevatest valikutest.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Sinu fail laeb üles. Palun oota mõned sekundid ning proovi seejärel uuesti.",
  // "Loading..."
  loadingFile: "Laen...",
  // "Choose file(s)..."
  chooseFile: "Vali fail(id)...",
  // "No file selected"
  noFileChosen: "Faili pole valitud",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Pukseerige fail siia või klõpsake alloleval nupul, et valida üleslaaditav fail.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Kas tahad kirje kustutada?",
  // "This value should be unique."
  keyDuplicationError: "See väärtus peab olema unikaalne.",
  // "Add Column"
  addColumn: "Lisa veerg",
  // "Add Row"
  addRow: "Lisa rida",
  // "Remove"
  removeRow: "Eemalda",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Liiguta rida {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Ridu pole.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Rida {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Lisa uus",
  // "Remove"
  removePanel: "Eemalda",
  // [Auto-translated] "Show Details"
  showDetails: "Näita detaile",
  // [Auto-translated] "Hide Details"
  hideDetails: "Peida üksikasjad",
  // "item"
  choices_Item: "üksus",
  // [Auto-translated] "Choice option"
  choices_Choice: "Valiku valik",
  // "Column"
  matrix_column: "Veerg",
  // "Row"
  matrix_row: "Rida",
  // [Auto-translated] "text"
  multipletext_itemname: "Tekst",
  // "The results are being saved on the server..."
  savingData: "Salvestan andmed serveris...",
  // "An error occurred and we could not save the results."
  savingDataError: "Tekkis viga ning me ei saanud vastuseid salvestada.",
  // "The results were saved successfully!"
  savingDataSuccess: "Vastuste salvestamine õnnestus!",
  // "Try again"
  saveAgainButton: "Proovi uuesti",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Oled veetnud {0} sellel lehel ning kokku {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Oled veetnud {0} sellel lehel.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Oled veetnud {0} kokku.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Oled kulutanud {0} võimalikust {1} sellel lehel ning {2} võimalikust {3} kokku.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Oled kulutanud {0} võimalikust {1} sellel lehel.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Oled kulutanud {0} võimalikust {1} koguajast.",
  // "Clear"
  clearCaption: "Puhasta",
  // [Auto-translated] "Select"
  selectCaption: "Valima",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Allkirjasta siin",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Allkiri puudub",
  // "Select File"
  chooseFileCaption: "Vali fail",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Pildistamine",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kaamera abil pildistamiseks klõpsake allolevat nuppu.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Pukseerige või valige üleslaaditav fail või pildistage seda kaamera abil.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Asenda fail",
  // "Remove this file"
  removeFileCaption: "Eemalda see fail",
  // "Yes"
  booleanCheckedLabel: "Jah",
  // "No"
  booleanUncheckedLabel: "Ei",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Oled sa kindel, et soovid selle faili eemaldada: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Oled sa kindel, et soovid eemaldada kõik failid?",
  // "Question Title"
  questionTitlePatternText: "Küsimuse pealkiri",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Tühistama",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Kohaldata",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Sulge",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Tippige otsimiseks...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Kuvatavaid andmeid pole",
  // [Auto-translated] "Loading..."
  loadingPage: "Laadimise...",
  // [Auto-translated] "Loading..."
  loadingData: "Laadimise...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Sissekandeid veel pole.\nUue kirje lisamiseks klõpsake alloleval nupul.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Sissekandeid pole",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Uus paneel",
  // [Auto-translated] "More"
  more: "Rohkem",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Kõik valikud valitakse järjestamiseks",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Lohistage valikud siia, et neid järjestada",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Tase {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Tühistama",
  // "Create \"{0}\" item..."
  createCustomItem: "Looge üksus \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Sisukord",
  // [Auto-translated] "Progress bar"
  progressbar: "Edenemisriba",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Lehekülg {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tühi",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ei ole tühi",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Võrdne",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Ei võrdu",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Sisaldab",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Ei sisalda",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Ükskõik milline",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Mitte ühtegi",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Kõik",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Suurem kui",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Vähem kui",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Suurem või võrdne",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Väiksem või võrdne",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Kõik filtrid",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Kõik filtrid: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtrid",
  // [Auto-translated] "Search"
  filterSearchLabel: "Otsing",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Otsi {0} järgi",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} või {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} või {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Näita rohkem",
  // [Auto-translated] "Show Less"
  filterShowLess: "Näita vähem",
  // [Auto-translated] "Clear All"
  filterClearAll: "Tühjenda kõik",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Tühjenda {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filtri eelseadistused",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Salvesta kui...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Salvesta",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Lisa \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filtri eelseadistused",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Näita {0} üksust",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Näita 1 eset",
  // [Auto-translated] "Show results"
  filterShowResults: "Näita tulemusi",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Uus filtri eelseade",
  // [Auto-translated] "Preset name"
  filterPresetName: "Eelseade nimi",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Filtreeritavad väljad",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filtri avaldis",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Sisestage eelseadistuse nimi.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Selle nimega eelseadistus on juba olemas.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Vali vähemalt üks väli, mille järgi filtreerida.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Valige iga valitud välja kohta vähemalt üks väärtus.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Sisestage avaldis.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Avaldis ei ole kehtiv.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Kasuta avaldist",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Vali väljad",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Kirjuta siia väljend...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Muuda filtri eelseadet",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Kustuta",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Lisa uus...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Muuda valitut...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} väljendus",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Muuda...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Otsing filtrites ja eelseadistustes",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Midagi ei leitud, proovi erinevaid märksõnu",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Loo filter tehisintellekti abil",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Muuda eelseadet AI-ga",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Kirjelda filtrit, mida soovid...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Genereeri filter",
  // [Auto-translated] "Edit"
  filterAiEdit: "Muuda",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Genereerimine...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Toimetamine...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Tehisintellekt ei suutnud filtrit luua. Proovi uuesti.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Tehisintellekt ei suutnud sellist kirjeldust filtreerida.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "valida",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "et lülituda",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "navigeerimiseks",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "jätkama",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "alluda",
  // [Auto-translated] "or"
  keyboardHintOrText: "või",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "uue liini jaoks",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Järgmisele valikule",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "liikuma",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "avada",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "et lõpetada",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "paksus kirjas",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "kaldkirja jaoks",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "allajoonimiseks",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Vormindus",
  // [Auto-translated] "Bold"
  richTextBold: "Paksus kirjas",
  // [Auto-translated] "Italic"
  richTextItalic: "kaldkiri",
  // [Auto-translated] "Underline"
  richTextUnderline: "Allajooni",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Läbikriipsutamine",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Punktidega nimekiri",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Nummerdatud nimekiri",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Selge vormindus",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Lingi pealkiri",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Eemalda link",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopeeri link",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Muuda linki",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// või mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Sisestage link, mis algab sõnadega http://, https:// või mailto:"
};

setupLocale({ localeCode: "et", strings: estonianSurveyStrings, nativeName: "eesti keel", englishName: "Estonian" });