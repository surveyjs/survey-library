import { setupLocale } from "survey-core";

export var swahiliStrings = {
  // "Previous"
  pagePrevText: "Iliyotangulia",
  // "Next"
  pageNextText: "Ifuatayo",
  // [Auto-translated] "First"
  pageFirstText: "Kwanza",
  // [Auto-translated] "Last"
  pageLastText: "Mwisho",
  // [Auto-translated] "of {0}"
  pagerTotalText: "ya {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Chagua Ukurasa",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Panga kwa {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Juu - Chini",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Chini - Juu",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabeti, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabeti, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Mpya kwanza",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Mzee kwanza",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Imepangwa na {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, kisha kwa {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Panga kwa",
  // [Auto-translated] "Default"
  sortDefaultText: "Chaguo-msingi",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Panga shamba",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Panga mpangilio",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Ongeza kiwango cha kupanga",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Ondoa kiwango cha {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Panga uwanja {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Panga agizo {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Onyesha viwango vyote vya aina",
  // [Auto-translated] "Add New"
  sortAddNewText: "Ongeza mpya",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Sogeza kiwango cha aina {0}",
  // "Complete"
  completeText: "Kamili",
  // "Preview"
  previewText: "Hakiki",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Muhtasari",
  // "Edit"
  editText: "Hariri",
  // "Start"
  startSurveyText: "Anza",
  // [Auto-translated] "Please leave a comment"
  commentText: "Tafadhali acha maoni",
  // "Other (describe)"
  otherItemText: "Nyingine (eleza)",
  // "None"
  noneItemText: "Hakuna",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Kukataa kujibu",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Sijui",
  // "Select All"
  selectAllItemText: "Chagua Zote",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Delete All",
  // "Page {0} of {1}"
  progressText: "Ukurasa {0} wa {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} ya {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Rekodi {0} ya {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Yaliyojibiwa {0}/{1} maswali",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Swali {0} la {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Hakuna ukurasa unaoonekana au swali katika utafiti.",
  // "Thank you for completing the survey"
  completingSurvey: "Asanti kwa kukamilisha utafiti!",
  // "You have already completed this survey."
  completingSurveyBefore: "Recodi zetu zinatuonyesha tayari umekamilisha utafiti.",
  // "Loading Survey..."
  loadingSurvey: "Tunaandaa utafiti...",
  // "Select..."
  placeholder: "Chagua...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Teua...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Teua...",
  // "value"
  value: "thamani",
  // "Response required."
  requiredError: "Tafadhali jibu hili swali.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Lazima uchague Ndiyo ili kuendelea.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Thamani sio sahihi.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Thamani ina funguo zisizojulikana: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Tafadhali jibu swali angalau moja.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Tafadhali jibu maswali katika safu zote.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Kila safu lazima iwe na thamani ya kipekee.",
  // "The value should be numeric."
  numericError: "Thamani inapaswa kuwa ya nambari.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Thamani haipaswi kuwa chini ya {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Tafadhali ingiza thamani inayolingana na saizi ya hatua ya {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Thamani haipaswi kuwa kubwa kuliko {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Ingizo batili",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Hesabu haziruhusiwi.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Tafadhali kamilisha thamani ili kuendana na umbizo linalohitajika.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Tafadhali ingiza angalau{0} husika.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Tafadhali ingiza isiozidi {0} husika.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Tafadhali ingiza kiwango zaidi ya {0} na kisichopungua {1} husika.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Tafadhali jaza isiopungua {0} safu.",
  // "Please select at least {0} option(s)."
  minSelectError: "Tafadhali chagua angalau {0} lahaja.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Tafadhali changua isiozidi {0} lahaja.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: " '{0}' inapaswa kuwa sawa au zaidi ya {1} na sawa au chini ya {2}",
  // "The '{0}' should be at least {1}"
  numericMin: " '{0}'inapaswa kuwa sawa au zaidi ya {1}",
  // "The '{0}' should be at most {1}"
  numericMax: " '{0}'inapaswa kuwa sawa au chini ya {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Tafadhali ingiza anwani halali ya barua-pepe.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Usemi:{0} inapaswa kurudi 'kweli'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Ombi lina kosa '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Ombi lilirudisha data tupu au the 'path' mali ya njia sio sahihi",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Saizi ya faili haipaswi kuzidi {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Idadi ya juu ya faili unazoweza kupakia ni {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Faili haziwezi kupakiwa. Tafadhali ongeza kishiko kwa tukio la 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Tafadhali ingiza thamani nyingine.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Thamani '{0}' sio moja wapo ya chaguo zinazopatikana.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Faili yako inapakia.Tafadhali subiri sekunde kadhaa na ujaribu tena.",
  // "Loading..."
  loadingFile: "Inapakia...",
  // "Choose file(s)..."
  chooseFile: "Chagua faili...",
  // "No file selected"
  noFileChosen: "Hujachagua faili",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Buruta na udondoshe faili hapa au bonyeza kitufe kilicho hapa chini ili kuchagua faili ya kupakia.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Je! Unataka kufuta rekodi?",
  // "This value should be unique."
  keyDuplicationError: "Thamani hii inapaswa kuwa ya kipekee.",
  // "Add Column"
  addColumn: "Ongeza Kolamu",
  // "Add Row"
  addRow: "Ongeza safu",
  // "Remove"
  removeRow: "Toa",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Sogeza safu {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Hakuna safu.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Safu {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Ongeza mpya",
  // "Remove"
  removePanel: "Toa",
  // [Auto-translated] "Show Details"
  showDetails: "Onyesha Maelezo",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ficha Maelezo",
  // "item"
  choices_Item: "kitu",
  // [Auto-translated] "Choice option"
  choices_Choice: "Chaguo la uchaguzi",
  // "Column"
  matrix_column: "Kolamu",
  // "Row"
  matrix_row: "Safu",
  // [Auto-translated] "text"
  multipletext_itemname: "Ujumbe",
  // "The results are being saved on the server..."
  savingData: "Matokeo yamehifadhiwa kwa seva...",
  // "An error occurred and we could not save the results."
  savingDataError: "Kosa limetokea na hatukuweza kuhifadhi matokeo.",
  // "The results were saved successfully!"
  savingDataSuccess: "Matokeo yamehifadhiwa!",
  // "Try again"
  saveAgainButton: "Jaribu tena",
  // "min"
  timerMin: "dakika",
  // "sec"
  timerSec: "sekunde",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Umetumia {0} kwenye ukurasa huu na {1} kwa jumla.",
  // "You have spent {0} on this page."
  timerSpentPage: "Umetumia {0} kwenye ukurasa huu.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Umetumia {0} kwa jumla.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Umetumia {0} ya {1} kwenye ukurasa huu {2} wa {3} kwa jumla.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Umetumia {0} ya {1} kwenye ukurasa huu.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Umetumia {0} ya {1} kwa jumla.",
  // "Clear"
  clearCaption: "Ondoa",
  // [Auto-translated] "Select"
  selectCaption: "Teua",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Ingia hapa",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Hakuna saini",
  // "Select File"
  chooseFileCaption: "Chagua faili",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Chukua Picha",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Bonyeza kitufe hapa chini ili kupiga picha kwa kutumia kamera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Drag na kuacha au kuchagua faili kupakia au kuchukua picha kwa kutumia kamera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Badilisha faili",
  // "Remove this file"
  removeFileCaption: "Ondoa faili",
  // "Yes"
  booleanCheckedLabel: "Ndio",
  // "No"
  booleanUncheckedLabel: "Hapana",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Je! Una uhakika kuwa unataka kuondoa faili hii: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Je! Una uhakika kuwa unataka kuondoa faili zote?",
  // "Question Title"
  questionTitlePatternText: "Kichwa cha Swali",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Katisha",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Tekeleza",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Funga",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Andika ili kutafuta...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Hakuna data ya kuonyesha",
  // [Auto-translated] "Loading..."
  loadingPage: "Kupakia...",
  // [Auto-translated] "Loading..."
  loadingData: "Kupakia...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Bado hakuna maingizo makubwa.\nBofya kitufe kilicho hapa chini ili kuongeza ingizo jipya.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Hakuna maingizo",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Jopo Jipya",
  // [Auto-translated] "More"
  more: "Zaidi",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "Sawa kabisa",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Chaguo zote huchaguliwa kwa cheo",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Buruta chaguzi hapa ili kuziorodhesha",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Cheo kwa {0}",
  // [Auto-translated] "OK"
  ok: "Sawa kabisa",
  // [Auto-translated] "Cancel"
  cancel: "Katisha",
  // "Create \"{0}\" item..."
  createCustomItem: "Unda kipengee cha \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Jedwali la yaliyomo",
  // [Auto-translated] "Progress bar"
  progressbar: "Upau wa maendeleo",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Ukurasa {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tupu",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Sio tupu",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Sawa",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Sio sawa na",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Inajumuisha",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Haijumuishi",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Yoyote ya",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Hakuna hata moja",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Yote ya",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Zaidi ya",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Chini ya",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Zaidi ya au sawa na",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Chini au sawa na",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Vichujio Vyote",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Vichujio Vyote: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Vichujio",
  // [Auto-translated] "Search"
  filterSearchLabel: "Tafuta",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Tafuta kwa {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} au {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, au {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Onyesha Zaidi",
  // [Auto-translated] "Show Less"
  filterShowLess: "Onyesha Kidogo",
  // [Auto-translated] "Clear All"
  filterClearAll: "Futa Yote",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Wazi {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Mipangilio ya Kichujio",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Hifadhi kama...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Hifadhi",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Ongeza \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Mipangilio ya Kichujio",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Onyesha vitu {0}",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Onyesha kipengee 1",
  // [Auto-translated] "Show results"
  filterShowResults: "Onyesha matokeo",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Mpangilio Mpya wa Kichujio",
  // [Auto-translated] "Preset name"
  filterPresetName: "Jina la awali",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Sehemu za kuchuja kwa",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Kichujio cha maelezo",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Weka jina lililowekwa awali.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Tayari kuna preset yenye jina hili.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Chagua angalau sehemu moja ya kuchuja.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Chagua angalau thamani moja kwa kila sehemu iliyochaguliwa.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Ingiza usemi.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Usemi huo si halali.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Tumia Usemi",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Chagua Sehemu",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Andika usemi hapa...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Hariri Mpangilio wa Kichujio",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Futa",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Ongeza Mpya...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Hariri imechaguliwa...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Maonyesho",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Hariri...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Tafuta katika vichujio na mipangilio ya awali",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Hakuna kilichopatikana, jaribu maneno tofauti",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Tengeneza kichujio kwa kutumia AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Hariri mpangilio wa awali kwa kutumia AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Eleza kichujio unachotaka...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Tengeneza Kichujio",
  // [Auto-translated] "Edit"
  filterAiEdit: "Hariri",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Kuzalisha...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Kuhariri...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI haikuweza kutengeneza kichujio. Jaribu tena.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI haikuweza kutengeneza kichujio cha maelezo haya.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "Kuchagua",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "kugeuza",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "kuvinjari",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Kuendelea",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "Kuwasilisha",
  // [Auto-translated] "or"
  keyboardHintOrText: "au",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "kwa mstari mpya",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "kwa chaguo linalofuata",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "kusonga",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "kufungua",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "kufunga",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "kwa herufi nzito",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "kwa herufi za mduara",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "kwa mstari wa chini",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Uundaji",
  // [Auto-translated] "Bold"
  richTextBold: "Jasiri",
  // [Auto-translated] "Italic"
  richTextItalic: "Italiki",
  // [Auto-translated] "Underline"
  richTextUnderline: "Mstari chini",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Kiungo",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Orodha yenye vidokezo",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Orodha yenye nambari",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Muundo wazi",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Kichwa cha kiungo",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Ondoa kiungo",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Nakili kiungo",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Hariri kiungo",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https://, au barua pepe:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Ingiza kiungo kinachoanza na http://, https://, au mailto:"
};

setupLocale({ localeCode: "sw", strings: swahiliStrings, nativeName: "swahili", englishName: "Swahili" });