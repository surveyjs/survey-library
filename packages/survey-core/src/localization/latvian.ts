import { setupLocale } from "survey-core";

export var latvianSurveyStrings = {
  // "Previous"
  pagePrevText: "Iepriekšēja lapa",
  // "Next"
  pageNextText: "Nākamā lapa",
  // [Auto-translated] "First"
  pageFirstText: "Pirmkārt",
  // [Auto-translated] "Last"
  pageLastText: "Last",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Izvēlēties lapu",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Kārtot pēc {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Augsts - Zems",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Zems - Augsts",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabēts, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabēts, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Jaunākais pirmais",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Vecākais pirmais",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sakārtots pēc {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, tad līdz {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Kārtot pēc",
  // [Auto-translated] "Default"
  sortDefaultText: "Noklusējums",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Kārtošanas lauks",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Kārtošanas secība",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Pievienot kārtošanas līmeni",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Noņemt sort level {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Kārtošanas lauka {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Kārtot {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Rādīt visdažādākos līmeņus",
  // [Auto-translated] "Add New"
  sortAddNewText: "Pievienot jaunu",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Move sort level {0}",
  // "Complete"
  completeText: "Iesniegt",
  // "Preview"
  previewText: "Priekšskatījums",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Priekšskatījums",
  // "Edit"
  editText: "Rediģēt",
  // "Start"
  startSurveyText: "Sākt",
  // [Auto-translated] "Please leave a comment"
  commentText: "Lūdzu, atstājiet komentāru",
  // "Other (describe)"
  otherItemText: "Cits (lūdzu, aprakstiet!)",
  // "None"
  noneItemText: "Nav",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Atteikties atbildēt",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Es nezinu",
  // "Select All"
  selectAllItemText: "Izvēlēties visus",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Noņemt atlasi visiem",
  // "Page {0} of {1}"
  progressText: "{0}. lapa no {1}",
  // "{0} of {1}"
  indexText: "{0} no {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Ierakstīt {0} no {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panelis {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Atbildēts uz {0} / {1} jautājumiem",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Jautājums {0} no {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Nav neviena jautājuma.",
  // "Thank you for completing the survey"
  completingSurvey: "Pateicamies Jums par anketas aizpildīšanu!",
  // "You have already completed this survey."
  completingSurveyBefore: "Mūsu ieraksti liecina, ka Jūs jau esat aizpildījis šo aptauju.",
  // "Loading Survey..."
  loadingSurvey: "Ielāde no servera...",
  // "Select..."
  placeholder: "Izvēlēties...",
  // "Select..."
  ratingOptionsCaption: "Nospiediet šeit, lai novērtētu...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Atlasiet...",
  // [Auto-translated] "value"
  value: "Vērtība",
  // "Response required."
  requiredError: "Lūdzu, atbildiet uz jautājumu!",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Jums jāizvēlas Jā, lai turpinātu.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Vērtība ir nepareiza.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Vērtība satur nezināmas atslēgas: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Lūdzu, atbildiet uz vismaz vienu jautājumu.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Lūdzu, atbildiet uz jautājumiem visās rindās.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Katrai rindai jābūt unikālai vērtībai.",
  // "The value should be numeric."
  numericError: "Atbildei ir jābūt skaitlim.",
  // "The value should not be less than {0}"
  minError: "Vērtība nedrīkst būt mazāka par {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Lūdzu, ievadiet vērtību, kas atbilst {0} soļa lielumam.",
  // "The value should not be greater than {0}"
  maxError: "Vērtība nedrīkst būt lielāka par {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Nederīga ievade",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Numuri nav atļauti.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Lūdzu, aizpildiet vērtību, lai tā atbilstu vajadzīgajam formātam.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Lūdzu, ievadiet vismaz {0} simbolus.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Lūdzu, ievadiet mazāk nekā {0} rakstzīmes.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Lūdzu, ievadiet vairāk nekā {0} rakstzīmes un mazāk nekā {1} rakstzīmes.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Lūdzu, aizpildiet vismaz {0} rindas.",
  // "Please select at least {0} option(s)."
  minSelectError: "Lūdzu, izvēlieties vismaz {0} variantu.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Lūdzu, izvēlieties ne vairak par {0} variantiem.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' jābūt vienādam vai lielākam nekā {1}, un vienādam vai mazākam, nekā {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' jābūt vienādam vai lielākam {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' jābūt vienādam vai lielākam {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Lūdzu, ievadiet pareizu e-pasta adresi!",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Izteicienam: {0} jāatgriež “true”.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Pieprasījumā tika atgriezta kļūda “{0}”. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Pieprasījums atgrieza tukšus datus vai rekvizīts “path” ir nepareizs",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Faila lielums nedrīkst pārsniegt {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Baiti, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maksimālais augšupielādējamo failu skaits ir {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Failus nevar augšupielādēt. Lūdzu, pievienojiet apdarinātāju notikumam \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "Lūdzu, ievadiet datus laukā 'Cits'",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Vērtība '{0}' nav viena no pieejamajām izvēlēm.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Jūsu fails tiek augšupielādēts. Lūdzu, uzgaidiet dažas sekundes un mēģiniet vēlreiz.",
  // "Loading..."
  loadingFile: "Notiek ielāde ...",
  // "Choose file(s)..."
  chooseFile: "Izvēlieties failus ...",
  // "No file selected"
  noFileChosen: "Nav izvēlēts neviens fails",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Lai pievienotu, ievelciet failu šeit vai arī klikšķiniet uz zemāk redzamās pogas",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Vai vēlaties izdzēst ierakstu?",
  // "This value should be unique."
  keyDuplicationError: "Šai vērtībai jābūt unikālai.",
  // "Add Column"
  addColumn: "Pievienot kolonnu",
  // "Add Row"
  addRow: "Pievienot rindu",
  // "Remove"
  removeRow: "Noņemt",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Pārvietojiet rindu {0}",
  // "There are no rows."
  noRowsText: "Nav rindu.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Rinda {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Pievieno jaunu",
  // "Remove"
  removePanel: "Noņemt",
  // [Auto-translated] "Show Details"
  showDetails: "Rādīt detalizētu informāciju",
  // [Auto-translated] "Hide Details"
  hideDetails: "Slēpt detaļas",
  // "item"
  choices_Item: "vienums",
  // [Auto-translated] "Choice option"
  choices_Choice: "Izvēles iespēja",
  // "Column"
  matrix_column: "Sleja",
  // "Row"
  matrix_row: "Rinda",
  // "text"
  multipletext_itemname: "teksts",
  // "The results are being saved on the server..."
  savingData: "Rezultāti tiek saglabāti serverī ...",
  // "An error occurred and we could not save the results."
  savingDataError: "Radās kļūda, un mēs nevarējām saglabāt rezultātus.",
  // "The results were saved successfully!"
  savingDataSuccess: "Rezultāti tika veiksmīgi saglabāti!",
  // "Try again"
  saveAgainButton: "Mēģiniet vēlreiz",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Šajā lapā esat iztērējis {0} un kopā {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Šajā lapā esat iztērējis {0}.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Kopā esat iztērējis {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Šajā lapā esat iztērējis {0} no {1} un kopā {2} no {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Šajā lapā esat iztērējis {0} no {1}.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Kopā esat iztērējis {0} no {1}.",
  // "Clear"
  clearCaption: "Iztīrīt",
  // [Auto-translated] "Select"
  selectCaption: "Atlasiet",
  // "Sign here"
  signaturePlaceHolder: "Parakstieties šeit",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Nav paraksta",
  // "Select File"
  chooseFileCaption: "Izvēlēties failu",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Uzņemt fotoattēlu",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Noklikšķiniet uz pogas zemāk, lai uzņemtu fotoattēlu, izmantojot kameru.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Velciet un nometiet vai atlasiet failu, ko augšupielādēt vai uzņemt fotoattēlu, izmantojot kameru.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Aizstāt failu",
  // "Remove this file"
  removeFileCaption: "Noņemiet šo failu",
  // "Yes"
  booleanCheckedLabel: "Jā",
  // "No"
  booleanUncheckedLabel: "Nē",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Vai tiešām vēlaties noņemt šo failu: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Vai tiešām vēlaties noņemt visus failus?",
  // "Question Title"
  questionTitlePatternText: "Jautājuma nosaukums",
  // "Cancel"
  modalCancelButtonText: "Atcelt",
  // "Apply"
  modalApplyButtonText: "Pielietot",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Aizvērt",
  // "Type to search..."
  filterStringPlaceholder: "Ierakstiet, lai meklētu...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nav datu, ko rādīt",
  // [Auto-translated] "Loading..."
  loadingPage: "Iekraušanas...",
  // [Auto-translated] "Loading..."
  loadingData: "Iekraušanas...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Vēl nav neviena ieraksta.\nNoklikšķiniet uz zemāk esošās pogas, lai pievienotu jaunu ierakstu.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Nav ierakstu",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Jauns panelis",
  // [Auto-translated] "More"
  more: "Vairāk",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "LABI",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Visas izvēles tiek atlasītas ranžēšanai",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Velciet izvēles šeit, lai tās sakārtotu",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rangs {0}",
  // [Auto-translated] "OK"
  ok: "LABI",
  // [Auto-translated] "Cancel"
  cancel: "Atcelt",
  // "Create \"{0}\" item..."
  createCustomItem: "Izveidot vienumu \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Satura rādītājs",
  // [Auto-translated] "Progress bar"
  progressbar: "Progresa josla",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Lapa {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tukšs",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nav tukšs",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Vienlīdzīgie",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nav vienāds",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Satur",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Nesatur",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Jebkurš no",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Neviens no",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Viss",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Lielāks par",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mazāk nekā",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Lielāks vai vienāds ar",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mazāk vai vienāds ar",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Visi filtri",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Visi filtri: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtri",
  // [Auto-translated] "Search"
  filterSearchLabel: "Meklēšana",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Meklēšana pēc {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} vai {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} vai {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Rādīt vairāk",
  // [Auto-translated] "Show Less"
  filterShowLess: "Rādīt mazāk",
  // [Auto-translated] "Clear All"
  filterClearAll: "Notīrīt visus",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Skaidrs {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filtru priekšiestatījumi",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Izņemot kā...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Saglabāt",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Pievieno \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filtru priekšiestatījumi",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Rādīt {0} priekšmetus",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Rādīt 1 vienību",
  // [Auto-translated] "Show results"
  filterShowResults: "Izstādes rezultāti",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Jauns filtra priekšiestatījums",
  // [Auto-translated] "Preset name"
  filterPresetName: "Iepriekš iestatīts nosaukums",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Lauki, pēc kuriem filtrēt",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filtra izteiksme",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Ievadiet iepriekš iestatītu nosaukumu.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Jau pastāv presets ar šo nosaukumu.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Izvēlieties vismaz vienu lauku, pēc kura filtrēt.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Izvēlieties vismaz vienu vērtību katram izvēlētajam laukam.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Ienāk izteiciens.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Šis izteiciens nav derīgs.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Izmantojiet izteiksmi",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Izvēlētie lauki",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Uzraksti izteiksmi šeit...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Rediģēšanas filtra priekšiestatījums",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Dzēst",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Pievienot jaunu...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Rediģēt izvēlēts...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Izteiksme",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Rediģēt...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Meklēšana filtros un presetos",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nekas nav atrasts, izmēģini dažādus atslēgvārdus",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Ģenerējiet filtru ar mākslīgo intelektu",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Rediģēt iepriekš iestatītu ar AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Aprakstiet filtru, kuru vēlaties...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Ģenerēt filtru",
  // [Auto-translated] "Edit"
  filterAiEdit: "Rediģēt",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Ģenerē...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Montāža...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Mākslīgais intelekts nespēja izveidot filtru. Mēģini vēlreiz.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Mākslīgais intelekts nespēja izveidot filtru šādam aprakstam.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "lai izvēlētos",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "pārslēgt",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "lai orientētos",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Turpināt",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "iesniegt",
  // [Auto-translated] "or"
  keyboardHintOrText: "vai",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "Jaunai līnijai",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Uz nākamo variantu",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "pārvietoties",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "atvērt",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "lai aizvērtu",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "Treknrakstam",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "kursīvs",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "pasvītrošanai",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatējums",
  // [Auto-translated] "Bold"
  richTextBold: "Treknrakstā",
  // [Auto-translated] "Italic"
  richTextItalic: "Slīpraksts",
  // [Auto-translated] "Underline"
  richTextUnderline: "Pasvītrojums",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Saite",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Punktu saraksts",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Numurētais saraksts",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Skaidrs formatējums",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Saites nosaukums",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Noņemt saiti",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopēt saiti",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Rediģēt saiti",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// vai mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Ievadiet saiti, kas sākas ar http://, https:// vai mailto:"
};

setupLocale({ localeCode: "lv", strings: latvianSurveyStrings, nativeName: "latviešu", englishName: "Latvian" });