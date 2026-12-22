import { setupLocale } from "survey-core";

export var arabicSurveyStrings = {
  // "Previous"
  pagePrevText: "السابق",
  // "Next"
  pageNextText: "التالي",
  // [Auto-translated] "First"
  pageFirstText: "أولا",
  // [Auto-translated] "Last"
  pageLastText: "الأخير",
  // [Auto-translated] "of {0}"
  pagerTotalText: "من {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "اختر الصفحة",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "الترتيب حسب {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "عالي - منخفض",
  // [Auto-translated] "Low - High"
  sortLowHighText: "منخفض - عالي",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "الأبجدية، A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "الأبجدية، Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "الأحدث أولا",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "الأقدم أولا",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "تم الترتيب حسب {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}، ثم بحلول {1}",
  // [Auto-translated] "Sort by"
  sortByText: "الترتيب حسب",
  // [Auto-translated] "Default"
  sortDefaultText: "الافتراضي",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "حقل الفرز",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "ترتيب الفرز",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "أضف مستوى الفرز",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "إزالة مستوى الترتيب {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "حقل الفرز {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "ترتيب {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "عرض جميع مستويات الترتيب",
  // [Auto-translated] "Add New"
  sortAddNewText: "إضافة جديد",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "الانتقال في ترتيب {0}",
  // "Complete"
  completeText: "إرسال البيانات",
  // "Preview"
  previewText: "معاينة",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "معاينة",
  // "Edit"
  editText: "تعديل",
  // "Start"
  startSurveyText: "بداية",
  // [Auto-translated] "Please leave a comment"
  commentText: "الرجاء ترك تعليق",
  // "Other (describe)"
  otherItemText: "نص آخر",
  // "None"
  noneItemText: "لا شيء",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "رفض الإجابة",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "لا أعرف",
  // "Select All"
  selectAllItemText: "اختر الكل",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "إلغاء تحديد الكل",
  // "Page {0} of {1}"
  progressText: "{1} صفحة {0} من",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} من {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "سجل {0} من {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "لوحة {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "تمت الإجابة على أسئلة {0} / {1}",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "سؤال {0} من {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "لا توجد صفحة مرئية أو سؤال في النموذج",
  // "Thank you for completing the survey"
  completingSurvey: "شكرا لكم لاستكمال النموذج!",
  // "You have already completed this survey."
  completingSurveyBefore: "تظهر سجلاتنا أنك قد أكملت هذا الاستطلاع بالفعل.",
  // "Loading Survey..."
  loadingSurvey: "...يتم تحميل النموذج",
  // "Select..."
  placeholder: "...اختر",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "اختار...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "اختار...",
  // "value"
  value: "القيمة",
  // "Response required."
  requiredError: ".يرجى الإجابة على السؤال",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "يجب عليك اختيار نعم للاستمرار.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "القيمة غير صحيحة.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "القيمة تحتوي على مفاتيح مجهولة: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "الرجاء الإجابة على سؤال واحد على الأقل.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "يرجى الإجابة على الأسئلة في جميع الصفوف",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "يجب أن يكون لكل صف قيمة فريدة.",
  // "The value should be numeric."
  numericError: "يجب أن تكون القيمة رقمية.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "يجب ألا تقل القيمة عن {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "الرجاء إدخال قيمة تطابق حجم الخطوة {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "يجب ألا تزيد القيمة عن {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "إدخال غير صالح",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "الأرقام غير مسموح بها.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "يرجى إكمال القيمة لتتناسب مع التنسيق المطلوب.",
  // "Please enter at least {0} character(s)."
  textMinLength: "الرجاء إدخال ما لا يقل عن {0} حروف",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "الرجاء إدخال أقل من {0} حروف",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "يرجى إدخال أكثر من {0} وأقل من {1} حروف",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "يرجى ملء ما لا يقل عن {0} الصفوف",
  // "Please select at least {0} option(s)."
  minSelectError: "يرجى تحديد ما لا يقل عن {0} المتغيرات",
  // "Please select no more than {0} option(s)."
  maxSelectError: "يرجى تحديد ما لا يزيد عن {0} المتغيرات",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "و'{0}' يجب أن تكون مساوية أو أكثر من {1} وتساوي أو أقل من {2}ا",
  // "The '{0}' should be at least {1}"
  numericMin: "و'{0}' يجب أن تكون مساوية أو أكثر من {1}ا",
  // "The '{0}' should be at most {1}"
  numericMax: "و'{0}' يجب أن تكون مساوية أو أقل من {1}ا",
  // "Please enter a valid e-mail address."
  invalidEmail: "الرجاء إدخال بريد الكتروني صحيح",
  // "The expression: {0} should return 'true'."
  invalidExpression: "يجب أن يعرض التعبير: {0} 'صواب'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "طلب إرجاع خطأ '{0}'. {1}ا",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "عاد طلب البيانات فارغ أو 'المسار' غير صحيح ",
  // "The file size should not exceed {0}."
  exceedMaxSize: "ينبغي ألا يتجاوز حجم الملف {0}ا",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "بايت, كيلوبايت, ميب, جيب, تيبرايت",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "الحد الأقصى لعدد الملفات التي يمكنك رفعها هو {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "لا يمكن تحميل الملفات. يرجى إضافة معالج لحدث \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "الرجاء إدخال قيمة أخرى",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "القيمة '{0}' ليست من الخيارات المتاحة.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "تحميل الملف الخاص بك. يرجى الانتظار عدة ثوان والمحاولة لاحقًا",
  // "Loading..."
  loadingFile: "جار التحميل...",
  // "Choose file(s)..."
  chooseFile: "اختر الملفات...",
  // "No file selected"
  noFileChosen: "لم تقم باختيار ملف",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "اسحب ملفا وأفلته هنا أو انقر فوق الزر أدناه لتحديد ملف لتحميله.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "هل تريد حذف السجل؟",
  // "This value should be unique."
  keyDuplicationError: "يجب أن تكون هذه القيمة فريدة.",
  // "Add Column"
  addColumn: "أضف العمود",
  // "Add Row"
  addRow: "اضافة صف",
  // "Remove"
  removeRow: "إزالة صف",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "نقل الصف {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "لا توجد صفوف.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "الصف {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "اضف جديد",
  // "Remove"
  removePanel: "إزالة",
  // [Auto-translated] "Show Details"
  showDetails: "اظهر التفاصيل",
  // [Auto-translated] "Hide Details"
  hideDetails: "إخفاء التفاصيل",
  // "item"
  choices_Item: "بند",
  // [Auto-translated] "Choice option"
  choices_Choice: "خيار الاختيار",
  // "Column"
  matrix_column: "عمود",
  // "Row"
  matrix_row: "صف",
  // [Auto-translated] "text"
  multipletext_itemname: "نص",
  // "The results are being saved on the server..."
  savingData: "يتم حفظ النتائج على الخادم ...",
  // "An error occurred and we could not save the results."
  savingDataError: "حدث خطأ ولم نتمكن من حفظ النتائج.",
  // "The results were saved successfully!"
  savingDataSuccess: "تم حفظ النتائج بنجاح!",
  // "Try again"
  saveAgainButton: "حاول مجددا",
  // "min"
  timerMin: "دقيقة",
  // "sec"
  timerSec: "ثانية",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "لقد أنفقت {0} على هذه الصفحة و {1} إجمالاً.",
  // "You have spent {0} on this page."
  timerSpentPage: "لقد أنفقت {0} على هذه الصفحة.",
  // "You have spent {0} in total."
  timerSpentSurvey: "لقد أنفقت {0} إجمالاً.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "لقد أنفقت {0} من {1} في هذه الصفحة و {2} من إجمالي {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "لقد أنفقت {0} من {1} في هذه الصفحة.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "لقد أنفقت {0} من إجمالي {1}.",
  // "Clear"
  clearCaption: "واضح",
  // [Auto-translated] "Select"
  selectCaption: "اختار",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "وقع هنا",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "لا يوجد توقيع",
  // "Select File"
  chooseFileCaption: "اختر ملف",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "التقاط صورة",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "انقر فوق الزر أدناه لالتقاط صورة باستخدام الكاميرا.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "قم بسحب ملف وإفلاته أو تحديده لتحميله أو التقاط صورة باستخدام الكاميرا.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "استبدال الملف",
  // "Remove this file"
  removeFileCaption: "قم بإزالة هذا الملف",
  // "Yes"
  booleanCheckedLabel: "نعم",
  // "No"
  booleanUncheckedLabel: "لا",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "هل أنت متأكد أنك تريد إزالة هذا الملف: {0}؟",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "هل أنت متأكد أنك تريد إزالة كافة الملفات؟",
  // "Question Title"
  questionTitlePatternText: "عنوان السؤال",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "إلغاء الأمر",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "طبق",
  // [Auto-translated] "Close"
  popupCloseButtonText: "إغلاق",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "اكتب للبحث...",
  // [Auto-translated] "No data to display"
  emptyMessage: "لا توجد بيانات للعرض",
  // [Auto-translated] "Loading..."
  loadingPage: "تحميل...",
  // [Auto-translated] "Loading..."
  loadingData: "تحميل...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "لا توجد إدخالات بعد.\nانقر فوق الزر أدناه لإضافة إدخال جديد.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "لا توجد إدخالات",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "لوحة جديدة",
  // [Auto-translated] "More"
  more: "أكثر",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "موافق",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "يتم تحديد جميع الخيارات للترتيب",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "اسحب الخيارات هنا لترتيبها",
  // [Auto-translated] "OK"
  ok: "موافق",
  // [Auto-translated] "Cancel"
  cancel: "إلغاء الأمر",
  // "Create \"{0}\" item..."
  createCustomItem: "قم بإنشاء عنصر \"{0}\" ...",
  // [Auto-translated] "Table of contents"
  toc: "جدول المحتويات",
  // [Auto-translated] "Progress bar"
  progressbar: "شريط التقدم",
  // [Auto-translated] "Page {0}"
  progressbarPage: "صفحة {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "فارغ",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "ليس فارغا",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "يساوي",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "لا يساوي",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "يحتوي على",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "لا يحتوي على",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "أي من",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "لا أحد من",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "كل",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "أكبر من",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "أقل من",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "أكبر من أو يساوي",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "أقل من أو يساوي",
  // [Auto-translated] "All Filters"
  filterAllFilters: "جميع الفلاتر",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "جميع الفلاتر: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "الفلاتر",
  // [Auto-translated] "Search"
  filterSearchLabel: "بحث",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "البحث حسب {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} أو {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}، أو {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "عرض المزيد",
  // [Auto-translated] "Show Less"
  filterShowLess: "عرض أقل",
  // [Auto-translated] "Clear All"
  filterClearAll: "مسح الكل",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "مسح {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "إعدادات الفلتر المسبقة",
  // [Auto-translated] "Save as..."
  filterSaveAs: "باستثناء ك...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "حفظ",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "أضف \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "إعدادات الفلتر المسبقة",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "عرض عناصر {0}",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "عرض عنصر واحد",
  // [Auto-translated] "Show results"
  filterShowResults: "عرض النتائج",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "إعداد فلتر مسبق جديد",
  // [Auto-translated] "Preset name"
  filterPresetName: "اسم الإعداد المسبق",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "الحقول التي يجب تصفيتها",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "تعبير المرشح",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "أدخل اسم الإعداد المسبق.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "يوجد إعداد مسبق بهذا الاسم بالفعل.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "اختر حقلا واحدا على الأقل للتصفية به.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "اختر قيمة واحدة على الأقل لكل حقل محدد.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "أدخل تعبيرا.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "التعبير غير صالح.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "استخدم تعبيرا",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "اختر الحقول",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "اكتب تعبيرا هنا...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "تحرير إعداد الفلتر المسبق",
  // [Auto-translated] "Delete"
  filterDeletePreset: "حذف",
  // [Auto-translated] "Add New..."
  filterAddPreset: "أضف جديد...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "تعديل تم تحديده...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "تعبير {0}",
  // [Auto-translated] "Edit..."
  filterEditExpression: "تعديل...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "البحث في الفلاتر والإعدادات المسبقة",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "لم يتم العثور على شيء، جرب كلمات مفتاحية مختلفة",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "إنشاء فلتر باستخدام الذكاء الاصطناعي",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "تحرير الإعداد المسبق باستخدام الذكاء الاصطناعي",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "صف الفلتر الذي تريده...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "إنشاء فلتر",
  // [Auto-translated] "Edit"
  filterAiEdit: "تعديل",
  // [Auto-translated] "Generating..."
  filterAiCreating: "يولد...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "جار التحرير...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "لم يتمكن الذكاء الاصطناعي من صنع فلتر. حاول مرة أخرى.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "لم يستطع الذكاء الاصطناعي عمل فلتر لهذا الوصف.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "للاختيار",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "التبديل",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "للتنقل",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "للاستمرار",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "للتقديم",
  // [Auto-translated] "or"
  keyboardHintOrText: "أو",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "لخط جديد",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "إلى الخيار التالي",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "للانتقال",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "لافتتح",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "لإنهاء الباب"
};

setupLocale({ localeCode: "ar", strings: arabicSurveyStrings, nativeName: "العربية", englishName: "Arabic", rtl: true });
