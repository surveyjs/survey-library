import { setupLocale } from "survey-core";

export var macedonianSurveyStrings = {
  // "Previous"
  pagePrevText: "Претходна",
  // "Next"
  pageNextText: "Следно",
  // [Auto-translated] "First"
  pageFirstText: "Прво",
  // [Auto-translated] "Last"
  pageLastText: "Последна",
  // [Auto-translated] "of {0}"
  pagerTotalText: "од {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Изберете страница",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Сортирај по {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Високо - Ниско",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Низок - Висок",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Азбука, А - Ш",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Азбука, З - А",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Најновото прво",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Најстар прв",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Сортирано по {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, потоа од {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Сортирај по",
  // [Auto-translated] "Default"
  sortDefaultText: "Стандардно",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Поле за сортирање",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Редослед на сортирање",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Додај ниво на сортирање",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Отстрани сортирање ниво {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Сортирај поле {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Сортирај по редослед {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Прикажи ги сите нивоа на сортирање",
  // [Auto-translated] "Add New"
  sortAddNewText: "Додај ново",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Премести сортирање на ниво {0}",
  // "Complete"
  completeText: "Заврши",
  // "Preview"
  previewText: "Преглед",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Преглед",
  // "Edit"
  editText: "Уредување",
  // "Start"
  startSurveyText: "Започнете",
  // [Auto-translated] "Please leave a comment"
  commentText: "Молиме оставете коментар",
  // "Other (describe)"
  otherItemText: "Друго (опиши)",
  // "None"
  noneItemText: "Ништо",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Одбиј да одговориш.",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Не знам",
  // "Select All"
  selectAllItemText: "Селектирај се",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Отстранете селекција на сите",
  // "Page {0} of {1}"
  progressText: "Страница {0} од {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} на {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Сними {0} од {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Панел {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Одговорени на {0} / {1} прашања",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Прашање {0} од {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Нема видлива страница или прашање во истражувањето.",
  // "Thank you for completing the survey"
  completingSurvey: "Ви благодариме што го завршивте истражувањето!",
  // "You have already completed this survey."
  completingSurveyBefore: "Нашите записи покажуваат дека веќе сте го завршиле ова истражување.",
  // "Loading Survey..."
  loadingSurvey: "Анкетата се вчитува ...",
  // "Select..."
  placeholder: "Изберете ...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Изберете...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Изберете...",
  // "value"
  value: "вредност",
  // "Response required."
  requiredError: "Ве молам, одговорете на прашањето.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Мора да изберете Да за да продолжите.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Вредноста е неточна.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Вредноста содржи непознати клучеви: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Ве молам, одговорете барем на едно прашање.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Ве молиме, одговорете на прашања во сите редови.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Секој ред мора да има уникатна вредност.",
  // "The value should be numeric."
  numericError: "Вредноста треба да биде нумеричка.",
  // "The value should not be less than {0}"
  minError: "Вредноста не треба да биде помала од {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Молиме внесете вредност која одговара на големината на чекорот на {0}.",
  // "The value should not be greater than {0}"
  maxError: "Вредноста не треба да биде поголема од {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Невалиден внес",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Броевите не се дозволени.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Ве молиме пополнете ја вредноста за да одговара на потребниот формат.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Внесете најмалку {0} знак/ци.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Внесете не повеќе од {0} знак/ци.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Внесете најмалку {0} и не повеќе од {1} знаци.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Пополнете најмалку {0} ред(ови).",
  // "Please select at least {0} option(s)."
  minSelectError: "Ве молиме изберете најмалку {0} варијанта(и).",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Изберете не повеќе од {0} варијанта(и).",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' треба да биде најмалку {1} и најмногу {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' треба да биде најмалку {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' треба да биде најмногу {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Ве молиме внесете валидна е-маил адреса.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Изразот: {0} треба да се врати 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Барањето врати грешка '{0}'. {1} ",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Барањето врати празни податоци или својството 'path' е неточно",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Големината на датотеката не треба да надминува {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Бајтови, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Максималниот број на датотеки што можеш да ги прикачиш е {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Фајловите не можат да се качуваат. Ве молиме додадете раководител за настанот 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Внесете ја другата вредност.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Вредноста \"{0}\" не е една од достапните опции.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Вашата датотека се поставува. Ве молиме почекајте неколку секунди и обидете се повторно.",
  // "Loading..."
  loadingFile: "Се вчитува ...",
  // "Choose file(s)..."
  chooseFile: "Изберете датотека (и) ...",
  // "No file selected"
  noFileChosen: "Не се избрани датотеки",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Пуштете датотека овде или кликнете на копчето подолу за да ја вчитате датотеката.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Дали сакате да го избришете записот?",
  // "This value should be unique."
  keyDuplicationError: "Оваа вредност треба да биде единствена.",
  // "Add Column"
  addColumn: "Додај колона",
  // "Add Row"
  addRow: "Додади ред",
  // "Remove"
  removeRow: "Отстрани",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Премести го редот {0}",
  // "There are no rows."
  noRowsText: "Нема редови.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Ред {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Додади ново",
  // "Remove"
  removePanel: "Отстрани",
  // [Auto-translated] "Show Details"
  showDetails: "Прикажување на деталите",
  // [Auto-translated] "Hide Details"
  hideDetails: "Сокриј ги деталите.",
  // "item"
  choices_Item: "ставка",
  // [Auto-translated] "Choice option"
  choices_Choice: "Опција за избор",
  // "Column"
  matrix_column: "Колона",
  // "Row"
  matrix_row: "Ред",
  // [Auto-translated] "text"
  multipletext_itemname: "текст.",
  // "The results are being saved on the server..."
  savingData: "Резултатите се зачувуваат на серверот ...",
  // "An error occurred and we could not save the results."
  savingDataError: "Настана грешка и не можевме да ги зачуваме резултатите.",
  // "The results were saved successfully!"
  savingDataSuccess: "Резултатите беа успешно зачувани!",
  // "Try again"
  saveAgainButton: "Обиди се повторно",
  // "min"
  timerMin: "мин",
  // "sec"
  timerSec: "сек",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Поминавте {0} на оваа страница и вкупно {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Поминавте {0} на оваа страница.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Вие потрошивте вкупно {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Поминавте {0} од {1} на оваа страница и {2} од {3} вкупно.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Поминавте {0} од {1} на оваа страница.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Вие потрошивте вкупно {0} од {1}.",
  // "Clear"
  clearCaption: "Да расчисти",
  // [Auto-translated] "Select"
  selectCaption: "Избери",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Потпиши се овде.",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Нема потпис",
  // "Select File"
  chooseFileCaption: "Изберете датотека",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Фотографирајте",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Кликнете на копчето подолу за да фотографирате користејќи ја камерата.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Влечете и фрлајте или изберете датотека за качување или фотографирање користејќи ја камерата.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Заменете го фајлот.",
  // "Remove this file"
  removeFileCaption: "Отстранете ја оваа датотека",
  // "Yes"
  booleanCheckedLabel: "Да",
  // "No"
  booleanUncheckedLabel: "Не",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Дали сте сигурни дека сакате да ја отстраните оваа датотека: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Дали сте сигурни дека сакате да ги отстраните сите датотеки?",
  // "Question Title"
  questionTitlePatternText: "Наслов на прашањето",
  // "Cancel"
  modalCancelButtonText: "Откажи",
  // "Apply"
  modalApplyButtonText: "Аплицирај",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Затвори",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Тип за пребарување...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Нема податоци за прикажување",
  // [Auto-translated] "Loading..."
  loadingPage: "Вчитување...",
  // [Auto-translated] "Loading..."
  loadingData: "Вчитување...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Сѐ уште нема записи.\nКликнете на копчето подолу за да додадете нов запис.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Нема записи",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Нов панел",
  // [Auto-translated] "More"
  more: "Повеќе",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "ДОБРО",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Сите избори се избрани за рангирање",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Повлечете избори тука за да ги рангирате",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ранг за {0}",
  // [Auto-translated] "OK"
  ok: "ДОБРО",
  // [Auto-translated] "Cancel"
  cancel: "Откажи",
  // "Create \"{0}\" item..."
  createCustomItem: "Креирање на \"{0}\" ставка...",
  // [Auto-translated] "Table of contents"
  toc: "Содржина",
  // [Auto-translated] "Progress bar"
  progressbar: "Лента за напредок",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Страница {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Празно",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Не е празно",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Еднакви",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Не е еднакво",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Содржи",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Не содржи",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Било кој од",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ниту еден од",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Сите",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Поголемо од",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Помалку од",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Поголемо или еднакво на",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Помалку или еднакво на",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Сите филтри",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Сите филтри: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Филтри",
  // [Auto-translated] "Search"
  filterSearchLabel: "Пребарување",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Пребарување по {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} или {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, или {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Прикажи повеќе",
  // [Auto-translated] "Show Less"
  filterShowLess: "Прикажи помалку",
  // [Auto-translated] "Clear All"
  filterClearAll: "Избриши сѐ",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Чисто {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Претходно поставени филтри",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Зачувај како...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Зачувај",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Додај \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Претходно поставени филтри",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Прикажи {0} ставки",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Прикажи 1 артикл",
  // [Auto-translated] "Show results"
  filterShowResults: "Прикажи резултати",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Нов претходно поставен филтер",
  // [Auto-translated] "Preset name"
  filterPresetName: "Име на претходно поставена поставка",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Полиња за филтрирање",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Израз за филтер",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Внесете претходно поставено име.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Претходно поставена конфигурација со ова име веќе постои.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Изберете барем едно поле за филтрирање.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Изберете барем една вредност за секое избрано поле.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Внесете израз.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Изразот не е валиден.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Користи израз",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Изберете полиња",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Внесете израз тука...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Уреди претходно поставување на филтерот",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Избриши",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Додај нов...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Уредување избрано...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Израз",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Уредување...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Пребарување во филтри и претходно поставени поставки",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Ништо не најде, пробај различни клучни зборови",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Генерирајте филтер со вештачка интелигенција",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Уреди претходно поставена конфигурација со вештачка интелигенција",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Опишете го филтерот што го сакате...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Генерирај филтер",
  // [Auto-translated] "Edit"
  filterAiEdit: "Уреди",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Генерирање...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Монтажа...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Вештачката интелигенција не можеше да направи филтер. Обиди се повторно.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Вештачката интелигенција не можеше да направи филтер од овој опис.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "да се избере",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "да се прекинува",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "За навигација",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "да продолжам",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "за поднесување",
  // [Auto-translated] "or"
  keyboardHintOrText: "или",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "за нова линија",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "до следната опција",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "да се движи",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "да се отвори",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "да затворам",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "за болд",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "за курсив",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "за подвлекување",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Форматирање",
  // [Auto-translated] "Bold"
  richTextBold: "Задебелено",
  // [Auto-translated] "Italic"
  richTextItalic: "Италиски",
  // [Auto-translated] "Underline"
  richTextUnderline: "Подвлечи",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Прецртување",
  // [Auto-translated] "Link"
  richTextLink: "Линк",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Листа со точки",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Нумерирана листа",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Јасно форматирање",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Наслов на линкот",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Отстрани линк",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Копирај линк",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Уреди линк",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https://, или mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Внесете линк што започнува со http://, https:// или mailto:"
};

setupLocale({ localeCode: "mk", strings: macedonianSurveyStrings, nativeName: "македонски", englishName: "Macedonian" });