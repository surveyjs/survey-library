import { setupLocale } from "survey-core";

export var lithuaniaSurveyStrings = {
  // "Previous"
  pagePrevText: "Atgal",
  // "Next"
  pageNextText: "Toliau",
  // [Auto-translated] "First"
  pageFirstText: "Pirmiausia",
  // [Auto-translated] "Last"
  pageLastText: "Paskutinis",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Pasirinkti puslapį",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Rūšiuokite pagal {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Aukšta - Žema",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Žemas – aukštas",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Abėcėlė, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Abėcėlė, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Naujausias pirmas kartas",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Vyriausiasis pirmas",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Rūšiuota pagal {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, tada iki {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Rūšiuoti pagal",
  // [Auto-translated] "Default"
  sortDefaultText: "Numatytasis",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Rūšiavimo laukas",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Rūšiavimo tvarka",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Pridėti rūšiavimo lygį",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Pašalinkite sort level {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Rūšiuoti lauką {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Rūšiuokite {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Rodyti įvairius lygius",
  // [Auto-translated] "Add New"
  sortAddNewText: "Pridėti naują",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Move sort level {0}",
  // "Complete"
  completeText: "Baigti",
  // "Preview"
  previewText: "Peržiūra",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Peržiūra",
  // "Edit"
  editText: "Redaguoti",
  // "Start"
  startSurveyText: "Pradėti",
  // [Auto-translated] "Please leave a comment"
  commentText: "Prašome palikti komentarą",
  // "Other (describe)"
  otherItemText: "Kita (įvesti)",
  // "None"
  noneItemText: "Nėra",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Atsisakyti atsakyti",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Nežinau",
  // "Select All"
  selectAllItemText: "Pasirinkti visus",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Panaikinkite visų žymėjimą",
  // "Page {0} of {1}"
  progressText: "Puslapis {0} iš {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1} {0}",
  // "{0} of {1}"
  panelDynamicProgressText: "Įrašyti {0} iš {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Skydelis {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Atsakė į {0} / {1} klausimus",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Klausimas {0} iš {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Apklausoje nėra matomo puslapio ar klausimo.",
  // "Thank you for completing the survey"
  completingSurvey: "Dėkojame už dalyvavimą apklausoje!",
  // "You have already completed this survey."
  completingSurveyBefore: "Mūsų įrašai rodo, kad jau atlikote šią apklausą.",
  // "Loading Survey..."
  loadingSurvey: "Prašome palaukti...",
  // "Select..."
  placeholder: "Pasirinkti...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Žymėti...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Žymėti...",
  // "value"
  value: "reikšmė",
  // "Response required."
  requiredError: "Būtina atsakyti į šį klausimą.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Norėdami tęsti, turite pasirinkti \"Taip\".",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Reikšmė neteisinga.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Reikšmė turi nežinomus raktus: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Būtina atsakyti bent į vieną klausimą.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Prašome atsakyti į klausimus visose eilutėse.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Kiekviena eilutė turi turėti unikalią reikšmę.",
  // "The value should be numeric."
  numericError: "Turi būti skaičiai.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Vertė neturėtų būti mažesnė nei {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Įveskite reikšmę, atitinkančią {0} žingsnio dydį.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Vertė neturėtų būti didesnė nei {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Neleistina įvestis",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Numeriai neleidžiami.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Užpildykite reikšmę, kad ji atitiktų reikiamą formatą.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Prašome suvesti bent {0} simbolius.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Prašome suvesti mažiau nei {0} simbolių.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Prašome suvesti daugiau nei {0} ir mažiau nei {1} simbolių.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Prašome suvesti ne mažiau nei {0} eilučių.",
  // "Please select at least {0} option(s)."
  minSelectError: "Prašome pasirinkti bent {0} variantų.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Pasirinkite ne daugiau kaip {0} variantus.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' turi būti lygus arba didesnis nei {1} ir lygus arba mažesnis nei {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' turėtų būti lygus arba didesnis nei {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' turėtų būti lygus ar mažesnis už {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Prašome įvesti galiojantį elektroninio pašto adresą.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Reikšmė: {0} turi grąžinti 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Užklausa grąžino klaidą'{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Užklausa grąžino tuščius duomenis arba 'path' savybė yra neteisinga",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Failo dydis neturi viršyti {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Baitai, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maksimalus failų, kuriuos galite įkelti, skaičius yra {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Failų įkelti negalima. Pridėkite įvykio \"onUploadFiles\" tvarkytoją.",
  // "Response required: enter another value."
  otherRequiredError: "Įveskite kitą reikšmę.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Vertė \"{0}\" nėra viena iš galimų pasirinkimų.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Jūsų failas yra keliamas. Palaukite keletą sekundžių ir bandykite dar kartą.",
  // "Loading..."
  loadingFile: "Prašome palaukti...",
  // "Choose file(s)..."
  chooseFile: "Pasirinkti failą(us)...",
  // "No file selected"
  noFileChosen: "Nepasirinktas joks failas",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Nuvilkite failą čia arba spustelėkite žemiau esantį mygtuką, kad pasirinktumėte failą, kurį norite įkelti.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Ar norite ištrinti įrašą?",
  // "This value should be unique."
  keyDuplicationError: "Ši reikšmė turėtų būti unikali.",
  // "Add Column"
  addColumn: "Pridėti stulpelį",
  // "Add Row"
  addRow: "Pridėti eilutę",
  // "Remove"
  removeRow: "Ištrinti",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Perkelkite eilę {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Eilių nėra.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Eilutė {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Pridėti naują",
  // "Remove"
  removePanel: "Ištrinti",
  // [Auto-translated] "Show Details"
  showDetails: "Rodyti išsamią informaciją",
  // [Auto-translated] "Hide Details"
  hideDetails: "Slėpti išsamią informaciją",
  // "item"
  choices_Item: "elementas",
  // [Auto-translated] "Choice option"
  choices_Choice: "Pasirinkimo galimybė",
  // "Column"
  matrix_column: "Stulpelis",
  // "Row"
  matrix_row: "Eilutė",
  // [Auto-translated] "text"
  multipletext_itemname: "SMS žinutė",
  // "The results are being saved on the server..."
  savingData: "Rezultatai saugomi serveryje...",
  // "An error occurred and we could not save the results."
  savingDataError: "Įvyko klaida ir mes negalėjome išsaugoti rezultatų.",
  // "The results were saved successfully!"
  savingDataSuccess: "Rezultatai buvo išsaugoti sėkmingai!",
  // "Try again"
  saveAgainButton: "Bandyti dar kartą",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Praleidote {0} šiame puslapyje ir {1} iš viso.",
  // "You have spent {0} on this page."
  timerSpentPage: "Praleidote {0} šiame puslapyje.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Praleidote {0} iš viso.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Praleidote {0} iš {1} šiame puslapyje ir {2} iš {3} iš viso.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Praleidote {0} iš {1} šiame puslapyje.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Praleidote {0} iš {1} iš viso.",
  // "Clear"
  clearCaption: "Valyti",
  // [Auto-translated] "Select"
  selectCaption: "Žymėti",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Pasirašykite čia",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Nėra parašo",
  // "Select File"
  chooseFileCaption: "Pasirinkti failą",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Fotografuoti",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Spustelėkite žemiau esantį mygtuką, kad nufotografuotumėte fotoaparatu.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Nuvilkite arba pasirinkite failą, kurį norite įkelti arba nufotografuoti naudodami fotoaparatą.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Pakeiskite failą",
  // "Remove this file"
  removeFileCaption: "Ištrinti šį failą",
  // "Yes"
  booleanCheckedLabel: "Taip",
  // "No"
  booleanUncheckedLabel: "Ne",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Ar tikrai norite pašalinti šį failą: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Ar tikrai norite pašalinti visus failus?",
  // "Question Title"
  questionTitlePatternText: "Klausimo pavadinimas",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Atšaukti",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Vartoti",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Uždaryti",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Įveskite, kad ieškotumėte...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nėra rodomų duomenų",
  // [Auto-translated] "Loading..."
  loadingPage: "Pakrovimo...",
  // [Auto-translated] "Loading..."
  loadingData: "Pakrovimo...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Įrašų dar nėra.\nSpustelėkite žemiau esantį mygtuką, kad pridėtumėte naują įrašą.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Įrašų nėra",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Naujas skydelis",
  // [Auto-translated] "More"
  more: "Daugiau",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "GERAI",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Visi pasirinkimai atrenkami reitingui",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Vilkite pasirinkimus čia, kad juos reitinguotumėte",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rangas {0}",
  // [Auto-translated] "OK"
  ok: "GERAI",
  // [Auto-translated] "Cancel"
  cancel: "Atšaukti",
  // "Create \"{0}\" item..."
  createCustomItem: "Sukurkite elementą \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Turinys",
  // [Auto-translated] "Progress bar"
  progressbar: "Eigos juosta",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Puslapio {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tuščia",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ne tuščia",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Lygūs",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nelygu",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Yra",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Neturi",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Bet kuris iš",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Nė vienas iš",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Visi",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Didesnis už",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mažiau nei",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Didesnis arba lygus",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mažiau arba lygu",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Visi filtrai",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Visi filtrai: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtrai",
  // [Auto-translated] "Search"
  filterSearchLabel: "Paieška",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Paieška pagal {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} ar {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, arba {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Rodyti daugiau",
  // [Auto-translated] "Show Less"
  filterShowLess: "Rodyti mažiau",
  // [Auto-translated] "Clear All"
  filterClearAll: "Išvalyti viską",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Aiškus {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filtrų išankstiniai nustatymai",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Išskyrus kaip...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Išsaugoti",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Pridėk \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filtrų išankstiniai nustatymai",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Rodyti {0} daiktus",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Rodyti 1 elementą",
  // [Auto-translated] "Show results"
  filterShowResults: "Parodos rezultatai",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Naujas filtro nustatymas",
  // [Auto-translated] "Preset name"
  filterPresetName: "Iš anksto nustatytas pavadinimas",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Laukai, kuriais galima filtruoti",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filtro išraiška",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Įveskite iš anksto nustatytą pavadinimą.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Jau egzistuoja išankstinis nustatymas su šiuo pavadinimu.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Pasirinkite bent vieną lauką filtravimui.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Pasirinkite bent vieną reikšmę kiekvienam pasirinktam laukui.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Įeina išraiška.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Šis išsireiškimas nėra galiojantis.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Naudokite išraišką",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Pasirinkti laukai",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Įrašykite išraišką čia...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Redagavimo filtro išankstinis nustatymas",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Ištrinti",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Pridėti naują...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Redaguota: Pasirinkta...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Išraiška",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Redagavimas...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Paieška filtruose ir išankstiniuose nustatymuose",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nieko nerasta, išbandykite kitus raktažodžius",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Sukurkite filtrą su DI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Redaguoti išankstinį nustatymą su dirbtiniu intelektu",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Apibūdinkite norimą filtrą...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generuoti filtrą",
  // [Auto-translated] "Edit"
  filterAiEdit: "Redagavimas",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generuoja...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Redagavimas...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "DI negalėjo sukurti filtro. Pabandyk dar kartą.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Dirbtinis intelektas negalėjo sukurti filtro pagal šį aprašymą.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "Pasirinkti",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "perjungti",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "orientuotis",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "tęsti",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "pateikti",
  // [Auto-translated] "or"
  keyboardHintOrText: "arba",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "naujai linijai",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Prie kito varianto",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "kad persikeltų",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "atidaryti",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "uždaryti",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "paryškintam",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "kursyvui",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "pabraukimui",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatavimas",
  // [Auto-translated] "Bold"
  richTextBold: "Paryškinti",
  // [Auto-translated] "Italic"
  richTextItalic: "Kursyvu",
  // [Auto-translated] "Underline"
  richTextUnderline: "Pabraukimas",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Nuoroda",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Punktų sąrašas",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Numeruotas sąrašas",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Aiškus formatavimas",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Nuorodos pavadinimas",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Pašalinti nuorodą",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopijuoti nuorodą",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Redagavimo nuoroda",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// arba mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Įveskite nuorodą, prasidedančią http://, https:// arba mailto:"
};

setupLocale({ localeCode: "lt", strings: lithuaniaSurveyStrings, nativeName: "lietuvių", englishName: "Lithuanian" });