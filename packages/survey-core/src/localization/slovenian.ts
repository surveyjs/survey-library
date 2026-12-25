import { setupLocale } from "survey-core";

export var slovenianStrings = {
  // "Previous"
  pagePrevText: "Prejšnja",
  // "Next"
  pageNextText: "Naslednja",
  // [Auto-translated] "First"
  pageFirstText: "Prvi",
  // [Auto-translated] "Last"
  pageLastText: "Zadnji",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Izberi stran",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Razvrstite po {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Visoko - Nizko",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Nizko - Visoko",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Abeceda, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Abeceda, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Najnovejši prvi",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Najstarejši prvi",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Razvrščeno po {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, potem do {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Razvrsti po",
  // [Auto-translated] "Default"
  sortDefaultText: "Privzeto",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sort polje",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Vrstni red razporejanja",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Dodaj stopnjo sortiranja",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Odstranite stopnjo sortiranja {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Polje sortiranja {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Razvrstitev {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Pokaži vse stopnje sortiranja",
  // [Auto-translated] "Add New"
  sortAddNewText: "Dodaj novo",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Premik sort nivo {0}",
  // "Complete"
  completeText: "Zaključi",
  // "Preview"
  previewText: "Predogled",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Predogled",
  // "Edit"
  editText: "Uredi",
  // "Start"
  startSurveyText: "Začni",
  // [Auto-translated] "Please leave a comment"
  commentText: "Prosimo, pustite komentar",
  // "Other (describe)"
  otherItemText: "Drugo (opišite)",
  // "None"
  noneItemText: "Noben",
  // "Refuse to answer"
  refuseItemText: "Zavrni odgovor",
  // "Don't know"
  dontKnowItemText: "Ne vem",
  // "Select All"
  selectAllItemText: "Izberi vse",
  // "Deselect all"
  deselectAllItemText: "Odstrani izbiro",
  // "Page {0} of {1}"
  progressText: "Stran {0} od {1}",
  // "{0} of {1}"
  indexText: "{0} od {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} od {1}",
  // "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Plošča {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Odgovorjeno {0}/{1} vprašanj",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Vprašanje {0} od {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Anketa ne vsebuje vidnih elementov.",
  // "Thank you for completing the survey"
  completingSurvey: "Hvala, ker ste izpolnili anketo",
  // "You have already completed this survey."
  completingSurveyBefore: "To anketo ste že izpolnili.",
  // "Loading Survey..."
  loadingSurvey: "Nalaganje ankete...",
  // "Select..."
  placeholder: "Izberite...",
  // "Select..."
  ratingOptionsCaption: "Izberite...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Izbrati...",
  // "value"
  value: "vrednost",
  // "Response required."
  requiredError: "Odgovor je obvezen.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Za nadaljevanje morate izbrati Da.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Vrednost je napačna.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Vrednost vsebuje neznane ključe: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Obvezen odgovor: odgovorite na vsaj eno vprašanje.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Obvezen odgovor: odgovorite na vsa vprašanja v vrsticah.",
  // "Each row must have a unique value."
  eachRowUniqueError: "Vsaka vrstica mora imeti edinstveno vrednost.",
  // "The value should be numeric."
  numericError: "Vrednost mora biti številčna.",
  // "The value should not be less than {0}"
  minError: "Vrednost ne sme biti manjša od {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Vnesite vrednost, ki se ujema z velikostjo koraka {0}.",
  // "The value should not be greater than {0}"
  maxError: "Vrednost ne sme biti večja od {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Neveljaven vhod",
  // "Numbers are not allowed."
  textNoDigitsAllow: "Številke niso dovoljene.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Prosimo, izpolnite vrednost, da ustreza zahtevani obliki.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Vnesite vsaj {0} znakov.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Vnesite največ {0} znakov.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Vnesite vsaj {0} in največ {1} znakov.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Izpolnite vsaj {0} vrstic.",
  // "Please select at least {0} option(s)."
  minSelectError: "Izberite vsaj {0} možnosti.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Izberite največ {0} možnosti.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' mora biti vsaj {1} in največ {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' mora biti vsaj {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' mora biti največ {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Vnesite veljaven e-poštni naslov.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Izraz: {0} mora vrniti 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Zahteva je vrnila napako '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Zahteva je vrnila prazne podatke ali lastnost 'path' ni pravilna.",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Velikost datoteke ne sme presegati {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bajti, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Največje število datotek, ki jih lahko naložite, je {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Datotek ni mogoče naložiti. Dodajte obravnavo za dogodek 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Obvezen odgovor: vnesite drugo vrednost.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Vrednost '{0}' ni ena izmed razpoložljivih možnosti.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Vaša datoteka se nalaga. Počakajte nekaj sekund in poskusite znova.",
  // "Loading..."
  loadingFile: "Nalaganje...",
  // "Choose file(s)..."
  chooseFile: "Izberite datoteko...",
  // "No file selected"
  noFileChosen: "Ni izbrane datoteke",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Povlecite in spustite datoteko tukaj ali kliknite spodnji gumb za izbiro datoteke za nalaganje.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Ste prepričani, da želite izbrisati ta zapis?",
  // "This value should be unique."
  keyDuplicationError: "Ta vrednost mora biti edinstvena.",
  // "Add Column"
  addColumn: "Dodaj stolpec",
  // "Add Row"
  addRow: "Dodaj vrstico",
  // "Remove"
  removeRow: "Odstrani",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Premakni se {0}",
  // "There are no rows."
  noRowsText: "Ni vrstic.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Vrstica {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Dodaj novo",
  // "Remove"
  removePanel: "Odstrani",
  // "Show Details"
  showDetails: "Prikaži podrobnosti",
  // "Hide Details"
  hideDetails: "Skrij podrobnosti",
  // "item"
  choices_Item: "postavka",
  // "Choice option"
  choices_Choice: "Možnost izbire",
  // "Column"
  matrix_column: "Stolpec",
  // "Row"
  matrix_row: "Vrstica",
  // "text"
  multipletext_itemname: "besedilo",
  // "The results are being saved on the server..."
  savingData: "Rezultati se shranjujejo na strežnik...",
  // "An error occurred and we could not save the results."
  savingDataError: "Prišlo je do napake in rezultatov ni bilo mogoče shraniti.",
  // "The results were saved successfully!"
  savingDataSuccess: "Rezultati so bili uspešno shranjeni!",
  // "Try again"
  saveAgainButton: "Poskusite znova",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Na tej strani ste porabili {0}, skupno {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Na tej strani ste porabili {0}.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Skupaj ste porabili {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Na tej strani ste porabili {0} od {1} in skupno {2} od {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Na tej strani ste porabili {0} od {1}.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Skupaj ste porabili {0} od {1}.",
  // "Clear"
  clearCaption: "Počisti",
  // [Auto-translated] "Select"
  selectCaption: "Izbrati",
  // "Sign here"
  signaturePlaceHolder: "Podpišite se tukaj",
  // "No signature"
  signaturePlaceHolderReadOnly: "Ni podpisa",
  // "Select File"
  chooseFileCaption: "Izberi datoteko",
  // "Take Photo"
  takePhotoCaption: "Slikaj",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kliknite spodnji gumb, da posnamete fotografijo s kamero.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Povlecite in spustite datoteko za nalaganje ali posnemite fotografijo s kamero.",
  // "Replace file"
  replaceFileCaption: "Zamenjaj datoteko",
  // "Remove this file"
  removeFileCaption: "Odstrani to datoteko",
  // "Yes"
  booleanCheckedLabel: "Da",
  // "No"
  booleanUncheckedLabel: "Ne",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Ste prepričani, da želite odstraniti to datoteko: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Ste prepričani, da želite odstraniti vse datoteke?",
  // "Question Title"
  questionTitlePatternText: "Naslov vprašanja",
  // "Cancel"
  modalCancelButtonText: "Prekliči",
  // "Apply"
  modalApplyButtonText: "Uporabi",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Zapri",
  // "Type to search..."
  filterStringPlaceholder: "Vnesite za iskanje...",
  // "No data to display"
  emptyMessage: "Ni podatkov za prikaz",
  // [Auto-translated] "Loading..."
  loadingPage: "Nakladanje...",
  // [Auto-translated] "Loading..."
  loadingData: "Nakladanje...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Ni še vnosov.\nKliknite spodnji gumb za dodajanje novega vnosa.",
  // "No entries"
  noEntriesReadonlyText: "Ni vnosov",
  // "New Panel"
  tabTitlePlaceholder: "Nova plošča",
  // "More"
  more: "Več",
  // "OK"
  tagboxDoneButtonCaption: "V redu",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Vse možnosti so izbrane za razvrščanje",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Povlecite izbire sem, da jih razvrstite",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang za {0}",
  // "OK"
  ok: "V redu",
  // "Cancel"
  cancel: "Prekliči",
  // "Create \"{0}\" item..."
  createCustomItem: "Ustvari element »{0}« ...",
  // [Auto-translated] "Table of contents"
  toc: "Kazalo vsebine",
  // [Auto-translated] "Progress bar"
  progressbar: "Vrstica napredovanja",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Stran {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Prazno",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ni prazno",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Enako",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Ni enako",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Vsebuje",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Ne vsebuje",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Katerikoli od",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Nič od",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Vse",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Večje od",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Manj kot",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Večje ali enako",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Manjše ali enako",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Vsi filtri",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Vsi filtri: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtri",
  // [Auto-translated] "Search"
  filterSearchLabel: "Iskanje",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Iskanje po {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} ali {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} ali {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Prikaži več",
  // [Auto-translated] "Show Less"
  filterShowLess: "Prikaži manj",
  // [Auto-translated] "Clear All"
  filterClearAll: "Počisti vse",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Počisti {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Prednastavitve filtrov",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Shrani kot...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Shrani",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Dodaj \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Prednastavitve filtrov",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Prikaži {0} elemente",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Prikaži 1 izdelek",
  // [Auto-translated] "Show results"
  filterShowResults: "Prikaži rezultate",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nova prednastavitev filtra",
  // [Auto-translated] "Preset name"
  filterPresetName: "Ime prednastavitve",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Polja za filtriranje",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Izraz filtra",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Vnesite ime prednastavitve.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Prednastavitev s tem imenom že obstaja.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Izberite vsaj eno polje za filtriranje.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Izberite vsaj eno vrednost za vsako izbrano polje.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Vnesite izraz.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Izraz ni veljaven.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Uporabite izraz",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Izberite polja",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Tukaj vnesite izraz...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Uredi prednastavitev filtra",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Izbriši",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Dodaj novo...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Uredi izbrano...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Izraz",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Uredi...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Iskanje v filtrih in prednastavitvah",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nič najdenega, poskusite z različnimi ključnimi besedami",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Ustvarite filter z umetno inteligenco",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Urejanje prednastavitve z umetno inteligenco",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Opišite filter, ki ga želite...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generiraj filter",
  // [Auto-translated] "Edit"
  filterAiEdit: "Uredi",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Ustvarjanje...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Urejanje...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI ni mogel ustvariti filtra. Poskusi znova.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "UI ni mogla ustvariti filtra takšnega opisa.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "za izbiro",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "za preklop",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "za navigacijo",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "nadaljevanje",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "za oddajo",
  // [Auto-translated] "or"
  keyboardHintOrText: "ali",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "za novo linijo",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Na naslednjo možnost",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "da se premaknemo",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "Za odpiranje",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "za zaprtje",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "za krepko",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "za ležečo pisavo",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "za podčrtanje",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Oblikovanje",
  // [Auto-translated] "Bold"
  richTextBold: "Krepko",
  // [Auto-translated] "Italic"
  richTextItalic: "Poševno",
  // [Auto-translated] "Underline"
  richTextUnderline: "Podčrtaj",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Prečrtaj",
  // [Auto-translated] "Link"
  richTextLink: "Povezava",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Seznam z oznakami",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Oštevilčen seznam",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Jasno oblikovanje",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Naslov povezave",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Odstrani povezavo",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopiraj povezavo",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Povezava za urejanje",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// ali mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Vnesite povezavo, ki se začne z http://, https:// ali mailto:"
};
setupLocale({ localeCode: "sl", strings: slovenianStrings, nativeName: "slovenščina", englishName: "Slovenian" });