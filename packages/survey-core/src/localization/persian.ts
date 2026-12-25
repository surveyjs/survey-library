import { setupLocale } from "survey-core";

export var persianSurveyStrings = {
  // "Previous"
  pagePrevText: "قبلی",
  // "Next"
  pageNextText: "بعدی",
  // [Auto-translated] "First"
  pageFirstText: "اول",
  // [Auto-translated] "Last"
  pageLastText: "آخرین",
  // [Auto-translated] "of {0}"
  pagerTotalText: "از {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "صفحه انتخاب",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "مرتب سازی بر اساس {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "بالا - پایین",
  // [Auto-translated] "Low - High"
  sortLowHighText: "پایین - بالا",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "الفبا، A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "الفبا، Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "جدیدترین اولین",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "قدیمی ترین نفر اول",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "مرتب شده بر اساس {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}، بعد تا {1}",
  // [Auto-translated] "Sort by"
  sortByText: "مرتب سازی بر اساس",
  // [Auto-translated] "Default"
  sortDefaultText: "پیش فرض",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "فیلد مرتب سازی",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "ترتیب مرتب سازی",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "افزودن سطح مرتب سازی",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "حذف سطح مرتب سازی {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "فیلد مرتب سازی {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "ترتیب مرتب سازی {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "نمایش همه سطوح مرتب سازی",
  // [Auto-translated] "Add New"
  sortAddNewText: "افزودن جدید",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "سطح مرتب سازی حرکت {0}",
  // "Complete"
  completeText: "تکمیل",
  // "Preview"
  previewText: "پیش نمایش",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "پیش نمایش",
  // "Edit"
  editText: "ویرایش",
  // "Start"
  startSurveyText: "شروع",
  // [Auto-translated] "Please leave a comment"
  commentText: "لطفا نظر خود را بنویسید",
  // "Other (describe)"
  otherItemText: "دیگر(توضیح)",
  // "None"
  noneItemText: "هیچ",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "امتناع از پاسخ دادن",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "نمی دانم",
  // "Select All"
  selectAllItemText: "انتخاب همه",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "لغو انتخاب همه",
  // "Page {0} of {1}"
  progressText: "صفحه {0} از {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "مورد {0} از {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "پنل {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "تعداد پاسخ {0}/{1} سوال",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "سؤال {0} از {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "صفحه ای یا گزینه ای برای این پرسشنامه موجود نیست.",
  // "Thank you for completing the survey"
  completingSurvey: "از شما بابت تکمیل این پرسشنامه متشکریم",
  // "You have already completed this survey."
  completingSurveyBefore: "به نظر می رسد هم هم اکنون پرسشنامه را تکمیل کرده اید.",
  // "Loading Survey..."
  loadingSurvey: "درحال ایجاد پرسشنامه",
  // "Select..."
  placeholder: "انتخاب کنید...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "انتخاب...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "انتخاب...",
  // "value"
  value: "مقدار",
  // "Response required."
  requiredError: "لطفا به سوال پاسخ دهید",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "برای ادامه باید گزینه بله را انتخاب کنید.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "این مقدار اشتباه است.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "مقدار شامل کلیدهای ناشناخته است: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "لطفا حداقل به یک سوال پاسخ دهید.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "لطفا سوالات تمام سطرها را پاسخ دهید.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "هر سطر باید یک مقدار منحصر به فرد داشته باشد.",
  // "The value should be numeric."
  numericError: "مقدار باید عددی باشد",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "ارزش نباید کمتر از {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "لطفا مقداری را وارد کنید که با اندازه گام {0} مطابقت داشته باشد.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "ارزش نباید بیشتر از {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "ورودی نامعتبر",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "شماره ها مجاز نیستند.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "لطفا مقدار را تکمیل کنید تا با قالب مورد نیاز مطابقت داشته باشد.",
  // "Please enter at least {0} character(s)."
  textMinLength: "لطفا حداقل  {0} حرف وارد کنید",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "لطفا کمتر از  {0} حرف وارد کنید.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "لطفا بیشتر از  {0} حرف و کمتر از {1} حرف وارد کنید.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "لطفا حداقل {0} سطر وارد کنید.",
  // "Please select at least {0} option(s)."
  minSelectError: "حداقل {0} انتخاب کنید.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "لطفا بیشتر از  {0} انتخاب کنید.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' باید بین {1} و {2} باشد",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' بزرگتر مساوی {1} باشد",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' باید کوچکتر یا مساوی {1} باشد",
  // "Please enter a valid e-mail address."
  invalidEmail: "لطفا ایمیل صحیح درج کنید",
  // "The expression: {0} should return 'true'."
  invalidExpression: "عبارت: {0} پاسخ باید 'true' باشد.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "درخواست با خطا روبرو شد: '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "درخواست مسیری خالی بازگشت داده یا مسیر درست تنظیم نشده",
  // "The file size should not exceed {0}."
  exceedMaxSize: "بیشترین حجم مجاز فایل: {0}",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "بایت ها, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "حداکثر تعداد فایل هایی که می توانید بارگذاری کنید {0} است.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "پروندهها را نمیتوان بارگذاری کرد. لطفا یک گرداننده برای رویداد \"onUploadFiles\" اضافه کنید.",
  // "Response required: enter another value."
  otherRequiredError: "مقدار 'دیگر' را وارد کنید",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "مقدار «{0}» یکی از گزینه های موجود نیست.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "فایل در حال آیلود است. لطفا صبر کنید.",
  // "Loading..."
  loadingFile: "بارگیری...",
  // "Choose file(s)..."
  chooseFile: "انتخاب فایل(ها)...",
  // "No file selected"
  noFileChosen: "هیچ فایلی انتخاب نشده",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "یک فایل را در اینجا بکشید و رها کنید یا روی دکمه زیر کلیک کنید تا فایلی را برای آپلود انتخاب کنید.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "آیا مایل به حذف این ردیف هستید؟",
  // "This value should be unique."
  keyDuplicationError: "این مقدار باید غیر تکراری باشد",
  // "Add Column"
  addColumn: "ستون جدید",
  // "Add Row"
  addRow: "سطر جدید",
  // "Remove"
  removeRow: "حذف",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "حرکت ردیف {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "هیچ ردیفی وجود ندارد.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "ردیف {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "جدید",
  // "Remove"
  removePanel: "حذف",
  // [Auto-translated] "Show Details"
  showDetails: "نمایش جزئیات",
  // [Auto-translated] "Hide Details"
  hideDetails: "مخفی کردن جزئیات",
  // "item"
  choices_Item: "آیتم",
  // [Auto-translated] "Choice option"
  choices_Choice: "گزینه انتخاب",
  // "Column"
  matrix_column: "ستون",
  // "Row"
  matrix_row: "سطر",
  // [Auto-translated] "text"
  multipletext_itemname: "پیامک",
  // "The results are being saved on the server..."
  savingData: "نتایج در حال ذخیره سازی در سرور است",
  // "An error occurred and we could not save the results."
  savingDataError: "خطایی در ذخیره سازی نتایج رخ داده است",
  // "The results were saved successfully!"
  savingDataSuccess: "نتایج با موفقیت ذخیره شد",
  // "Try again"
  saveAgainButton: "مجدد تلاش کنید",
  // "min"
  timerMin: "دقیقه",
  // "sec"
  timerSec: "ثانیه",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "شما مدت {0} در این صفحه و مدت {1} را در مجموع سپری کرده اید.",
  // "You have spent {0} on this page."
  timerSpentPage: "شما مدت {0} را در این صفحه سپری کرده اید.",
  // "You have spent {0} in total."
  timerSpentSurvey: "شما مدت {0} را در مجموع سپری کرده اید.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "شما مدت {0} از {1} در این صفحه و مدت {2} از {3} را در مجموع سپری کرده اید.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "شما مدت {0} از {1} را در این صفحه سپری کرده اید.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "شما مدت {0} از {1} را در مجموع سپری کرده اید.",
  // "Clear"
  clearCaption: "خالی کردن",
  // [Auto-translated] "Select"
  selectCaption: "انتخاب",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "اینجا را امضا کنید",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "بدون امضا",
  // "Select File"
  chooseFileCaption: "انتخاب فایل",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "گرفتن عکس",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "روی دکمه زیر کلیک کنید تا با استفاده از دوربین عکس بگیرید.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "کشیدن و رها کردن یا انتخاب یک فایل برای اپلود یا گرفتن عکس با استفاده از دوربین.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "جایگزینی پرونده",
  // "Remove this file"
  removeFileCaption: "حذف این فایل",
  // "Yes"
  booleanCheckedLabel: "بله",
  // "No"
  booleanUncheckedLabel: "خیر",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "آیا میخواهید این فایل را پاک کنید: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "آیا میخواهید تمام فایل ها را پاک کنید?",
  // "Question Title"
  questionTitlePatternText: "عنوان سوال",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "لغو",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "درخواست",
  // [Auto-translated] "Close"
  popupCloseButtonText: "بستن",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "تایپ برای جستجو...",
  // [Auto-translated] "No data to display"
  emptyMessage: "داده ای برای نمایش وجود ندارد",
  // [Auto-translated] "Loading..."
  loadingPage: "بارگذاری...",
  // [Auto-translated] "Loading..."
  loadingData: "بارگذاری...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "هنوز هیچ مدخلی وجود ندارد.\nبرای افزودن ورودی جدید روی دکمه زیر کلیک کنید.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "بدون ورودی",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "پنل جدید",
  // [Auto-translated] "More"
  more: "بیشتر",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "باشه",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "همه گزینه ها برای رتبه بندی انتخاب می شوند",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "گزینه ها را در اینجا بکشید تا آنها را رتبه بندی کنید",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "رتبه برای {0}",
  // [Auto-translated] "OK"
  ok: "باشه",
  // [Auto-translated] "Cancel"
  cancel: "لغو",
  // "Create \"{0}\" item..."
  createCustomItem: "مورد \"{0}\" ایجاد کنید...",
  // [Auto-translated] "Table of contents"
  toc: "جدول محتویات",
  // [Auto-translated] "Progress bar"
  progressbar: "نوار پیشرفت",
  // [Auto-translated] "Page {0}"
  progressbarPage: "صفحه {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "خالی",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "خالی نیست",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "برابر است",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "برابر نیست",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "شامل",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "شامل نمی شود",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "هر یک از",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "هیچ کدام از",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "همه",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "بزرگ تر از",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "کمتر از",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "بزرگ تر یا مساوی",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "کمتر یا مساوی",
  // [Auto-translated] "All Filters"
  filterAllFilters: "تمام فیلترها",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "تمام فیلترها: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "فیلترها",
  // [Auto-translated] "Search"
  filterSearchLabel: "جستجو",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "جستجو بر اساس {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} یا {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}، یا {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "نمایش بیشتر",
  // [Auto-translated] "Show Less"
  filterShowLess: "نمایش کمتر",
  // [Auto-translated] "Clear All"
  filterClearAll: "پاک کردن همه",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "پاک کردن {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "پیش تنظیم های فیلتر",
  // [Auto-translated] "Save as..."
  filterSaveAs: "فقط به عنوان...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "ذخیره",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "«{0}» را اضافه کنید...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "پیش تنظیم های فیلتر",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "نمایش آیتم های {0}",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "نمایش ۱ مورد",
  // [Auto-translated] "Show results"
  filterShowResults: "نمایش نتایج",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "پیش تنظیم فیلتر جدید",
  // [Auto-translated] "Preset name"
  filterPresetName: "نام پیش تنظیم",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "فیلدهایی که باید بر اساس آن ها فیلتر شوند",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "عبارت فیلتر",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "یک نام پیش تنظیم وارد کنید.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "پیش تنظیمی با این نام قبلا وجود دارد.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "حداقل یک فیلد را برای فیلتر کردن انتخاب کنید.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "حداقل یک مقدار برای هر فیلد انتخاب شده انتخاب کنید.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "یک عبارت وارد کنید.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "این عبارت معتبر نیست.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "استفاده از یک عبارت",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "انتخاب فیلدها",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "اینجا یک عبارت تایپ کنید...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "ویرایش پیش تنظیم فیلتر",
  // [Auto-translated] "Delete"
  filterDeletePreset: "حذف",
  // [Auto-translated] "Add New..."
  filterAddPreset: "افزودن جدید...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "ویرایش انتخاب شد...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "عبارت {0}",
  // [Auto-translated] "Edit..."
  filterEditExpression: "ویرایش...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "جستجو در فیلترها و پیش تنظیم ها",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "چیزی پیدا نکردم، کلمات کلیدی مختلف را امتحان کن",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "تولید فیلتر با هوش مصنوعی",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "ویرایش پیش تنظیم با هوش مصنوعی",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "فیلتر مورد نظرتان را توضیح دهید...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "تولید فیلتر",
  // [Auto-translated] "Edit"
  filterAiEdit: "ویرایش",
  // [Auto-translated] "Generating..."
  filterAiCreating: "در حال تولید...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "در حال ویرایش...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "هوش مصنوعی نتوانست فیلتر بسازد. دوباره تلاش کنید.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "هوش مصنوعی نتوانست این توصیف را فیلتر کند.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "برای انتخاب",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "برای تغییر وضعیت",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "برای هدایت",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "ادامه دادن",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "برای ارسال",
  // [Auto-translated] "or"
  keyboardHintOrText: "یا",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "برای یک خط جدید",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "به گزینه بعدی",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "برای جابجایی",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "برای افتتاح",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "برای پایان دادن",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "برای جسورانه",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "برای ایتالیک",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "برای زیرخط",
  // [Auto-translated] "Formatting"
  richTextToolbar: "قالب بندی",
  // [Auto-translated] "Bold"
  richTextBold: "بولد",
  // [Auto-translated] "Italic"
  richTextItalic: "ایتالیک",
  // [Auto-translated] "Underline"
  richTextUnderline: "زیرخط",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "خط خورده",
  // [Auto-translated] "Link"
  richTextLink: "لینک",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "فهرست گلوله ای",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "فهرست شماره دار",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "قالب بندی شفاف",
  // [Auto-translated] "URL"
  richTextLinkUrl: "آدرس اینترنتی",
  // [Auto-translated] "Link title"
  richTextLinkText: "عنوان لینک",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "حذف لینک",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "کپی لینک",
  // [Auto-translated] "Edit link"
  richTextEditLink: "ویرایش لینک",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://، https:// یا پست:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "لینکی وارد کنید که با http://، https:// یا mailto شروع می شود:"
};

setupLocale({ localeCode: "fa", strings: persianSurveyStrings, nativeName: "فارْسِى", englishName: "Persian", rtl: true });
