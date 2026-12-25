import { setupLocale } from "survey-core";

export var hindiStrings = {
  // "Previous"
  pagePrevText: "पिछला",
  // "Next"
  pageNextText: "अगला",
  // [Auto-translated] "First"
  pageFirstText: "पहला",
  // [Auto-translated] "Last"
  pageLastText: "पिछला",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0} की संख्या",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "पृष्ठ का चयन करें",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "{0} के आधार पर क्रमबद्ध करें",
  // [Auto-translated] "High - Low"
  sortHighLowText: "उच्च - निम्न",
  // [Auto-translated] "Low - High"
  sortLowHighText: "कम - उच्च",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "वर्णमाला, ए - जेड",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "वर्णमाला, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "सबसे नया पहला",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "सबसे पुराना पहला",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "{0} के आधार पर क्रमबद्ध",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, फिर {1}",
  // [Auto-translated] "Sort by"
  sortByText: "के अनुसार क्रमबद्ध करें",
  // [Auto-translated] "Default"
  sortDefaultText: "डिफ़ॉल्ट",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "सॉर्ट फ़ील्ड",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "क्रम क्रमबद्ध करें",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "सॉर्ट स्तर जोड़ें",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "सॉर्ट स्तर {0} निकालें",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "सॉर्ट फ़ील्ड {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "क्रमबद्ध क्रम {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "सभी सॉर्ट स्तर दिखाएं",
  // [Auto-translated] "Add New"
  sortAddNewText: "नया जोड़ें",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "सॉर्ट स्तर {0} ले जाएँ",
  // "Complete"
  completeText: "पूरा",
  // "Preview"
  previewText: "पूर्वसमीक्षा",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "पूर्वावलोकन",
  // "Edit"
  editText: "संपादित",
  // "Start"
  startSurveyText: "शुरू",
  // [Auto-translated] "Please leave a comment"
  commentText: "कृपया एक टिप्पणी छोड़ दो",
  // "Other (describe)"
  otherItemText: "दूसरा (वर्णन करें)",
  // [Auto-translated] "None"
  noneItemText: "कोई नहीं",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "जवाब देने से इनकार",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "नहीं मालूम",
  // "Select All"
  selectAllItemText: "सभी का चयन करें",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "सभी को अचयनित करें",
  // "Page {0} of {1}"
  progressText: "पृष्ठ {1} में से {0}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1} का {0}",
  // "{0} of {1}"
  panelDynamicProgressText: " दस्तावेज {1} के {0}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "पैनल {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{1} सवालों में से {0} के जवाब दिए",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "प्रश्न {0} / {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "सर्वेक्षण में कोई दृश्यमान पृष्ठ या प्रश्न नहीं है",
  // "Thank you for completing the survey"
  completingSurvey: "सर्वेक्षण को पूरा करने के लिए धन्यवाद",
  // "You have already completed this survey."
  completingSurveyBefore: " हमारे रिकॉर्ड बताते हैं कि आप पहले ही इस सर्वेक्षण को पूरा कर चुके हैं",
  // "Loading Survey..."
  loadingSurvey: "सर्वेक्षण खुल रहा है.…",
  // "Select..."
  placeholder: "चुनें",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "चुनना।।।",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "चुनना।।।",
  // "value"
  value: "मूल्य",
  // "Response required."
  requiredError: "कृपया प्रश्न का उत्तर दें",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "जारी रखने के लिए आपको हाँ का चयन करना होगा.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "मान गलत है।",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "मान में अज्ञात कुंजियाँ हैं: {0}।",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "कृपया कम से कम एक प्रश्न का उत्तर दें",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "कृपया सभी पंक्तियों में सवालों के जवाब दें",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "प्रत्येक पंक्ति का एक अद्वितीय मान होना चाहिए.",
  // "The value should be numeric."
  numericError: "मूल्य संख्यात्मक होना चाहिए",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "मान {0} से कम नहीं होना चाहिए",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "कृपया कोई मान दर्ज करें जो {0} के चरण आकार से मेल खाता हो.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "मान {0} से अधिक नहीं होना चाहिए",
  // [Auto-translated] "Invalid input"
  invalidInputError: "अमान्य इनपुट",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "संख्या की अनुमति नहीं है।",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "कृपया आवश्यक प्रारूप से मेल खाने के लिए मान को पूरा करें।",
  // "Please enter at least {0} character(s)."
  textMinLength: "कृपया कम से कम {0} वर्ण दर्ज करें",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "कृपया {0} से कम वर्ण दर्ज करें",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "कृपया {0} से अधिक और {1} से कम पात्रों में प्रवेश करें",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "कृपया कम से कम {0} पंक्तियों को भरें",
  // "Please select at least {0} option(s)."
  minSelectError: "कृपया कम से कम {0} विकल्प का चयन करें",
  // "Please select no more than {0} option(s)."
  maxSelectError: "कृपया {0} विकल्पों से अधिक नहीं चुनें",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' {1} से बराबर या अधिक और {2} से बराबर या कम होना चाहिए",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' {1} से बराबर या अधिक होना चाहिए",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' {1} से बराबर या कम होना चाहिए",
  // "Please enter a valid e-mail address."
  invalidEmail: "कृपया एक वैध ईमेल पता दर्ज करें",
  // "The expression: {0} should return 'true'."
  invalidExpression: "अभिव्यक्ति: {0} को ' सच ' लौटना चाहिए",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "अनुरोध लौटाया त्रुटि '{0}' . {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "अनुरोध ने खाली डेटा वापस कर दिया है ",
  // "The file size should not exceed {0}."
  exceedMaxSize: "फ़ाइल का आकार {0} से अधिक नहीं होना चाहिए  या फिर 'पाथ' प्रॉपर्टी गलत है",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "बाइट्स, केबी, एमबी, जीबी, टीबी",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "आपके द्वारा अपलोड की जा सकने वाली फ़ाइलों की अधिकतम संख्या {0} है।",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "फ़ाइलें अपलोड नहीं की जा सकती. कृपया 'onloadFiles' ईवेंट के लिए एक हैंडलर जोड़ें.",
  // "Response required: enter another value."
  otherRequiredError: "कृपया दूसरा मूल्य दर्ज करें",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "मान '{0}' उपलब्ध विकल्पों में से एक नहीं है।",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "आपकी फाइल अपलोड हो रही है। कृपया कई सेकंड इंतजार करें और फिर से प्रयास करें।",
  // "Loading..."
  loadingFile: "लोडिंग",
  // "Choose file(s)..."
  chooseFile: "फ़ाइल चुनें",
  // "No file selected"
  noFileChosen: "कोई फाइल नहीं चुनी गई",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "किसी फ़ाइल को यहाँ खींचें और छोड़ें या अपलोड करने के लिए फ़ाइल का चयन करने के लिए नीचे दिए गए बटन पर क्लिक करें।",
  // "Are you sure you want to delete this record?"
  confirmDelete: "क्या आप रिकॉर्ड हटाना चाहते हैं",
  // "This value should be unique."
  keyDuplicationError: "यह मान अनोखा होना चाहिए",
  // "Add Column"
  addColumn: "कॉलम जोड़ें",
  // "Add Row"
  addRow: "पंक्ति जोड़ें",
  // "Remove"
  removeRow: "हटाए",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "पंक्ति {0} ले जाएँ",
  // [Auto-translated] "There are no rows."
  noRowsText: "कोई पंक्तियाँ नहीं हैं.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "पंक्ति {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "नया जोड़ें",
  // "Remove"
  removePanel: "हटाए",
  // [Auto-translated] "Show Details"
  showDetails: "विवरण दिखाएँ",
  // [Auto-translated] "Hide Details"
  hideDetails: "विवरण छुपाएँ",
  // "item"
  choices_Item: "मद",
  // [Auto-translated] "Choice option"
  choices_Choice: "पसंद विकल्प",
  // "Column"
  matrix_column: "कॉलम",
  // "Row"
  matrix_row: "पंक्ति",
  // [Auto-translated] "text"
  multipletext_itemname: "टेक्स्ट",
  // "The results are being saved on the server..."
  savingData: "परिणाम सर्वर पर सेव हो रहे हैं",
  // "An error occurred and we could not save the results."
  savingDataError: "एक त्रुटि हुई और हम परिणामों को नहीं सेव कर सके",
  // "The results were saved successfully!"
  savingDataSuccess: "परिणाम सफलतापूर्वक सेव हो गए",
  // "Try again"
  saveAgainButton: "फिर कोशिश करो",
  // "min"
  timerMin: "मिनट",
  // "sec"
  timerSec: "सेकंड",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "आपने इस पृष्ठ पर {0} खर्च किए हैं और कुल {1}",
  // "You have spent {0} on this page."
  timerSpentPage: "आपने इस पृष्ठ पर {0} खर्च किया है",
  // "You have spent {0} in total."
  timerSpentSurvey: "आपने कुल {0} खर्च किया है",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "आपने इस पृष्ठ पर {1} की {0} और कुल {3} की {2} खर्च की है।",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "आपने इस पृष्ठ पर {1} का {0} खर्च किया है",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "आपने कुल {1} की {0} खर्च की है",
  // "Clear"
  clearCaption: "स्पष्ट",
  // [Auto-translated] "Select"
  selectCaption: "चुनना",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "यहां साइन करें",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "कोई हस्ताक्षर नहीं",
  // "Select File"
  chooseFileCaption: "फ़ाइल चुनें",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "फोटो ले लो",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "कैमरे का उपयोग करके फोटो लेने के लिए नीचे दिए गए बटन पर क्लिक करें।",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "कैमरे का उपयोग करके फ़ोटो अपलोड करने या फ़ोटो लेने के लिए किसी फ़ाइल को खींचें और छोड़ें या चुनें.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "फ़ाइल बदलें",
  // "Remove this file"
  removeFileCaption: "इस फाइल को निकालें",
  // "Yes"
  booleanCheckedLabel: "हाँ",
  // "No"
  booleanUncheckedLabel: "नहीं",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "क्या आप सुनिश्चित हैं कि आप इस फ़ाइल को हटाना चाहते हैं: {0}",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "क्या आप सुनिश्चित हैं कि आप सभी फ़ाइलों को हटाना चाहते हैं",
  // "Question Title"
  questionTitlePatternText: "प्रश्न का शीर्षक",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "रद्द करना",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "लागू करना",
  // [Auto-translated] "Close"
  popupCloseButtonText: "घुटनभरा",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "खोज करने के लिए टाइप करें...",
  // [Auto-translated] "No data to display"
  emptyMessage: "प्रदर्शित करने के लिए कोई डेटा नहीं",
  // [Auto-translated] "Loading..."
  loadingPage: "लोड।।।",
  // [Auto-translated] "Loading..."
  loadingData: "लोड।।।",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "अभी तक कोई प्रविष्टि नहीं।\nनई प्रविष्टि जोड़ने के लिए नीचे दिए गए बटन पर क्लिक करें.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "कोई प्रविष्टि नहीं",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "नया पैनल",
  // [Auto-translated] "More"
  more: "अधिक",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "ठीक है",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "रैंकिंग के लिए सभी विकल्पों का चयन किया जाता है",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "विकल्पों को रैंक करने के लिए यहां खींचें",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "{0} के लिए रैंक",
  // [Auto-translated] "OK"
  ok: "ठीक है",
  // [Auto-translated] "Cancel"
  cancel: "रद्द करना",
  // "Create \"{0}\" item..."
  createCustomItem: "\"{0}\" आइटम बनाएँ...",
  // [Auto-translated] "Table of contents"
  toc: "विषय-सूची",
  // [Auto-translated] "Progress bar"
  progressbar: "प्रगति पट्टी",
  // [Auto-translated] "Page {0}"
  progressbarPage: "पेज {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "खाली",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "खाली नहीं",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "बराबर",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "बराबर नहीं है",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "शामिल है",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "इसमें शामिल नहीं है",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "कोई भी",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "इनमें से कोई भी नहीं",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "सभी",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "से भी बड़ा",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "से कम",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "से बड़ा या बराबर",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "से कम या बराबर",
  // [Auto-translated] "All Filters"
  filterAllFilters: "सभी फ़िल्टर",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "सभी फिल्टर्स: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "फिल्टर्स",
  // [Auto-translated] "Search"
  filterSearchLabel: "खोजें",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "{0} के अनुसार खोजें",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} या {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, या {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "और दिखाएं",
  // [Auto-translated] "Show Less"
  filterShowLess: "कम दिखाएं",
  // [Auto-translated] "Clear All"
  filterClearAll: "सभी साफ़ करें",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "क्लियर {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "फ़िल्टर प्रीसेट्स",
  // [Auto-translated] "Save as..."
  filterSaveAs: "सेव करें...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "सेव करें",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "\"{0}\" जोड़ें...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "फ़िल्टर प्रीसेट्स",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0} आइटम दिखाएं",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "1 आइटम दिखाएं",
  // [Auto-translated] "Show results"
  filterShowResults: "परिणाम दिखाएं",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "नया फ़िल्टर प्रीसेट",
  // [Auto-translated] "Preset name"
  filterPresetName: "पूर्वनिर्धारित नाम",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "फ़िल्टर करने के लिए फ़ील्ड",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "फ़िल्टर अभिव्यक्ति",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "एक पूर्वनिर्धारित नाम दर्ज करें।",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "इस नाम वाला एक प्रीसेट पहले से मौजूद है।",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "फ़िल्टर करने के लिए कम से कम एक फ़ील्ड चुनें।",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "प्रत्येक चयनित फ़ील्ड के लिए कम से कम एक मान चुनें।",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "एक अभिव्यक्ति दर्ज करें।",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "यह अभिव्यक्ति मान्य नहीं है।",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "एक अभिव्यक्ति का उपयोग करें",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "फ़ील्ड्स चुनें",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "यहाँ एक अभिव्यक्ति टाइप करें...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Edit Filter प्रीसेट",
  // [Auto-translated] "Delete"
  filterDeletePreset: "हटाएं",
  // [Auto-translated] "Add New..."
  filterAddPreset: "नया जोड़ें...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "संपादित किया गया...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} अभिव्यक्ति",
  // [Auto-translated] "Edit..."
  filterEditExpression: "संपादन...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "फ़िल्टर और प्रीसेट्स में खोजें",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "कुछ नहीं मिला, अलग-अलग कीवर्ड्स आज़माएं",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "AI के साथ एक फ़िल्टर जनरेट करें",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "AI के साथ प्रीसेट संपादित करें",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "जिस फ़िल्टर को आप चाहते हैं, उसका वर्णन करें...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "फ़िल्टर जनरेट करें",
  // [Auto-translated] "Edit"
  filterAiEdit: "संपादन",
  // [Auto-translated] "Generating..."
  filterAiCreating: "उत्पन्न कर रहा है...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "संपादन...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "एआई फिल्टर नहीं बना सका। फिर से कोशिश करो।",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "एआई इस विवरण को फ़िल्टर नहीं कर सका।",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "चुनने के लिए",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "टॉगल करने के लिए",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "नेविगेट करने के लिए",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "जारी रखने के लिए",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "प्रस्तुत करने के लिए",
  // [Auto-translated] "or"
  keyboardHintOrText: "या",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "एक नई लाइन के लिए",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "अगले विकल्प के लिए",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "स्थानांतरित करने के लिए",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "खोलने के लिए",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "बंद करने के लिए",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "साहसिक रूप से",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "इटैलिक के लिए",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "रेखांकित करने के लिए",
  // [Auto-translated] "Formatting"
  richTextToolbar: "फॉर्मेटिंग",
  // [Auto-translated] "Bold"
  richTextBold: "बोल्ड",
  // [Auto-translated] "Italic"
  richTextItalic: "तिरछा",
  // [Auto-translated] "Underline"
  richTextUnderline: "रेखांकित करें",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "स्ट्राइकथ्रू",
  // [Auto-translated] "Link"
  richTextLink: "लिंक",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "बुलेटेड सूची",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "क्रमांकित सूची",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "स्पष्ट स्वरूपण",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "लिंक शीर्षक",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "लिंक हटाएँ",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "लिंक कॉपी करें",
  // [Auto-translated] "Edit link"
  richTextEditLink: "लिंक संपादित करें",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https://, या mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "http://, https://, या mailto से शुरू होने वाला लिंक दर्ज करें:"
};

setupLocale({ localeCode: "hi", strings: hindiStrings, nativeName: "हिन्दी", englishName: "Hindi" });