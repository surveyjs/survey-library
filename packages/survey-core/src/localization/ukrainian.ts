import { setupLocale } from "survey-core";

export var ukrainianSurveyStrings = {
  // "Previous"
  pagePrevText: "Назад",
  // "Next"
  pageNextText: "Далі",
  // [Auto-translated] "First"
  pageFirstText: "Перше",
  // [Auto-translated] "Last"
  pageLastText: "Останній",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Вибрати сторінку",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Сортуйте за {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Високий - Низький",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Низький - Високий",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Алфавіт, А - Я",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Алфавіт, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Найновіший перший",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Спочатку найстарші",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Відсортовано за {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, потім {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Сортуйте за",
  // [Auto-translated] "Default"
  sortDefaultText: "За замовчуванням",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Поле сортування",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Порядок сортування",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Додайте рівень сортування",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Видалити рівень сортування {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Сортування поля {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Порядок сортування {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Показати всі рівні сортування",
  // [Auto-translated] "Add New"
  sortAddNewText: "Додати нове",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Перемістити сортування на рівні {0}",
  // "Complete"
  completeText: "Завершити",
  // "Preview"
  previewText: "Попередній перегляд",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Попередній перегляд",
  // "Edit"
  editText: "Редагувати",
  // "Start"
  startSurveyText: "Почати",
  // [Auto-translated] "Please leave a comment"
  commentText: "Будь ласка, залиште коментар",
  // "Other (describe)"
  otherItemText: "Інше (будь ласка, опишіть)",
  // "None"
  noneItemText: "Жоден",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Відмовтеся відповідати",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Не знаю",
  // "Select All"
  selectAllItemText: "Вибрати все",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Зніміть позначку з усіх",
  // "Page {0} of {1}"
  progressText: "Сторінка {0} з {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Запис {0} із {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Панель {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Відповіли на {0}/{1} питань",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Питання {0} з {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Немає жодного питання.",
  // "Thank you for completing the survey"
  completingSurvey: "Дякуємо Вам за заповнення анкети!",
  // "You have already completed this survey."
  completingSurveyBefore: "Ви вже проходили це опитування.",
  // "Loading Survey..."
  loadingSurvey: "Завантаження опитування...",
  // "Select..."
  placeholder: "Вибрати...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Виберіть...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Виберіть...",
  // "value"
  value: "значення",
  // "Response required."
  requiredError: "Будь ласка, дайте відповідь.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Ви повинні обрати Так, щоб продовжити.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Значення неправильне.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Значення містить невідомі ключі: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Будь ласка, дайте відповідь хоча б на одне питання.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Будь ласка, дайте відповідь на питання в кожному рядку.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Кожен рядок повинен мати унікальне значення.",
  // "The value should be numeric."
  numericError: "Відповідь повинна бути числом.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Значення не повинно бути менше {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Введіть значення, яке відповідає розміру кроку {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Значення не повинно бути більше {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Некоректний вхід",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Номери не допускаються.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Будь ласка, заповніть значення, щоб відповідати потрібному формату.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Будь ласка введіть більше {0} символів.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Будь ласка введіть менше {0} символів.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Будь ласка введіть більше {0} и менше {1} символів.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Будь ласка, заповніть не менше {0} рядків.",
  // "Please select at least {0} option(s)."
  minSelectError: "Будь ласка, виберіть хоча б {0} варіантів.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Будь ласка, виберіть не більше {0} варіантів.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' повинно бути не менше ніж {1}, і не більше ніж {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' повинно бути не менше ніж {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' повинно бути не більше ніж {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Будь ласка, введіть дійсну адресу електронної пошти.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Вираз {0} повинен повертати 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Запит повернув помилку '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Відповідь на запит повернулась порожньою або властивіть 'path' вказано невірно",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Розмір файлу не повинен перевищувати {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Байти, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Максимальна кількість файлів, яку ви можете завантажити, становить {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Файли не можна завантажити. Будь ласка, додайте обробник для події 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Будь ласка, введіть дані в поле 'Інше'",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Цінність «{0}» не є одним із доступних варіантів.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Ваш файл завантажується. Зачекайте декілька секунд і спробуйте знову.",
  // "Loading..."
  loadingFile: "Завантаження...",
  // "Choose file(s)..."
  chooseFile: "Виберіть файл(и)...",
  // "No file selected"
  noFileChosen: "Файл не вибрано",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Перетягніть файл сюди або натисніть кнопку нижче, щоб вибрати файл для завантаження.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Ви хочете видалити запис?",
  // "This value should be unique."
  keyDuplicationError: "Це значення повинно бути унікальним.",
  // "Add Column"
  addColumn: "Додати колонку",
  // "Add Row"
  addRow: "Додати рядок",
  // "Remove"
  removeRow: "Видалити",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Перемістити ряд {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Рядів немає.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Рядок {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Додати нову",
  // "Remove"
  removePanel: "Видалити",
  // [Auto-translated] "Show Details"
  showDetails: "Показати подробиці",
  // [Auto-translated] "Hide Details"
  hideDetails: "Сховати подробиці",
  // "item"
  choices_Item: "Варіант",
  // [Auto-translated] "Choice option"
  choices_Choice: "Варіант вибору",
  // "Column"
  matrix_column: "Колонка",
  // "Row"
  matrix_row: "Рядок",
  // [Auto-translated] "text"
  multipletext_itemname: "Текст",
  // "The results are being saved on the server..."
  savingData: "Результати зберігаються на сервер...",
  // "An error occurred and we could not save the results."
  savingDataError: "Відбулася помилка, результат не був збережений.",
  // "The results were saved successfully!"
  savingDataSuccess: "Резвультат успішно збережений!",
  // "Try again"
  saveAgainButton: "Спробувати знову",
  // "min"
  timerMin: "хв",
  // "sec"
  timerSec: "сек",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Ви витратили {0} на цій сторінці і {1} загалом.",
  // "You have spent {0} on this page."
  timerSpentPage: "Ви витратили {0} на цій сторінці.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Ви витратили {0} протягом тесту.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Ви витратили {0} з {1} на цій сторінці і {2} з {3} для всього тесту.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Ви витратили {0} з {1} на цій сторінці.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Ви витратили {0} з {1} для всього тесту.",
  // "Clear"
  clearCaption: "Очистити",
  // [Auto-translated] "Select"
  selectCaption: "Виберіть",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Підпишіться тут",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Без підпису",
  // "Select File"
  chooseFileCaption: "Виберіть файл",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Зробити фото",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Натисніть кнопку нижче, щоб зробити фото за допомогою камери.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Перетягніть або виберіть файл, щоб завантажити або зробити фотографію за допомогою камери.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Замінити файл",
  // "Remove this file"
  removeFileCaption: "Видалити файл",
  // "Yes"
  booleanCheckedLabel: "Так",
  // "No"
  booleanUncheckedLabel: "Ні",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Ви впевнені, що хочете видалити цей файл: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Ви впевнені, що хочете видалити всі файли?",
  // "Question Title"
  questionTitlePatternText: "Назва запитання",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Скасувати",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Застосовувати",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Закрити",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Введіть для пошуку...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Немає даних для відображення",
  // [Auto-translated] "Loading..."
  loadingPage: "Завантаження...",
  // [Auto-translated] "Loading..."
  loadingData: "Завантаження...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Записів поки що немає.\nНатисніть кнопку нижче, щоб додати новий запис.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Записів немає",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Нова панель",
  // [Auto-translated] "More"
  more: "Більше",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "ГАРАЗД",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Всі варіанти вибираються для ранжування",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Перетягніть варіанти сюди, щоб ранжувати їх",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ранг для {0}",
  // [Auto-translated] "OK"
  ok: "ГАРАЗД",
  // [Auto-translated] "Cancel"
  cancel: "Скасувати",
  // "Create \"{0}\" item..."
  createCustomItem: "Створіть пункт \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Зміст",
  // [Auto-translated] "Progress bar"
  progressbar: "Індикатор прогресу",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Сторінка {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Порожній",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Не порожня",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Рівні",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Не дорівнює",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Містить",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Не містить",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Будь-яка з",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Жодна з них",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Всі",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Більше за",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Менше ніж",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Більше або дорівнює",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Менше або дорівнює",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Всі фільтри",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Всі фільтри: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Фільтри",
  // [Auto-translated] "Search"
  filterSearchLabel: "Пошук",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Пошук за {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} чи {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, або {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Показати більше",
  // [Auto-translated] "Show Less"
  filterShowLess: "Показати менше",
  // [Auto-translated] "Clear All"
  filterClearAll: "Очистити все",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Очистити {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Пресети фільтрів",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Зберегти як...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Зберегти",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Додайте «{0}»...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Пресети фільтрів",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Показати {0} товари",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Показати 1 товар",
  // [Auto-translated] "Show results"
  filterShowResults: "Показати результати",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Новий пресет фільтра",
  // [Auto-translated] "Preset name"
  filterPresetName: "Назва пресетів",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Поля для фільтрації",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Вираз фільтра",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Введіть ім'я пресету.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Пресет із такою назвою вже існує.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Виберіть принаймні одне поле для фільтрації.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Виберіть принаймні одне значення для кожного вибраного поля.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Вводьте вираз.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Цей вираз не є дійсним.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Використати вираз",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Виберіть поля",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Введіть тут вираз...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Редагувати пресет фільтра",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Видалити",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Додати нове...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Редагувати вибрано...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Вираз",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Редагування...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Пошук у фільтрах і пресетах",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Нічого не знайшли, спробуйте різні ключові слова",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Згенеруйте фільтр за допомогою штучного інтелекту",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Редагувати пресет за допомогою штучного інтелекту",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Опишіть фільтр, який ви хочете...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Згенерувати фільтр",
  // [Auto-translated] "Edit"
  filterAiEdit: "Редагувати",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Генерую...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Редагування...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "ШІ не зміг створити фільтр. Спробуйте ще раз.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Штучний інтелект не зміг створити фільтр для цього опису.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "д",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "м",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "р",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "г",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "Г",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "х",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "с",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "п",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "П",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "Вибрати",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "перемикати",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Орієнтуватися",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "продовжувати",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "Подати",
  // [Auto-translated] "or"
  keyboardHintOrText: "або",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "для нової лінії",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "до наступного варіанту",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "рухатися",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "відкривати",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Закрити",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "для жирного шрифту",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "для курсиву",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "для підкреслення",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Форматування",
  // [Auto-translated] "Bold"
  richTextBold: "Жирний шрифт",
  // [Auto-translated] "Italic"
  richTextItalic: "Курсивом",
  // [Auto-translated] "Underline"
  richTextUnderline: "Підкреслити",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Закреслення",
  // [Auto-translated] "Link"
  richTextLink: "Посилання",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Маркований список",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Нумерований список",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Чітке форматування",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Заголовок посилання",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Видалити посилання",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Копіювати посилання",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Редагувати посилання",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// або mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Введіть посилання, яке починається з http://, https:// або mailto:"
};

setupLocale({ localeCode: "uk", strings: ukrainianSurveyStrings, nativeName: "українська", englishName: "Ukrainian" });