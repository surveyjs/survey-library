import { setupLocale } from "survey-core";

export var kazakhStrings = {
  // "Previous"
  pagePrevText: "Артқа",
  // "Next"
  pageNextText: "Келесі",
  // [Auto-translated] "First"
  pageFirstText: "Бірінші",
  // [Auto-translated] "Last"
  pageLastText: "Соңғысы",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Таңдау беті",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Сұрыптау {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Жоғары - Төмен",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Төмен - Жоғары",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Алфавит, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Алфавит, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Ең жаңа бірінші",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Ең көне бірінші",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Сұрыпталған {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, сосын {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Сұрыптау",
  // [Auto-translated] "Default"
  sortDefaultText: "Әдепкі",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Сұрыптау өрісі",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Сұрыптау тәртібі",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Сұрыптау деңгейін қосу",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Сұрыптау деңгейін алып тастау {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Сұрыптау өрісі {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Сұрыптау тәртібі {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Барлық сұрыптау деңгейлерін көрсету",
  // [Auto-translated] "Add New"
  sortAddNewText: "Жаңа қосу",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Сұрыптау деңгейіне жылжытыңыз {0}",
  // "Complete"
  completeText: "Дайын",
  // "Preview"
  previewText: "Алдын ала қарау",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Алдын ала қарау",
  // "Edit"
  editText: "Редакциялау",
  // "Start"
  startSurveyText: "Бастау",
  // [Auto-translated] "Please leave a comment"
  commentText: "Түсініктемені қалдыруыңызды сұраймын",
  // "Other (describe)"
  otherItemText: "Басқа (өтінеміз, жазыңыз)",
  // "None"
  noneItemText: "Жоқ",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Жауап беруден бас тарту",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Білмеймін",
  // "Select All"
  selectAllItemText: "Барлығын таңдау",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Барлығын жоққа шығару",
  // "Page {0} of {1}"
  progressText: "{0} ден {1} бет ",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1} {0}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} ден {1} жазба",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Панель {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1} сұрақтарға жауап",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Сұрақ {0} / {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Бір де бір сұрақ жоқ.",
  // "Thank you for completing the survey"
  completingSurvey: "Сауалнаманы толтырғаныңыз үшін рахмет!",
  // "You have already completed this survey."
  completingSurveyBefore: "Сіз бұл сауалнаманы өтіп қойдыңыз.",
  // "Loading Survey..."
  loadingSurvey: "Серверден жүктеу...",
  // "Select..."
  placeholder: "Таңдау...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Таңдау...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Таңдау...",
  // "value"
  value: "мәні",
  // "Response required."
  requiredError: "Өтінеміз, сұраққа жауап беріңіз.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Жалғастыру үшін Иә таңдауыңыз керек.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Мәні дұрыс емес.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Мәнде белгісіз кілттер бар: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Өтінеміз, кем дегенде бір сұраққа жауап беріңіз.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Өтінеміз, әрбір жолдың сұрағаны жауап беріңіз.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Әр жолдың бірегей мәні болуы тиіс.",
  // "The value should be numeric."
  numericError: "Жауап сан түрінде болуы керек.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Мәні {0} кем болмауы тиіс",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Қадам өлшеміне сәйкес келетін мәнді {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Мән {0} артық болмауы тиіс",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Жарамсыз енгізу",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Нөмірлерді беруге жол берілмейді.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Қажетті форматқа сәйкес мәнді толтырыңыз.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Өтінеміз, {0} ден көп таңба енгізіңіз.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Өтінеміз, {0} ден аз таңба енгізіңіз.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Өтінеміз, {0} аз және {1} көп таңба енгізіңіз.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Өтінеміз, {0} ден кем емес жол толтырыңыз.",
  // "Please select at least {0} option(s)."
  minSelectError: "Өтінеміз, тым болмаса {0} нұсқа таңдаңыз.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Өтінеміз, {0} нұсқадан көп таңдамаңыз.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' {1} ден кем емес және {2} ден көп емес болу керек",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' {1} ден кем емес болу керек",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' {1} ден көп емес болу керек",
  // "Please enter a valid e-mail address."
  invalidEmail: "Өтінеміз, жарамды электрондық поштаңызды енгізіңіз.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "{0} өрнегі  'true' қайтару керек.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Сұратым қателікті қайтарды'{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Сұратымға жауап бос келді немесе 'path' қасиеті қате көрсетілген ",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Файлдың мөлшері {0} аспау керек.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Байттар, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Жүктей алатын файлдардың ең көп саны {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Файлдарды кері жүктеу мүмкін емес. 'OnUploadFiles' оқиғасына өңдеушіні қосуыңызды сұраймыз.",
  // "Response required: enter another value."
  otherRequiredError: "Өтінеміз, “Басқа” жолына деректі енгізіңіз",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "'{0}' мәні қолжетімді таңдаулардың бірі емес.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Сіздің файлыңыз жүктеліп жатыр. Бірнеше секунд тосып, қайтадан байқап көріңіз.",
  // "Loading..."
  loadingFile: "Жүктеу...",
  // "Choose file(s)..."
  chooseFile: "Файлдарды таңдаңыз...",
  // "No file selected"
  noFileChosen: "Файл таңдалынбады",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Файлды осы жерге апарып тастаңыз немесе кері жүктеу үшін файлды таңдау үшін төмендегі батырманың астын басыңыз.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Сіз жазбаны жоятыныңызға сенімдісіз бе?",
  // "This value should be unique."
  keyDuplicationError: "Бұл мән бірегей болу керек.",
  // "Add Column"
  addColumn: "Бағана қосу",
  // "Add Row"
  addRow: "Жолды қосу",
  // "Remove"
  removeRow: "Өшіру",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Қатарға жылжы {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Қатарлар жоқ.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Жол {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Жаңа қосу",
  // "Remove"
  removePanel: "Өшіру",
  // [Auto-translated] "Show Details"
  showDetails: "Егжей-тегжейін көрсету",
  // [Auto-translated] "Hide Details"
  hideDetails: "Егжей- тегжейін жасы",
  // "item"
  choices_Item: "Нұсқа",
  // [Auto-translated] "Choice option"
  choices_Choice: "Таңдау параметрі",
  // "Column"
  matrix_column: "Бағана",
  // "Row"
  matrix_row: "Жол",
  // [Auto-translated] "text"
  multipletext_itemname: "мәтін",
  // "The results are being saved on the server..."
  savingData: "Нәтижелер серверде сақталады...",
  // "An error occurred and we could not save the results."
  savingDataError: "Қателік туындады, нәтиже сақталынбады.",
  // "The results were saved successfully!"
  savingDataSuccess: "Нәтиже ойдағыдай сақталды!",
  // "Try again"
  saveAgainButton: "Қайтадан байқап көру",
  // "min"
  timerMin: "мин",
  // "sec"
  timerSec: "сек",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Сіз бұл бетте {0} кетірдіңіз және барлығы {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Сіз бұл бетте {0} кетірдіңіз.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Сіз сауалнама кезінде {0} кетірдіңіз.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Сіз бұл бетте {0} ден {1} кетірдіңіз және {2} ден {3} бүкіл сауалнама үшін.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Сіз бұл бетте {0} ден {1} кетірдіңіз.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Сіз бүкіл сауалнама үшін {0} ден {1} кетірдіңіз ",
  // "Clear"
  clearCaption: "Тазалау",
  // [Auto-translated] "Select"
  selectCaption: "Таңдау",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Осында кіру",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Қолдың No",
  // "Select File"
  chooseFileCaption: "Файл таңдаңыз",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Фотосуретке түсу",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Камераны пайдаланып суретке түсу үшін төмендегі түймені басыңыз.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Фотоаппаратты пайдаланып кері жүктеу немесе суретке түсіру үшін файлды апарып тастаыңыз немесе таңдаңыз.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Файлды ауыстыру",
  // "Remove this file"
  removeFileCaption: "Файлды жойыңыз",
  // "Yes"
  booleanCheckedLabel: "Иә",
  // "No"
  booleanUncheckedLabel: "Жоқ",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Сіз бұл файлды жоятыныңызға сенімдісіз бе: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Сіз барлық файлдарды жоятыныңызға сенімдісіз бе?",
  // "Question Title"
  questionTitlePatternText: "Сұрақтың атауы",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Болдырмау",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Қолдану",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Жабу",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Іздеу үшін теріңіз...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Көрсетілетін деректер жоқ",
  // [Auto-translated] "Loading..."
  loadingPage: "Жүктеу...",
  // [Auto-translated] "Loading..."
  loadingData: "Жүктеу...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Әзірге жазбалар жоқ.\nЖаңа жазбаны қосу үшін төмендегі түймешігіңді басыңыз.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Жазбалар жоқ",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Жаңа панель",
  // [Auto-translated] "More"
  more: "Қосымша",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "ЖАҚСЫ",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Барлық таңдаулар рейтингке таңдалады",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Таңдаулар санын осында апарыңыз",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Рейтинг {0}",
  // [Auto-translated] "OK"
  ok: "ЖАҚСЫ",
  // [Auto-translated] "Cancel"
  cancel: "Болдырмау",
  // "Create \"{0}\" item..."
  createCustomItem: "«{0}» элементін жасау...",
  // [Auto-translated] "Table of contents"
  toc: "Мазмұн кестесі",
  // [Auto-translated] "Progress bar"
  progressbar: "Прогресс тақтасы",
  // [Auto-translated] "Page {0}"
  progressbarPage: "{0}-бет",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Бос",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Бос емес",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Теңдер",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Тең емес",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Құрамында",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Құрамында жоқ",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Кез келген",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ешқайсысы",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Барлығы",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Одан да үлкен",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Аз",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Үлкен немесе тең",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Кем немесе тең",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Барлық сүзгілер",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Барлық сүзгілер: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Сүзгілер",
  // [Auto-translated] "Search"
  filterSearchLabel: "Іздеу",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Іздеу {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} немесе {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, немесе {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Толығырақ көрсету",
  // [Auto-translated] "Show Less"
  filterShowLess: "Аз көрсету",
  // [Auto-translated] "Clear All"
  filterClearAll: "Барлығын жою",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Таза {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Сүзгі алдын ала орнатулар",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Сақтаңыз...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Сақтау",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "\"{0}\" қосыңыз...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Сүзгі алдын ала орнатулар",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0} элементтерді көрсету",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "1 затты көрсету",
  // [Auto-translated] "Show results"
  filterShowResults: "Нәтижелерді көрсету",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Жаңа сүзгі алдын ала орнату",
  // [Auto-translated] "Preset name"
  filterPresetName: "Алдын ала орнату атауы",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Сүзгілеу үшін өрістер",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Сүзгі өрнегі",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Алдын ала орнатылған атауды енгізіңіз.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Осы атаумен алдын ала орнату қазірдің өзінде бар.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Сүзгіден өткізу үшін кем дегенде бір өрісті таңдаңыз.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Әр таңдалған өріс үшін кем дегенде бір мәнді таңдаңыз.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Өрнекті енгізіңіз.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Бұл тіркес жарамсыз.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Өрнекті пайдалану",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Өрістерді таңдаңыз",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Мұнда өрнек теріңіз...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Сүзгі алдын ала орнатуын өңдеу",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Жою",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Жаңа қосу...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Таңдалды өңдеу...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Өрнек",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Өзгерту...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Сүзгілер мен алдын ала орнатулар бойынша іздеу",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Ештеңе табылмады, әртүрлі кілт сөздерді қолданып көріңіз",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "AI көмегімен сүзгіні жасаңыз",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "AI көмегімен алдын ала орнатуды өңдеу",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Қандай сүзгі керек екенін сипаттаңыз...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Сүзгіні жасау",
  // [Auto-translated] "Edit"
  filterAiEdit: "Өңдеу",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Генерациялау...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Монтаж...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Жасанды интеллект сүзгі жасай алмады. Тағы да көр.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Жасанды интеллект бұл сипаттаманы сүзгіден өткізе алмады.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "таңдау үшін",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "ауыстыру",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Навигация",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "жалғастыру",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "Тапсыру",
  // [Auto-translated] "or"
  keyboardHintOrText: "немесе",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "жаңа желі үшін",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "келесі опцияға",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "қозғалу",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "Ашылу",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "жабу үшін",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "қалың әріптер үшін",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "курсив үшін",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "астын сызу үшін",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Форматтау",
  // [Auto-translated] "Bold"
  richTextBold: "Қалың әріппен",
  // [Auto-translated] "Italic"
  richTextItalic: "Курсив",
  // [Auto-translated] "Underline"
  richTextUnderline: "Астын сызу",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Сызу",
  // [Auto-translated] "Link"
  richTextLink: "Сілтеме",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Белгіленген тізім",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Нөмірленген тізім",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Таза форматтау",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Сілтеме тақырыбы",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Сілтемені жою",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Сілтемені көшіру",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Сілтемені өңдеу",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// немесе mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "http://, https:// немесе mailto деп басталатын сілтемені енгізіңіз:"
};

setupLocale({ localeCode: "kk", strings: kazakhStrings, nativeName: "kazakh", englishName: "Kazakh" });