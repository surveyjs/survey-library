import { setupLocale } from "survey-core";

export var czechSurveyStrings = {
  // "Previous"
  pagePrevText: "Předchozí",
  // "Next"
  pageNextText: "Další",
  // [Auto-translated] "First"
  pageFirstText: "První",
  // [Auto-translated] "Last"
  pageLastText: "Poslední",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Vybrat stránku",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Seřadit podle {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Vysoké - Nízké",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Nízké - Vysoké",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Abeceda, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Abeceda, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Nejnovější poprvé",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Nejstarší první",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Seřazeno podle {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, pak do {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Seřadit podle",
  // [Auto-translated] "Default"
  sortDefaultText: "Výchozí stav",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sort field",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Pořadí třídění",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Přidat úroveň třídění",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Odstraňte úroveň třídění {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sortovací pole {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Pořadí třídění {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Zobrazit všechny úrovně sortování",
  // [Auto-translated] "Add New"
  sortAddNewText: "Přidat nové",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Přesun třídění úrovně {0}",
  // "Complete"
  completeText: "Dokončit",
  // "Preview"
  previewText: "Náhled",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Náhled",
  // "Edit"
  editText: "Upravit",
  // "Start"
  startSurveyText: "Začít",
  // [Auto-translated] "Please leave a comment"
  commentText: "Zanechte prosím komentář",
  // "Other (describe)"
  otherItemText: "Jiná odpověď (napište)",
  // "None"
  noneItemText: "Žádný",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Odmítnout odpovědět",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Nevím",
  // "Select All"
  selectAllItemText: "Vybrat vše",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Zrušit výběr všech",
  // "Page {0} of {1}"
  progressText: "Strana {0} z {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} z {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Záznam {0} z {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Zodpovězené otázky: {0} / {1}",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Otázka {0} z {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Průzkum neobsahuje žádné otázky.",
  // "Thank you for completing the survey"
  completingSurvey: "Děkujeme za vyplnění průzkumu!",
  // "You have already completed this survey."
  completingSurveyBefore: "Naše záznamy ukazují, že jste tento průzkum již dokončil/a.",
  // "Loading Survey..."
  loadingSurvey: "Probíhá načítání průzkumu...",
  // "Select..."
  placeholder: "Vyberte...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Vybrat...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Vybrat...",
  // "value"
  value: "hodnota",
  // "Response required."
  requiredError: "Odpovězte prosím na otázku.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Pro pokračování musíte zvolit Ano.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Hodnota je nesprávná.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Hodnota obsahuje neznámé klíče: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Odpovězte prosím alespoň jednu otázku.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Odpovězte prosím na všechny otázky.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Každý řádek musí mít jedinečnou hodnotu.",
  // "The value should be numeric."
  numericError: "V tomto poli lze zadat pouze čísla.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Hodnota by neměla být menší než {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Zadejte hodnotu, která odpovídá velikosti kroku {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Hodnota by neměla být větší než {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Neplatný vstup",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Čísla nejsou povolena.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Prosím, vyplňte hodnotu tak, aby odpovídala požadovanému formátu.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Zadejte prosím alespoň {0} znaků.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Zadejte prosím méně než {0} znaků.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Zadejte prosím více než {0} a méně než {1} znaků.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Vyplňte prosím alespoň {0} řádků.",
  // "Please select at least {0} option(s)."
  minSelectError: "Vyberte prosím alespoň {0} varianty.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Nevybírejte prosím více než {0} variant.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Odpověď '{0}' by mělo být větší nebo rovno {1} a menší nebo rovno {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Odpověď '{0}' by mělo být větší nebo rovno {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Odpověď '{0}' by mělo být menší nebo rovno {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Zadejte prosím platnou e-mailovou adresu.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Výraz: {0} by měl vrátit hodnotu „true“.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Požadavek vrátil chybu '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Požadavek nevrátil data nebo je neplatná vlastnost 'path'",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Velikost souboru by neměla být větší než {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bajty, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maximální počet souborů, které můžete nahrát, je {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Soubory nelze nahrát. Přidejte obslužnou rutinu pro událost 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Zadejte prosím jinou hodnotu.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Hodnota '{0}' není jednou z dostupných možností.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Váš soubor se nahrává. Zkuste to prosím za několik sekund.",
  // "Loading..."
  loadingFile: "Načítání...",
  // "Choose file(s)..."
  chooseFile: "Vyberte soubory...",
  // "No file selected"
  noFileChosen: "Není zvolený žádný soubor",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Sem přetáhněte soubor nebo klikněte na tlačítko níže a vyberte soubor, který chcete nahrát.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Chcete záznam smazat?",
  // "This value should be unique."
  keyDuplicationError: "Tato hodnota by měla být unikátní.",
  // "Add Column"
  addColumn: "Přidat sloupec",
  // "Add Row"
  addRow: "Přidat řádek",
  // "Remove"
  removeRow: "Odstranit",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Přesuňte řadu {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Neexistují žádné řádky.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Řádek {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Přidat nový",
  // "Remove"
  removePanel: "Odstranit",
  // [Auto-translated] "Show Details"
  showDetails: "Zobrazit podrobnosti",
  // [Auto-translated] "Hide Details"
  hideDetails: "Skrýt podrobnosti",
  // "item"
  choices_Item: "položka",
  // [Auto-translated] "Choice option"
  choices_Choice: "Možnost volby",
  // "Column"
  matrix_column: "Sloupec",
  // "Row"
  matrix_row: "Řádek",
  // [Auto-translated] "text"
  multipletext_itemname: "Text",
  // "The results are being saved on the server..."
  savingData: "Výsledky se ukládají na server...",
  // "An error occurred and we could not save the results."
  savingDataError: "Došlo k chybě a výsledky jsme nemohli uložit.",
  // "The results were saved successfully!"
  savingDataSuccess: "Výsledky byly úspěšně uloženy!",
  // "Try again"
  saveAgainButton: "Zkuste to znovu",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Na této stránce jste strávil/a celkem {0} z {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Na této stránce jste strávil/a {0}.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Celkem jste strávil/a {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Na této stránce jste strávil/a {0} z {1} a celkem {2} z {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Na této stránce jste strávil/a {0} z {1}.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Celkově jste strávil/a {0} z {1}.",
  // "Clear"
  clearCaption: "Vymazat",
  // [Auto-translated] "Select"
  selectCaption: "Vybrat",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Podepište se zde",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Bez podpisu",
  // "Select File"
  chooseFileCaption: "Vyberte soubor",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Pořídit fotografii",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kliknutím na tlačítko níže pořídíte fotografii pomocí fotoaparátu.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Přetáhněte nebo vyberte soubor, který chcete nahrát nebo pořiďte fotografii pomocí fotoaparátu.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Nahradit soubor",
  // "Remove this file"
  removeFileCaption: "Odeberte tento soubor",
  // "Yes"
  booleanCheckedLabel: "Ano",
  // "No"
  booleanUncheckedLabel: "Ne",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Opravdu chcete odebrat tento soubor: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Opravdu chcete odstranit všechny soubory?",
  // "Question Title"
  questionTitlePatternText: "Název otázky",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Zrušit",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Použít",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Zavřít",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Zadejte hledaný text...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Žádná data k zobrazení",
  // [Auto-translated] "Loading..."
  loadingPage: "Nakládka...",
  // [Auto-translated] "Loading..."
  loadingData: "Nakládka...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Zatím žádné záznamy.\nKliknutím na tlačítko níže přidáte novou položku.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Žádné vstupy",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nový panel",
  // [Auto-translated] "More"
  more: "Více",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Všechny možnosti jsou vybrány pro pořadí",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Přetažením voleb sem je seřadíte",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Hodnost pro {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Zrušit",
  // "Create \"{0}\" item..."
  createCustomItem: "Vytvořte položku \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Obsah",
  // [Auto-translated] "Progress bar"
  progressbar: "Indikátor průběhu",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Stránka {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Prázdné",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Není prázdné",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Rovná se",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nerovná se",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Obsahuje",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Neobsahuje",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Jakýkoli z",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Žádné z",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Všichni",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Větší než",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Méně než",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Větší nebo rovno",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Menší nebo rovno",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Všechny filtry",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Všechny filtry: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtry",
  // [Auto-translated] "Search"
  filterSearchLabel: "Hledat",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Hledat podle {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} nebo {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, nebo {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Zobrazit více",
  // [Auto-translated] "Show Less"
  filterShowLess: "Zobrazit méně",
  // [Auto-translated] "Clear All"
  filterClearAll: "Vymazat vše",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Vyčistit {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Přednastavení filtrů",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Uložit jako...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Uložit",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Přidejte \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Přednastavení filtrů",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Zobrazit {0} položky",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Zobrazit 1 položku",
  // [Auto-translated] "Show results"
  filterShowResults: "Zobrazit výsledky",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nové přednastavení filtru",
  // [Auto-translated] "Preset name"
  filterPresetName: "Název přednastavení",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Pole k filtrování",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Výraz filtru",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Zadejte název přednastavené postavy.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Přednastavení s tímto názvem již existuje.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Vyberte alespoň jedno pole, podle kterého chcete filtrovat.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Vyberte alespoň jednu hodnotu pro každé vybrané pole.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Zadejte výraz.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Tento výraz není platný.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Použijte výraz",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Vyberte pole",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Zadejte zde výraz...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Upravit přednastavení filtru",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Smazat",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Přidat nové...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Upravit vybrané...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Výraz",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Vyhledávání ve filtrech a předvolbách",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nic nenalezeno, zkuste různá klíčová slova",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Generování filtru pomocí AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Úprava přednastavení pomocí AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Popište filtr, který chcete...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generovat filtr",
  // [Auto-translated] "Edit"
  filterAiEdit: "Edit",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generování...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Úpravy...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI nedokázala vytvořit filtr. Zkuste to znovu.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI nedokázala vytvořit filtr tohoto popisu.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "d",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "m",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "r",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "h",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "H",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "M",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "t",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "T",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "pro výběr",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "přepínat",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Navigace",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "pokračování",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "k odeslání",
  // [Auto-translated] "or"
  keyboardHintOrText: "nebo",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "pro novou trať",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Na další možnost",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "Přesunout se",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "otevřít",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Zavřít",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "pro tučné",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "pro kurzívu",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "pro podtržení",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formátování",
  // [Auto-translated] "Bold"
  richTextBold: "Tučné",
  // [Auto-translated] "Italic"
  richTextItalic: "Kurzíva",
  // [Auto-translated] "Underline"
  richTextUnderline: "Podtržení",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Přeškrtnout",
  // [Auto-translated] "Link"
  richTextLink: "Odkaz",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Odrážkový seznam",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Číslovaný seznam",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Jasné formátování",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Název odkazu",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Odstranit odkaz",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopírovat odkaz",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Odkaz na úpravu",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// nebo mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Zadejte odkaz, který začíná na http://, https:// nebo mailto:"
};

setupLocale({ localeCode: "cs", strings: czechSurveyStrings, nativeName: "čeština", englishName: "Czech" });