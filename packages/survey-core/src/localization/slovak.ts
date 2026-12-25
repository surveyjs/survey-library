import { setupLocale } from "survey-core";

export var slovakSurveyStrings = {
  // "Previous"
  pagePrevText: "Predchádzajúca",
  // "Next"
  pageNextText: "Ďalej",
  // [Auto-translated] "First"
  pageFirstText: "Prvá",
  // [Auto-translated] "Last"
  pageLastText: "Posledný",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Vybrať stránku",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Zoradiť podľa {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Vysoké - Nízke",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Nízke - Vysoké",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Abeceda, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Abeceda, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Najnovšie prvé",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Najstarší prvýkrát",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Zoradené podľa {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, potom do {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Zoradiť podľa",
  // [Auto-translated] "Default"
  sortDefaultText: "Predvolený stav",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sort pole",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Poradie triedenia",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Pridať úroveň triedenia",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Odstráňte triedenie {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sortovacie pole {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Poradie triedenia {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Zobraziť všetky úrovne triedenia",
  // [Auto-translated] "Add New"
  sortAddNewText: "Pridať nové",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Presunúť triedenie úrovne {0}",
  // "Complete"
  completeText: "Dokončené",
  // "Preview"
  previewText: "Ukážka",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Náhľad",
  // "Edit"
  editText: "Upraviť",
  // "Start"
  startSurveyText: "Spustiť",
  // [Auto-translated] "Please leave a comment"
  commentText: "Zanechajte komentár",
  // "Other (describe)"
  otherItemText: "Iné (opíšte)",
  // "None"
  noneItemText: "Žiadne",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Odmietnuť odpovedať",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Neviem",
  // "Select All"
  selectAllItemText: "Vybrať všetky",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Zrušte výber všetkých",
  // "Page {0} of {1}"
  progressText: "Strana {0} z {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Záznam {0} z {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Zodpovedané otázky {0}/{1}",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Otázka {0} z {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "V prieskume nie je žiadna vidieľná stránka ani otázka.",
  // "Thank you for completing the survey"
  completingSurvey: "Ďakujeme vám za dokončenie prieskumu.",
  // "You have already completed this survey."
  completingSurveyBefore: "Podľa našich záznamov ste už tento prieskum dokončili.",
  // "Loading Survey..."
  loadingSurvey: "Načítanie prieskumu...",
  // "Select..."
  placeholder: "Vybrať...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Vybrať...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Vybrať...",
  // "value"
  value: "hodnota",
  // "Response required."
  requiredError: "Požaduje sa odozva.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Musíte zvoliť Áno, aby ste mohli pokračovať.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Hodnota je nesprávna.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Hodnota obsahuje neznáme kľúče: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Požaduje sa odozva: zodpovedajte aspoň jednu otázku.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Požaduje sa odozva: zodpovedajte otázky vo všetkých riadkoch.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Každý riadok musí mať jedinečnú hodnotu.",
  // "The value should be numeric."
  numericError: "Hodnota má byť číselná.",
  // "The value should not be less than {0}"
  minError: "Hodnota nemá byť nižšia než {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Zadajte hodnotu, ktorá zodpovedá veľkosti kroku {0}.",
  // "The value should not be greater than {0}"
  maxError: "Hodnota nemá byť vyššia než {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Neplatný vstup",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Čísla nie sú povolené.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Prosím, vyplňte hodnotu tak, aby zodpovedala požadovanému formátu.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Zadajte aspoň {0} znak(-y/-ov).",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Nezadávajte viac než {0} znak(-y/-ov).",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Zadajte aspoň {0} a nie viac než {1} znaky(-ov).",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Vyplňte aspoň {0} riadok(-y/-ov).",
  // "Please select at least {0} option(s)."
  minSelectError: "Vyberte aspoň {0} variant(-y/-ov).",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Nevyberajte viac než {0} variant(-y/-ov).",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "„{0}“ má byť minimálne {1} a maximálne {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "„{0}“ má byť minimálne {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "„{0}“ má byť maximálne {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Zadajte platnú e-mailovú adresu.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Výraz: {0} má vrátiť hodnotu „true“.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Požiadavky vrátila hodnotu „{0}“. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Požiadavka vrátila prázdne údaje alebo je vlastnosť „cesta“ nesprávna",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Veľkosť súboru nemá prekročiť {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bajty, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maximálny počet súborov, ktoré môžete nahrať, je {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Súbory nie je možné nahrať. Pridajte obslužný program pre udalosť \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "Požaduje sa odozva: zadajte inú hodnotu.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Hodnota '{0}' nie je jednou z dostupných možností.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Súbor sa odovzdáva. Počkajte niekoľko sekúnd a skúste to znova.",
  // "Loading..."
  loadingFile: "Načítanie...",
  // "Choose file(s)..."
  chooseFile: "Vyberte súbor(-y)...",
  // "No file selected"
  noFileChosen: "Žiadny vybratý súbor",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Presuňte súbor sem alebo kliknite na nasledujúce tlačidlo a načítajte súbor.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Chcete záznam odstrániť?",
  // "This value should be unique."
  keyDuplicationError: "Táto hodnota má byť jedinečná.",
  // "Add Column"
  addColumn: "Pridať stĺpec",
  // "Add Row"
  addRow: "Pridať riadok",
  // "Remove"
  removeRow: "Odstrániť",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Presuňte rad {0}",
  // "There are no rows."
  noRowsText: "K dispozícii nie sú žiadne riadky.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Riadok {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Pridať nové",
  // "Remove"
  removePanel: "Odstrániť",
  // [Auto-translated] "Show Details"
  showDetails: "Zobraziť podrobnosti",
  // [Auto-translated] "Hide Details"
  hideDetails: "Skryť podrobnosti",
  // "item"
  choices_Item: "položka",
  // [Auto-translated] "Choice option"
  choices_Choice: "Možnosť výberu",
  // "Column"
  matrix_column: "Stĺpec",
  // "Row"
  matrix_row: "Riadok",
  // [Auto-translated] "text"
  multipletext_itemname: "Text",
  // "The results are being saved on the server..."
  savingData: "Výsledky sa ukladajú na server...",
  // "An error occurred and we could not save the results."
  savingDataError: "V dôsledku chyby sa nepodarilo výsledky uložiť.",
  // "The results were saved successfully!"
  savingDataSuccess: "Výsledky sa úspešne uložili.",
  // "Try again"
  saveAgainButton: "Skúste to znova",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "s",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Na tejto stránke ste strávili {0} a celkovo {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Na tejto stránke ste strávili {0}.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Celkovo ste strávili {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Na tejto stránke ste strávili {0} z {1} a celkovo {2} z {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Na tejto stránke ste strávili {0} z {1}.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Celkovo ste strávili {0} z {1}.",
  // "Clear"
  clearCaption: "Vymazať",
  // [Auto-translated] "Select"
  selectCaption: "Vybrať",
  // "Sign here"
  signaturePlaceHolder: "Podpísať tu",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Bez podpisu",
  // "Select File"
  chooseFileCaption: "Vybrať súbor",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Odfotiť",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kliknutím na tlačidlo nižšie nasnímate fotografiu pomocou fotoaparátu.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Presuňte myšou alebo vyberte súbor, ktorý chcete nahrať alebo nasnímať fotografiu pomocou fotoaparátu.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Nahradenie súboru",
  // "Remove this file"
  removeFileCaption: "Odstrániť tento súbor",
  // "Yes"
  booleanCheckedLabel: "Áno",
  // "No"
  booleanUncheckedLabel: "Nie",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Naozaj chcete odstrániť tento súbor: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Naozaj chcete odstrániť všetky súbory?",
  // "Question Title"
  questionTitlePatternText: "Titul otázky",
  // "Cancel"
  modalCancelButtonText: "Zrušiť",
  // "Apply"
  modalApplyButtonText: "Použiť",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Zavrieť",
  // "Type to search..."
  filterStringPlaceholder: "Vyhľadávanie písaním...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Žiadne údaje na zobrazenie",
  // [Auto-translated] "Loading..."
  loadingPage: "Nakladanie...",
  // [Auto-translated] "Loading..."
  loadingData: "Nakladanie...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "K dispozícii ešte nie sú žiadne zadania.\nKliknutím na nasledujúce tlačidlo pridajte nové zadanie.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Žiadne vstupy",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nový panel",
  // [Auto-translated] "More"
  more: "Viacej",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Všetky možnosti sú vybrané na poradie",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Presunutím možností sem ich zoradíte",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Hodnosť pre {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Zrušiť",
  // "Create \"{0}\" item..."
  createCustomItem: "Vytvoriť položku \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Obsah",
  // [Auto-translated] "Progress bar"
  progressbar: "Indikátor priebehu",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Strana {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Prázdne",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nie prázdne",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Rovná sa",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nerovná sa",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Obsahuje",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Neobsahuje",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Ktorýkoľvek z",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Žiadna z nich",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Všetko",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Väčšie ako",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Menej ako",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Väčšie alebo rovné",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Menšie alebo rovné",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Všetky filtre",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Všetky filtre: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtre",
  // [Auto-translated] "Search"
  filterSearchLabel: "Vyhľadávanie",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Vyhľadávanie podľa {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} alebo {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, alebo {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Zobraziť viac",
  // [Auto-translated] "Show Less"
  filterShowLess: "Zobraziť menej",
  // [Auto-translated] "Clear All"
  filterClearAll: "Vymazať všetko",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Čisté {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Prednastavenia filtra",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Uložiť ako...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Uložiť",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Pridajte \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Prednastavenia filtra",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Zobraziť {0} položky",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Zobraziť 1 položku",
  // [Auto-translated] "Show results"
  filterShowResults: "Zobraziť výsledky",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nové prednastavenie filtra",
  // [Auto-translated] "Preset name"
  filterPresetName: "Názov prednastavenia",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Polia na filtrovanie podľa",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Výraz filtra",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Zadajte názov prednastavenia.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Prednastavenie s týmto názvom už existuje.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Vyberte aspoň jedno pole na filtrovanie.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Vyberte aspoň jednu hodnotu pre každé vybrané pole.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Zadajte výraz.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Tento výraz nie je platný.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Použite výraz",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Vyberte polia",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Zadajte tu výraz...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Upraviť prednastavenie filtra",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Vymazať",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Pridať nové...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Upraviť vybrané...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Výraz",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Vyhľadávanie vo filtroch a prednastaveniach",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nič sa nenašlo, skúste rôzne kľúčové slová",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Vygenerujte filter pomocou AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Úprava prednastavenia pomocou AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Opíšte filter, ktorý chcete...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generovať filter",
  // [Auto-translated] "Edit"
  filterAiEdit: "Upraviť",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generovanie...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Úprava...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI nedokázala vytvoriť filter. Skúste to znova.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI nedokázala vytvoriť filter tohto popisu.",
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
  keyboardHintSelectText: "na výber",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "prepnúť",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Na navigáciu",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "pokračovanie",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "Na odoslanie",
  // [Auto-translated] "or"
  keyboardHintOrText: "alebo",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "pre novú trať",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Na ďalšiu možnosť",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "pohnúť sa",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "na otvorenie",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Na záver",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "pre tučné",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "pre kurzívu",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "pre podčiarknutie",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formátovanie",
  // [Auto-translated] "Bold"
  richTextBold: "Tučné",
  // [Auto-translated] "Italic"
  richTextItalic: "kurzíva",
  // [Auto-translated] "Underline"
  richTextUnderline: "Podčiarknuť",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Prečiarknuť",
  // [Auto-translated] "Link"
  richTextLink: "Odkaz",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Odrážkový zoznam",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Číslovaný zoznam",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Jasné formátovanie",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Názov odkazu",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Odstrániť odkaz",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopírovať odkaz",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Odkaz na úpravu",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// alebo mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Zadajte odkaz, ktorý začína na http://, https:// alebo mailto:"
};

setupLocale({ localeCode: "sk", strings: slovakSurveyStrings, nativeName: "Slovenčina", englishName: "Slovak" });