import { setupLocale } from "survey-core";

export var arabicSurveyStrings = {
  // "Previous"
  pagePrevText: "السابق",
  // "Next"
  pageNextText: "التالي",
  // "First"
  pageFirstText: "الأولى",
  // "Last"
  pageLastText: "الأخيرة",
  // "of {0}"
  pagerTotalText: "من {0}",
  // "Select Page"
  pagerSelectPageTitle: "اختر الصفحة",
  // "Sort by {0}"
  sortByColumnText: "الفرز حسب {0}",
  // "High - Low"
  sortHighLowText: "من الأعلى إلى الأدنى",
  // "Low - High"
  sortLowHighText: "من الأدنى إلى الأعلى",
  // "Alphabet, A - Z"
  sortAZText: "أبجديًا، أ - ي",
  // "Alphabet, Z - A"
  sortZAText: "أبجديًا، ي - أ",
  // "Newest first"
  sortNewestFirstText: "الأحدث أولًا",
  // "Oldest first"
  sortOldestFirstText: "الأقدم أولًا",
  // "Sorted by {0}"
  sortOrderText: "تم الفرز حسب {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // "{0}, then by {1}"
  sortOrderNextText: "{0}، ثم حسب {1}",
  // "Sort by"
  sortByText: "الفرز حسب",
  // "Default"
  sortDefaultText: "الافتراضي",
  // "Sort field"
  sortFieldAriaLabel: "حقل الفرز",
  // "Sort order"
  sortDirectionAriaLabel: "اتجاه الفرز",
  // "Add sort level"
  sortAddLevelText: "إضافة مستوى فرز",
  // "Remove sort level {0}"
  sortRemoveLevelText: "إزالة مستوى الفرز {0}",
  // "Sort field {0}"
  sortLevelFieldAriaLabel: "حقل الفرز {0}",
  // "Sort order {0}"
  sortLevelDirectionAriaLabel: "اتجاه الفرز {0}",
  // "Show all sort levels"
  sortMoreAriaLabel: "عرض جميع مستويات الفرز",
  // "Add New"
  sortAddNewText: "إضافة جديد",
  // "Move sort level {0}"
  sortMoveLevelAriaLabel: "نقل مستوى الفرز {0}",
  // "Complete"
  completeText: "إرسال البيانات",
  // "Preview"
  previewText: "معاينة",
  // "Preview"
  previewNavigationTitle: "معاينة",
  // "Edit"
  editText: "تعديل",
  // "Start"
  startSurveyText: "ابدأ",
  // "Please leave a comment"
  commentText: "الرجاء ترك تعليق",
  // "Other (describe)"
  otherItemText: "أخرى (يرجى التوضيح)",
  // "None"
  noneItemText: "لا شيء",
  // "Refuse to answer"
  refuseItemText: "رفض الإجابة",
  // "Don't know"
  dontKnowItemText: "لا أعرف",
  // "Select All"
  selectAllItemText: "اختر الكل",
  // "Deselect all"
  deselectAllItemText: "إلغاء تحديد الكل",
  // "Page {0} of {1}"
  progressText: "الصفحة {0} من {1}",
  // "{0} of {1}"
  indexText: "{0} من {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "سجل {0} من {1}",
  // "Panel {panelIndex}"
  panelDynamicTabTextFormat: "لوحة {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "تمت الإجابة على {0}/{1} من الأسئلة",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "سؤال {0} من {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "لا توجد صفحة مرئية أو سؤال في النموذج",
  // "Thank you for completing the survey"
  completingSurvey: "شكرا لكم لاستكمال النموذج!",
  // "You have already completed this survey."
  completingSurveyBefore: "تظهر سجلاتنا أنك قد أكملت هذا الاستطلاع بالفعل.",
  // "Loading Survey..."
  loadingSurvey: "جاري تحميل النموذج...",
  // "Select..."
  placeholder: "اختر...",
  // "Select..."
  ratingOptionsCaption: "اختر...",
  // "Select..."
  buttongroupOptionsCaption: "اختر...",
  // "value"
  value: "القيمة",
  // "Response required."
  requiredError: "الإجابة مطلوبة.",
  // "You must select Yes to continue."
  requireTrueError: "يجب عليك اختيار نعم للاستمرار.",
  // "The value is incorrect."
  incorrectValueError: "القيمة غير صحيحة.",
  // "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "تحتوي القيمة على مفاتيح غير معروفة: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "الرجاء الإجابة على سؤال واحد على الأقل.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "يرجى الإجابة على الأسئلة في جميع الصفوف",
  // "Each row must have a unique value."
  eachRowUniqueError: "يجب أن يكون لكل صف قيمة فريدة.",
  // "The value should be numeric."
  numericError: "يجب أن تكون القيمة رقمية.",
  // "The value should not be less than {0}"
  minError: "يجب ألا تقل القيمة عن {0}",
  // "Please enter a value that matches the step size of {0}."
  stepError: "يرجى إدخال قيمة تتوافق مع مقدار الخطوة {0}.",
  // "The value should not be greater than {0}"
  maxError: "يجب ألا تزيد القيمة عن {0}",
  // "Invalid input"
  invalidInputError: "إدخال غير صالح",
  // "Numbers are not allowed."
  textNoDigitsAllow: "لا يُسمح بالأرقام.",
  // "Please complete the value to match the required format."
  incompletePatternError: "يرجى إكمال القيمة لتطابق التنسيق المطلوب.",
  // "Please enter at least {0} character(s)."
  textMinLength: "يرجى إدخال ما لا يقل عن {0} من الأحرف.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "يرجى إدخال ما لا يزيد على {0} من الأحرف.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "يرجى إدخال ما لا يقل عن {0} ولا يزيد على {1} من الأحرف.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "يرجى ملء ما لا يقل عن {0} من الصفوف.",
  // "Please select at least {0} option(s)."
  minSelectError: "يرجى اختيار ما لا يقل عن {0} من الخيارات.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "يرجى اختيار ما لا يزيد على {0} من الخيارات.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "يجب ألا تقل قيمة '{0}' عن {1} وألا تزيد على {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "يجب ألا تقل قيمة '{0}' عن {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "يجب ألا تزيد قيمة '{0}' على {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "الرجاء إدخال بريد الكتروني صحيح",
  // "The expression: {0} should return 'true'."
  invalidExpression: "يجب أن يُرجع التعبير {0} القيمة 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "أعاد الطلب الخطأ '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "أعاد الطلب بيانات فارغة أو أن الخاصية 'path' غير صحيحة",
  // "The file size should not exceed {0}."
  exceedMaxSize: "يجب ألا يتجاوز حجم الملف {0}.",
  // "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "بايت, كيلوبايت, ميجابايت, جيجابايت, تيرابايت",
  // "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "الحد الأقصى لعدد الملفات التي يمكنك رفعها هو {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "لا يمكن تحميل الملفات. يرجى إضافة معالج لحدث \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "الرجاء إدخال قيمة أخرى",
  // "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "القيمة '{0}' ليست من الخيارات المتاحة.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "جاري رفع ملفك. يرجى الانتظار بضع ثوانٍ ثم المحاولة مرة أخرى.",
  // "Loading..."
  loadingFile: "جاري التحميل...",
  // "Choose file(s)..."
  chooseFile: "اختر الملفات...",
  // "No file selected"
  noFileChosen: "لم تقم باختيار ملف",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "اسحب ملفًا وأفلته هنا أو انقر الزر أدناه لاختيار ملف لرفعه.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "هل تريد حذف السجل؟",
  // "This value should be unique."
  keyDuplicationError: "يجب أن تكون هذه القيمة فريدة.",
  // "Add Column"
  addColumn: "إضافة عمود",
  // "Add Row"
  addRow: "إضافة صف",
  // "Remove"
  removeRow: "إزالة صف",
  // "Move row {0}"
  moveRowAriaLabel: "نقل الصف {0}",
  // "There are no rows."
  noRowsText: "لا توجد صفوف.",
  // "Row {rowIndex}"
  rowIndexTemplateTitle: "الصف {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "إضافة جديد",
  // "Remove"
  removePanel: "إزالة",
  // "Show Details"
  showDetails: "إظهار التفاصيل",
  // "Hide Details"
  hideDetails: "إخفاء التفاصيل",
  // "item"
  choices_Item: "بند",
  // "Choice option"
  choices_Choice: "الخيار المحدد",
  // "Column"
  matrix_column: "عمود",
  // "Row"
  matrix_row: "صف",
  // "text"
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
  timerSpentAll: "قضيت {0} في هذه الصفحة و{1} إجمالًا.",
  // "You have spent {0} on this page."
  timerSpentPage: "قضيت {0} في هذه الصفحة.",
  // "You have spent {0} in total."
  timerSpentSurvey: "قضيت {0} إجمالًا.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "قضيت {0} من {1} في هذه الصفحة، و{2} من {3} إجمالًا.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "قضيت {0} من {1} في هذه الصفحة.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "قضيت {0} من {1} إجمالًا.",
  // "Clear"
  clearCaption: "مسح",
  // "Select"
  selectCaption: "اختر",
  // "Sign here"
  signaturePlaceHolder: "وقّع هنا",
  // "No signature"
  signaturePlaceHolderReadOnly: "لا يوجد توقيع",
  // "Select File"
  chooseFileCaption: "اختر ملف",
  // "Take Photo"
  takePhotoCaption: "التقاط صورة",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "انقر الزر أدناه لالتقاط صورة بالكاميرا.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "اسحب ملفًا وأفلته أو اختره لرفعه، أو التقط صورة بالكاميرا.",
  // "Replace file"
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
  // "Cancel"
  modalCancelButtonText: "إلغاء",
  // "Apply"
  modalApplyButtonText: "تطبيق",
  // "Close"
  popupCloseButtonText: "إغلاق",
  // "Type to search..."
  filterStringPlaceholder: "اكتب للبحث...",
  // "No data to display"
  emptyMessage: "لا توجد بيانات للعرض",
  // "Loading..."
  loadingPage: "جاري تحميل الصفحة...",
  // "Loading..."
  loadingData: "جاري تحميل البيانات...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "لا توجد إدخالات بعد.\nانقر الزر أدناه لإضافة إدخال جديد.",
  // "No entries"
  noEntriesReadonlyText: "لا توجد إدخالات",
  // "New Panel"
  tabTitlePlaceholder: "لوحة جديدة",
  // "More"
  more: "المزيد",
  // "OK"
  tagboxDoneButtonCaption: "موافق",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "تم اختيار جميع الخيارات للترتيب",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "اسحب الخيارات هنا لترتيبها",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "الرتبة {0}",
  // "OK"
  ok: "موافق",
  // "Cancel"
  cancel: "إلغاء",
  // "Create \"{0}\" item..."
  createCustomItem: "قم بإنشاء عنصر \"{0}\" ...",
  // "Table of contents"
  toc: "جدول المحتويات",
  // "Progress bar"
  progressbar: "شريط التقدم",
  // "Page {0}"
  progressbarPage: "الصفحة {0}",
  // "Empty"
  conditionOperatorEmpty: "فارغ",
  // "Not empty"
  conditionOperatorNotempty: "ليس فارغًا",
  // "Equals"
  conditionOperatorEqual: "يساوي",
  // "Does not equal"
  conditionOperatorNotequal: "لا يساوي",
  // "Contains"
  conditionOperatorContains: "يحتوي على",
  // "Does not contain"
  conditionOperatorNotcontains: "لا يحتوي على",
  // "Any of"
  conditionOperatorAnyof: "أي من",
  // "None of"
  conditionOperatorNoneof: "لا شيء من",
  // "All of"
  conditionOperatorAllof: "كل من",
  // "Greater than"
  conditionOperatorGreater: "أكبر من",
  // "Less than"
  conditionOperatorLess: "أقل من",
  // "Greater than or equal to"
  conditionOperatorGreaterorequal: "أكبر من أو يساوي",
  // "Less than or equal to"
  conditionOperatorLessorequal: "أقل من أو يساوي",
  // "All Filters"
  filterAllFilters: "جميع عوامل التصفية",
  // "All Filters: {0}"
  filterAllFiltersCount: "جميع عوامل التصفية: {0}",
  // "Filters"
  filterDialogTitle: "عوامل التصفية",
  // "Search"
  filterSearchLabel: "بحث",
  // "Search by {0}"
  filterSearchPlaceholder: "البحث حسب {0}",
  // "{0} or {1}"
  filterSearchFieldsOr: "{0} أو {1}",
  // "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}، أو {1}",
  // "Show More"
  filterShowMore: "عرض المزيد",
  // "Show Less"
  filterShowLess: "عرض أقل",
  // "Clear All"
  filterClearAll: "مسح الكل",
  // "Clear {0}"
  filterClearChip: "مسح {0}",
  // "Filter Presets"
  filterPreset: "إعدادات التصفية المسبقة",
  // "Save as..."
  filterSaveAs: "حفظ باسم...",
  // "Save"
  filterSaveAsSave: "حفظ",
  // "Add \"{0}\"..."
  filterAddCustomValue: "إضافة \"{0}\"...",
  // "Filter Presets"
  filterPresetsTitle: "إعدادات التصفية المسبقة",
  // "Show {0} items"
  filterShowResultsCount: "عرض النتائج ({0})",
  // "Show 1 item"
  filterShowOneResult: "عرض عنصر واحد",
  // "Show results"
  filterShowResults: "عرض النتائج",
  // "New Filter Preset"
  filterAddPresetTitle: "إعداد تصفية مسبق جديد",
  // "Preset name"
  filterPresetName: "اسم الإعداد المسبق",
  // "Fields to filter by"
  filterPresetFieldsLabel: "الحقول المستخدمة في التصفية",
  // "Filter expression"
  filterPresetExpressionLabel: "تعبير التصفية",
  // "Enter a preset name."
  filterPresetNameRequired: "أدخل اسم الإعداد المسبق.",
  // "A preset with this name already exists."
  filterPresetTitleExists: "يوجد إعداد مسبق بهذا الاسم بالفعل.",
  // "Select at least one field to filter by."
  filterPresetNoConditions: "اختر حقلًا واحدًا على الأقل للتصفية حسبه.",
  // "Select at least one value for each selected field."
  filterPresetNoFieldValues: "اختر قيمة واحدة على الأقل لكل حقل محدد.",
  // "Enter an expression."
  filterPresetNoExpression: "أدخل تعبيرًا.",
  // "The expression is not valid."
  filterPresetInvalidExpression: "التعبير غير صالح.",
  // "Use an Expression"
  filterEditAsText: "استخدام تعبير",
  // "Select Fields"
  filterEditAsFields: "اختيار الحقول",
  // "Type an expression here..."
  filterExpressionPlaceholder: "اكتب تعبيرًا هنا...",
  // "Edit Filter Preset"
  filterEditPreset: "تعديل إعداد التصفية المسبق",
  // "Delete"
  filterDeletePreset: "حذف",
  // "Add New..."
  filterAddPreset: "إضافة جديد...",
  // "Edit Selected..."
  filterEditSelected: "تعديل المحدد...",
  // "{0} Expression"
  filterPresetExpression: "تعبير {0}",
  // "Edit..."
  filterEditExpression: "تعديل...",
  // "Search in filters and presets"
  filterSearchInFilters: "البحث في عوامل التصفية والإعدادات المسبقة",
  // "Nothing found, try different keywords"
  filterNothingFound: "لم يُعثر على نتائج، جرّب كلمات أخرى",
  // "Generate a filter with AI"
  filterAiPromptNew: "إنشاء عامل تصفية بالذكاء الاصطناعي",
  // "Edit preset with AI"
  filterAiPromptEdit: "تعديل الإعداد المسبق بالذكاء الاصطناعي",
  // "Describe the filter you want..."
  filterAiPromptPlaceholder: "صف عامل التصفية الذي تريده...",
  // "Generate Filter"
  filterAiCreate: "إنشاء عامل التصفية",
  // "Edit"
  filterAiEdit: "تعديل",
  // "Generating..."
  filterAiCreating: "جاري الإنشاء...",
  // "Editing..."
  filterAiEditing: "جاري التعديل...",
  // "AI could not make a filter. Try again."
  filterAiError: "تعذّر على الذكاء الاصطناعي إنشاء عامل تصفية. حاول مرة أخرى.",
  // "AI could not make a filter of this description."
  filterAiEmpty: "تعذّر على الذكاء الاصطناعي إنشاء عامل تصفية بهذا الوصف.",
  // "to select"
  keyboardHintSelectText: "للاختيار",
  // "to toggle"
  keyboardHintToggleText: "للتبديل",
  // "to navigate"
  keyboardHintNavigateText: "للتنقل",
  // "to continue"
  keyboardHintContinueText: "للمتابعة",
  // "to submit"
  keyboardHintSubmitText: "للإرسال",
  // "or"
  keyboardHintOrText: "أو",
  // "for a new line"
  keyboardHintNewLineText: "لسطر جديد",
  // "to next option"
  keyboardHintNextItemText: "للانتقال إلى الخيار التالي",
  // "to move"
  keyboardHintMoveText: "للنقل",
  // "to open"
  keyboardHintOpenText: "للفتح",
  // "to close"
  keyboardHintCloseText: "للإغلاق",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "للجريء",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "للخط المائل",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "للخط السفلي",
  // [Auto-translated] "Formatting"
  richTextToolbar: "التنسيق",
  // [Auto-translated] "Bold"
  richTextBold: "عريض",
  // [Auto-translated] "Italic"
  richTextItalic: "مائل",
  // [Auto-translated] "Underline"
  richTextUnderline: "خط",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "خط الضرب",
  // [Auto-translated] "Link"
  richTextLink: "رابط",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "قائمة نقطية",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "القائمة المرقمة",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "تنسيق واضح",
  // [Auto-translated] "URL"
  richTextLinkUrl: "رابط",
  // [Auto-translated] "Link title"
  richTextLinkText: "عنوان الرابط",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "إزالة الرابط",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "نسخ الرابط",
  // [Auto-translated] "Edit link"
  richTextEditLink: "تعديل الرابط",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://، https://، أو البريد الإلكتروني:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "أدخل رابطا يبدأ ب http:// أو https:// أو mailto:"
};

setupLocale({ localeCode: "ar", strings: arabicSurveyStrings, nativeName: "العربية", englishName: "Arabic", rtl: true });
