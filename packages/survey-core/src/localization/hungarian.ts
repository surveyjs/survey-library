import { setupLocale } from "survey-core";

export var hungarianSurveyStrings = {
  // "Previous"
  pagePrevText: "Vissza",
  // "Next"
  pageNextText: "Tovább",
  // [Auto-translated] "First"
  pageFirstText: "Első",
  // [Auto-translated] "Last"
  pageLastText: "Utolsó",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Oldal kiválasztása",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Rendezd {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Magas - Alacsony",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Alacsony - Magas",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Ábécé, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Ábécé, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Legújabb első",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Első a legidősebb",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Rendezve {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, aztán {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Rendezd",
  // [Auto-translated] "Default"
  sortDefaultText: "Alapértelmezés",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sorolás mező",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sorolási sorrend",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Szűrési szint hozzáadása",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Szűrj a rendezési szintet {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sorolj mezőt {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Rendezés sorrendje {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Minden sortozási szintet mutat",
  // [Auto-translated] "Add New"
  sortAddNewText: "Add hozzá az újat",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Lépésrendezési szint {0}",
  // "Complete"
  completeText: "Kész",
  // "Preview"
  previewText: "Előnézet",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Előzetes",
  // "Edit"
  editText: "Szerkesztés",
  // "Start"
  startSurveyText: "Rajt",
  // [Auto-translated] "Please leave a comment"
  commentText: "Kérjük, írjon megjegyzést",
  // "Other (describe)"
  otherItemText: "Egyéb (adja meg)",
  // "None"
  noneItemText: "Egyik sem",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "A válaszadás megtagadása",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Nem tudom",
  // "Select All"
  selectAllItemText: "Mindet kiválaszt",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Az összes kijelölésének megszüntetése",
  // "Page {0} of {1}"
  progressText: "{0}./{1} oldal",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} {1} közül",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} / {1} rekord",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Válaszolt kérdések: {0} / {1}",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Kérdés {0}/{1}",
  // [Auto-translated] "The survey doesn't contain any visible elements."
  emptySurvey: "A felmérés nem tartalmaz látható elemeket.",
  // "Thank you for completing the survey"
  completingSurvey: "Köszönjük, hogy kitöltötte felmérésünket!",
  // "You have already completed this survey."
  completingSurveyBefore: "Már kitöltötte a felmérést.",
  // "Loading Survey..."
  loadingSurvey: "Felmérés betöltése...",
  // "Select..."
  placeholder: "Válasszon...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Kiválaszt...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Kiválaszt...",
  // "value"
  value: "érték",
  // "Response required."
  requiredError: "Kérjük, válaszolja meg ezt a kérdést!",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "A folytatáshoz Igent kell választanod.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Az érték helytelen.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Az érték ismeretlen kulcsokat tartalmaz: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Kérjük, válaszoljon legalább egy kérdésre.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Kérjük adjon választ minden sorban!",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Minden sornak egyedi értékkel kell rendelkeznie.",
  // "The value should be numeric."
  numericError: "Az érték szám kell, hogy legyen!",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Az érték nem lehet kisebb, mint {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Kérjük, adjon meg egy értéket, amely megfelel a {0} lépésméretének.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Az érték nem lehet nagyobb, mint {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Érvénytelen bemenet",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Számok nem engedélyezettek.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Kérjük, töltse ki az értéket, hogy megfeleljen a szükséges formátumnak.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Adjon meg legalább {0} karaktert!",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Legfeljebb {0} karaktert adjon meg!",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Adjon meg legalább {0}, de legfeljebb {1} karaktert!",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Töltsön ki minimum {0} sort!",
  // "Please select at least {0} option(s)."
  minSelectError: "Válasszon ki legalább {0} lehetőséget!",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Ne válasszon többet, mint {0} lehetőség!",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' legyen nagyobb, vagy egyenlő, mint {1} és kisebb, vagy egyenlő, mint {2}!",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' legyen legalább {1}!",
  // "The '{0}' should be at most {1}"
  numericMax: "The '{0}' ne legyen nagyobb, mint {1}!",
  // "Please enter a valid e-mail address."
  invalidEmail: "Adjon meg egy valós email címet!",
  // "The expression: {0} should return 'true'."
  invalidExpression: "A következő kifejezés: {0} vissza kell adnia az „igaz” értéket.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "A lekérdezés hibával tért vissza: '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "A lekérdezés üres adattal tért vissza, vagy a 'path' paraméter helytelen.",
  // "The file size should not exceed {0}."
  exceedMaxSize: "A méret nem lehet nagyobb, mint {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bájtok, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "A maximális fájlszám, amit feltölthetsz, {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "A fájlok nem tölthetők fel. Adjon hozzá egy kezelőt az \"onUploadFiles\" eseményhez.",
  // "Response required: enter another value."
  otherRequiredError: "Adja meg az egyéb értéket!",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "A '{0}' érték nem az elérhető választási lehetőségek közül.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Feltöltés folyamatban. Várjon pár másodpercet, majd próbálja újra.",
  // "Loading..."
  loadingFile: "Betöltés...",
  // "Choose file(s)..."
  chooseFile: "Fájlok kiválasztása ...",
  // "No file selected"
  noFileChosen: "Nincs kiválasztva fájl",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Dobjon ide egy fájlt, vagy kattintson az alábbi gombra a fájl betöltéséhez.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Törli ezt a rekordot?",
  // "This value should be unique."
  keyDuplicationError: "Az értéknek egyedinek kell lennie.",
  // "Add Column"
  addColumn: "Oszlop hozzáadása",
  // "Add Row"
  addRow: "Sor hozzáadása",
  // "Remove"
  removeRow: "Eltávolítás",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mozgás sor{0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Nincsenek sorok.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "{rowIndex} sor",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Új hozzáadása",
  // "Remove"
  removePanel: "Eltávolítás",
  // [Auto-translated] "Show Details"
  showDetails: "Mutasd a részleteket",
  // [Auto-translated] "Hide Details"
  hideDetails: "Részletek elrejtése",
  // "item"
  choices_Item: "elem",
  // [Auto-translated] "Choice option"
  choices_Choice: "Választási lehetőség",
  // "Column"
  matrix_column: "Oszlop",
  // "Row"
  matrix_row: "Sor",
  // [Auto-translated] "text"
  multipletext_itemname: "SMS",
  // "The results are being saved on the server..."
  savingData: "Eredmény mentése a szerverre...",
  // "An error occurred and we could not save the results."
  savingDataError: "Egy hiba folytán nem tudtuk elmenteni az eredményt.",
  // "The results were saved successfully!"
  savingDataSuccess: "Eredmény sikeresen mentve!",
  // "Try again"
  saveAgainButton: "Próbálja újra",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "SEC",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Ön {0} összeget költött ezen az oldalon, és összesen {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "{0} összeget költött ezen az oldalon.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Összesen {0} költött.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Ön {0} / {1} összeget költött ezen az oldalon, és összesen {2} / {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Ön {0} / {1} összeget költött ezen az oldalon.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Összesen {0} / {1} összeget költött el.",
  // "Clear"
  clearCaption: "Törlés",
  // [Auto-translated] "Select"
  selectCaption: "Kiválaszt",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Írja alá itt",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Nincs aláírás",
  // "Select File"
  chooseFileCaption: "Válassz fájlt",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Fotó készítése",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kattintson az alábbi gombra, hogy fényképet készítsen a fényképezőgéppel.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Húzzon át vagy válasszon ki egy fájlt, amelyet fel szeretne tölteni vagy fényképet szeretne készíteni a kamerával.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Fájl cseréje",
  // "Remove this file"
  removeFileCaption: "Távolítsa el ezt a fájlt",
  // "Yes"
  booleanCheckedLabel: "Igen",
  // "No"
  booleanUncheckedLabel: "Nem",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Biztosan eltávolítja ezt a fájlt: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Biztosan el akarja távolítani az összes fájlt?",
  // "Question Title"
  questionTitlePatternText: "Kérdés címe",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Érvénytelenít",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Alkalmaz",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Bezárás",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Írja be a kereséshez...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nincs megjeleníthető adat",
  // [Auto-translated] "Loading..."
  loadingPage: "Berakás...",
  // [Auto-translated] "Loading..."
  loadingData: "Berakás...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Még nincs nevezés.\nKattintson az alábbi gombra új bejegyzés hozzáadásához.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Nincs nevezés",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Új panel",
  // [Auto-translated] "More"
  more: "Több",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OKÉ",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Minden választás kiválasztásra kerül a rangsoroláshoz",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Húzza ide a választási lehetőségeket a rangsoroláshoz",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang a {0}",
  // [Auto-translated] "OK"
  ok: "OKÉ",
  // [Auto-translated] "Cancel"
  cancel: "Érvénytelenít",
  // "Create \"{0}\" item..."
  createCustomItem: "\"{0}\" elem létrehozása...",
  // [Auto-translated] "Table of contents"
  toc: "Tartalomjegyzék",
  // [Auto-translated] "Progress bar"
  progressbar: "Folyamatjelző sáv",
  // [Auto-translated] "Page {0}"
  progressbarPage: "{0} oldal",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Üres",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nem üres",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Egyenlő",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nem egyenlő",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Tartalmazza",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Nem tartalmaz",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Bármelyik",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Egyik sem",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Mind",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Nagyobb, mint",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Kevesebb, mint",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Nagyobb vagy egyenlő",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Kisebb vagy egyenlő",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Minden szűrő",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Minden szűrő: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Szűrők",
  // [Auto-translated] "Search"
  filterSearchLabel: "Keresés",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Keresés {0} szerint",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} vagy {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, vagy {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Mutass többet",
  // [Auto-translated] "Show Less"
  filterShowLess: "Mutass kevesebbet",
  // [Auto-translated] "Clear All"
  filterClearAll: "Összes törlése",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Tiszta {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Szűrőelőbeállítások",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Mentsd el...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Mentés",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Adj hozzá \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Szűrőelőbeállítások",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Elem {0} megjelenítése",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "1 tétel megjelenítése",
  // [Auto-translated] "Show results"
  filterShowResults: "Eredmények megjelenítése",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Új szűrő előbeállítás",
  // [Auto-translated] "Preset name"
  filterPresetName: "Előbeállítás név",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Szűrendő mezők",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Szűrőkifejezés",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Adjon meg egy előbeállítás nevet.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Ezzel a nevével már létezik egy előbeállítás.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Jelöljön ki legalább egy mezőt, amely alapján szűrni szeretné.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Minden kiválasztott mezőhöz jelöljön ki legalább egy értéket.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Adjon meg egy kifejezést.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "A kifejezés nem érvényes.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Kifejezés használata",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Mezők kiválasztása",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Írjon be ide egy kifejezést...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Szűrő előbeállítás szerkesztése",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Törlés",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Új... hozzáadása",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Kiválasztott szerkesztése...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} kifejezés",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Szerkesztés...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Keresés szűrőkben és előbeállításokban",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Semmit sem találtam, próbálj ki más kulcsszavakat",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Szűrő generálása mesterséges intelligenciával",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Előbeállítás szerkesztése AI-val",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Írd le a kívánt szűrőt...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Szűrő generálása",
  // [Auto-translated] "Edit"
  filterAiEdit: "Szerkesztés",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generálva...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Szerkesztés...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Az MI nem tudott szűrőt készíteni. Próbáld újra.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Az MI nem tudott szűrőt készíteni ebből a leírásból.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "kiválasztani",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "kapcsolódni",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Navigációhoz",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "folytatni",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "benyújtani",
  // [Auto-translated] "or"
  keyboardHintOrText: "vagy",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "egy új vonalhoz",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "A következő opcióhoz",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "mozogni",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "megnyitni",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "zárni",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "félkövér",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "dőlt betűvel",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "aláhúzáshoz",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formázás",
  // [Auto-translated] "Bold"
  richTextBold: "Félkövér",
  // [Auto-translated] "Italic"
  richTextItalic: "dőlt betűs",
  // [Auto-translated] "Underline"
  richTextUnderline: "Aláhúzás",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Áthúzás",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Felsorolásos lista",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Számozott lista",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Tiszta formázás",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Link cím",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Link eltávolítása",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Link másolása",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Link szerkesztése",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// vagy mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Adjon meg egy hivatkozást, amely http://, https:// vagy mailto betűkkel kezdődik:"
};

setupLocale({ localeCode: "hu", strings: hungarianSurveyStrings, nativeName: "magyar", englishName: "Hungarian" });