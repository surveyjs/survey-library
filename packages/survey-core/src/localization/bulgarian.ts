import { setupLocale } from "survey-core";

export var bulgarianStrings = {
  // "Previous"
  pagePrevText: "Назад",
  // "Next"
  pageNextText: "Напред",
  // [Auto-translated] "First"
  pageFirstText: "Първо",
  // [Auto-translated] "Last"
  pageLastText: "Последен",
  // [Auto-translated] "of {0}"
  pagerTotalText: "от {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Изберете страница",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Сортирайте по {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Високо - Ниско",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Ниско - Високо",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Азбука, А - Я",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Азбука, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Най-новото първо",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Най-старият първи",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Сортирано по {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, после от {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Сортирайте по",
  // [Auto-translated] "Default"
  sortDefaultText: "По подразбиране",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Поле за сортиране",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ред на сортиране",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Добавете ниво на сортиране",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Премахнете нивото на сортиране {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Сортиране на полето {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Сортирайте {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Покажи всички нива на сортиране",
  // [Auto-translated] "Add New"
  sortAddNewText: "Добави ново",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Премести сортиране на ниво {0}",
  // "Complete"
  completeText: "Край",
  // "Preview"
  previewText: "Визуализация",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Преглед",
  // "Edit"
  editText: "редактиране",
  // "Start"
  startSurveyText: "Начало",
  // [Auto-translated] "Please leave a comment"
  commentText: "Моля, оставете коментар",
  // "Other (describe)"
  otherItemText: "Друго (опишете)",
  // "None"
  noneItemText: "Нито един",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Отказва да отговори",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Не знам",
  // "Select All"
  selectAllItemText: "Всички",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Премахване на избора на всички",
  // "Page {0} of {1}"
  progressText: "стр. {0}, общо стр. {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} на {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Запис {0} от {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Панел {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Отговорени на {0} / {1} въпроса",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Въпрос {0} на {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Анкетата не съдържа видими страници или въпроси.",
  // "Thank you for completing the survey"
  completingSurvey: "Благодарим ви за участието в анкетата!",
  // "You have already completed this survey."
  completingSurveyBefore: "Изглежда, че вие вече сте попълнили анкетата.",
  // "Loading Survey..."
  loadingSurvey: "Зареждане на анкетата...",
  // "Select..."
  placeholder: "Изберете...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Отбран...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Отбран...",
  // [Auto-translated] "value"
  value: "Стойност",
  // "Response required."
  requiredError: "Моля, отговорете на следния въпрос.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Трябва да изберете Да, за да продължите.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Стойността е грешна.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Стойността съдържа неизвестни ключове: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Моля, отговорете поне на един от въпросите.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Моля, отговорете на въпросите на всички редове.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Всеки ред трябва да има уникална стойност.",
  // "The value should be numeric."
  numericError: "Стойността следва да бъде число.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Стойността не трябва да бъде по-малка от {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Моля, въведете стойност, която съответства на размера на стъпката на {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Стойността не трябва да бъде по-голяма от {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Невалиден вход",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Номерата не са позволени.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Моля, попълнете стойността, за да съответствате на необходимия формат.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Моля, използвайте поне {0} символа.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Моля, използвайте не повече от {0} символа.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Моля, използвайте повече от {0} и по-малко от {1} символа.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Моля, попълнете поне {0} реда.",
  // "Please select at least {0} option(s)."
  minSelectError: "Моля, изберете поне {0} варианта.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Моля, изберете не повече от {0} варианта.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Стойността '{0}' следва да бъде равна или по-голяма от {1} и равна или по-малка от {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Стойността '{0}' следва да бъде равна или по-голяма от {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Стойността '{0}' следва да бъде равна или по-малка от {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Моля, въведете валиден адрес на електронна поща.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Изразът: {0} трябва да дава резултат 'true' (истина).",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Заявката води до грешка '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Заявката не връща данни или частта 'path' (път до търсения ресурс на сървъра) е неправилно зададена",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Размерът на файла следва да не превишава {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Байтове, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Максималният брой файлове, които можете да качите, е {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Файловете не могат да бъдат качени. Моля, добавете манипулатор за събитието \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "Моля, въведете другата стойност.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Стойността \"{0}\" не е сред наличните опции.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Вашит файл се зарежда на сървъра. Моля, изчакайте няколко секунди и тогава опитвайте отново.",
  // "Loading..."
  loadingFile: "Зареждане...",
  // "Choose file(s)..."
  chooseFile: "Изберете файл(ове)...",
  // "No file selected"
  noFileChosen: "Няма избран файл",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Плъзнете и пуснете файл тук или щракнете върху бутона по-долу, за да изберете файл за качване.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Желаете ли да изтриете записа?",
  // "This value should be unique."
  keyDuplicationError: "Стойността следва да бъде уникална.",
  // "Add Column"
  addColumn: "Добавяне на колона",
  // "Add Row"
  addRow: "Добавяне на ред",
  // "Remove"
  removeRow: "Премахване на ред",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Преместете {0} ред",
  // [Auto-translated] "There are no rows."
  noRowsText: "Няма редове.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Ред {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Добавяне на панел",
  // "Remove"
  removePanel: "Премахване на панел",
  // [Auto-translated] "Show Details"
  showDetails: "Показване на подробни данни",
  // [Auto-translated] "Hide Details"
  hideDetails: "Скрий подробните данни",
  // "item"
  choices_Item: "елемент",
  // [Auto-translated] "Choice option"
  choices_Choice: "Опция за избор",
  // "Column"
  matrix_column: "Колона",
  // "Row"
  matrix_row: "Ред",
  // [Auto-translated] "text"
  multipletext_itemname: "Текст",
  // "The results are being saved on the server..."
  savingData: "Резултатите се запазват на сървъра...",
  // "An error occurred and we could not save the results."
  savingDataError: "Поради възникнала грешка резултатите не можаха да бъдат запазени.",
  // "The results were saved successfully!"
  savingDataSuccess: "Резултатите бяха запазени успешно!",
  // "Try again"
  saveAgainButton: "Нов опит",
  // "min"
  timerMin: "мин",
  // "sec"
  timerSec: "сек",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Вие използвахте {0} на тази страница и общо {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Вие използвахте {0} на тази страница.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Вие използвахте общо {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Вие изпозвахте {0} от {1} на тази страница и общо {2} от {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Вие използвахте {0} от {1} на тази страница.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Вие използвахте общо {0} от {1}.",
  // "Clear"
  clearCaption: "Начално състояние",
  // [Auto-translated] "Select"
  selectCaption: "Отбран",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Подпишете тук",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Няма подпис",
  // "Select File"
  chooseFileCaption: "Изберете файл",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Направете снимка",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Кликнете върху бутона по-долу, за да направите снимка с помощта на камерата.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Плъзнете и пуснете или изберете файл за качване или правене на снимка с помощта на камерата.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Заместване на файл",
  // "Remove this file"
  removeFileCaption: "Премахване на файла",
  // "Yes"
  booleanCheckedLabel: "Да",
  // "No"
  booleanUncheckedLabel: "Не",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Наистина ли искате да премахнете този файл: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Наистина ли искате да премахнете всички файлове?",
  // "Question Title"
  questionTitlePatternText: "Заглавие на въпроса",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Отмени",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Прилагам",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Затвори",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Въведете за търсене...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Няма данни за показване",
  // [Auto-translated] "Loading..."
  loadingPage: "Зареждане...",
  // [Auto-translated] "Loading..."
  loadingData: "Зареждане...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Все още няма записи.\nЩракнете върху бутона по-долу, за да добавите нов запис.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Няма записи",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Нов панел",
  // [Auto-translated] "More"
  more: "Още",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "Добре",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Всички избори се избират за класиране",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Плъзнете изборите тук, за да ги класирате",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ранг за {0}",
  // [Auto-translated] "OK"
  ok: "Добре",
  // [Auto-translated] "Cancel"
  cancel: "Отмени",
  // "Create \"{0}\" item..."
  createCustomItem: "Създайте елемент \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Съдържание",
  // [Auto-translated] "Progress bar"
  progressbar: "Лента за напредъка",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Страница {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Празно",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Не е празно",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Равни",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Не е равно",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Съдържа",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Не съдържа",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Който и да е от",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Нито едно от",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Всички",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "По-голямо от",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "По-малко от",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "По-голямо или равно на",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "По-малко или равно на",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Всички филтри",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Всички филтри: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Филтри",
  // [Auto-translated] "Search"
  filterSearchLabel: "Търсене",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Търсене по {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} или {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, или {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Покажи още",
  // [Auto-translated] "Show Less"
  filterShowLess: "Покажи по-малко",
  // [Auto-translated] "Clear All"
  filterClearAll: "Изчисти всичко",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Изчисти {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Филтърни предварителни настройки",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Запази като...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Запази",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Добавете \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Филтърни предварителни настройки",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Покажи {0} елемента",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Покажи 1 артикул",
  // [Auto-translated] "Show results"
  filterShowResults: "Покажи резултати",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Нова предварителна настройка на филтъра",
  // [Auto-translated] "Preset name"
  filterPresetName: "Име на предварителна настройка",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Полета за филтриране",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Израз за филтър",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Въведете предварително зададено име.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Вече съществува предварителна настройка с това име.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Изберете поне едно поле, по което да филтрирате.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Изберете поне една стойност за всяко избрано поле.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Въведете израз.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Изразът не е валиден.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Използване на израз",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Изберете полета",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Напишете израз тук...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Редактиране на предварителната настройка на филтъра",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Изтрий",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Добави ново...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Избрано редактиране...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Израз",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Редакция...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Търсене във филтри и предварителни настройки",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Нищо не намери, пробвай различни ключови думи",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Генерирайте филтър с AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Редактиране на предварителна настройка с AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Опишете филтъра, който искате...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Генериране на филтър",
  // [Auto-translated] "Edit"
  filterAiEdit: "Редакция",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Генериране...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Монтаж...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI не можа да създаде филтър. Опитайте отново.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI не можа да направи филтър на това описание.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "да избера",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "за превключване",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Да навигирате",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "да продължим",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "да подадеш",
  // [Auto-translated] "or"
  keyboardHintOrText: "или",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "за нова линия",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "към следващата опция",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "да се движа",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "да отворя",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "да закрия",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "за удебелен шрифт",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "за курсив",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "за подчертаване",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Форматиране",
  // [Auto-translated] "Bold"
  richTextBold: "Удебелен шрифт",
  // [Auto-translated] "Italic"
  richTextItalic: "Италийски",
  // [Auto-translated] "Underline"
  richTextUnderline: "Подчертаване",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Зачеркване",
  // [Auto-translated] "Link"
  richTextLink: "Връзка",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Списък с точки",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Номериран списък",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Ясно форматиране",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL адрес",
  // [Auto-translated] "Link title"
  richTextLinkText: "Заглавие на връзката",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Премахнете връзката",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Копирай линка",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Редактиране на връзка",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// или mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Въведете връзка, която започва с http://, https:// или mailto:"
};

setupLocale({ localeCode: "bg", strings: bulgarianStrings, nativeName: "български", englishName: "Bulgarian" });