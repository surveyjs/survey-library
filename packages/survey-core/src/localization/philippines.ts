import { setupLocale } from "survey-core";

export var philippinesStrings = {
  // "Previous"
  pagePrevText: "Nakaraang",
  // "Next"
  pageNextText: "Susunod",
  // [Auto-translated] "First"
  pageFirstText: "Una",
  // [Auto-translated] "Last"
  pageLastText: "Huli",
  // [Auto-translated] "of {0}"
  pagerTotalText: "ng {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Piliin ang Pahina",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ayusin ayon sa {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Mataas - Mababa",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Mababa - Mataas",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alpabeto, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alpabeto, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Pinakabago muna",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Pinakamatanda muna",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Inayos ayon sa {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, tapos {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ayusin ayon sa",
  // [Auto-translated] "Default"
  sortDefaultText: "Default",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sort field",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ayusin ang pagkakasunod-sunod",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Magdagdag ng antas ng pag-aayos",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Alisin ang sort level {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sort field {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ayusin ang pagkakasunod-sunod {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Ipakita ang lahat ng antas ng sort",
  // [Auto-translated] "Add New"
  sortAddNewText: "Magdagdag ng Bago",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Ilipat ang sort level {0}",
  // "Complete"
  completeText: "Kumpleto",
  // "Preview"
  previewText: "Silipin",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Preview",
  // "Edit"
  editText: "I-edit",
  // "Start"
  startSurveyText: "Magsimula",
  // [Auto-translated] "Please leave a comment"
  commentText: "Mangyaring mag-iwan ng komento",
  // "Other (describe)"
  otherItemText: "Iba pa (ilarawan)",
  // "None"
  noneItemText: "wala",
  // "Refuse to answer"
  refuseItemText: "Tumangging sumagot",
  // "Don't know"
  dontKnowItemText: "hindi ko alam",
  // "Select All"
  selectAllItemText: "Piliin lahat",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Alisin ang pagpili ng lahat",
  // "Page {0} of {1}"
  progressText: "Pahina {0} ng {1}",
  // "{0} of {1}"
  indexText: "{0} ng {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} ng {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Sinagot ang {0}/{1} mga tanong",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Tanong {0} ng {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Ang survey ay hindi naglalaman ng anumang nakikitang elemento.",
  // "Thank you for completing the survey"
  completingSurvey: "Salamat sa pagkumpleto ng survey",
  // "You have already completed this survey."
  completingSurveyBefore: "Nakumpleto mo na ang survey na ito.",
  // "Loading Survey..."
  loadingSurvey: "Nilo-load ang Survey...",
  // "Select..."
  placeholder: "Pumili...",
  // "Select..."
  ratingOptionsCaption: "Pumili...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Pumili ...",
  // "value"
  value: "halaga",
  // "Response required."
  requiredError: "Kinakailangan ang tugon.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Kailangan mong piliin ang Yes upang magpatuloy.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Mali ang halaga.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Ang halaga ay naglalaman ng mga hindi kilalang susi: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Kinakailangan ang tugon: sagutin ang kahit isang tanong.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Kinakailangan ang tugon: sagutin ang mga tanong sa lahat ng row.",
  // "Each row must have a unique value."
  eachRowUniqueError: "Ang bawat hilera ay dapat may natatanging halaga.",
  // "The value should be numeric."
  numericError: "Ang halaga ay dapat na numero.",
  // "The value should not be less than {0}"
  minError: "Ang halaga ay hindi dapat mas mababa sa {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Mangyaring magpasok ng isang halaga na tumutugma sa laki ng hakbang ng {0}.",
  // "The value should not be greater than {0}"
  maxError: "Ang halaga ay hindi dapat mas malaki sa {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Hindi wastong input",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Bawal ang mga numero.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Mangyaring kumpletuhin ang halaga upang tumugma sa kinakailangang format.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Mangyaring magpasok ng hindi bababa sa {0} (mga) character.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Mangyaring magpasok ng hindi hihigit sa {0} (mga) character.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Mangyaring magpasok ng hindi bababa sa {0} at hindi hihigit sa {1} (na) character.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Mangyaring punan ang hindi bababa sa {0} (na) hilera.",
  // "Please select at least {0} option(s)."
  minSelectError: "Mangyaring pumili ng hindi bababa sa {0} (mga) opsyon.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Mangyaring pumili ng hindi hihigit sa {0} (mga) opsyon.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Ang '{0}' ay dapat na hindi bababa sa {1} at hindi hihigit sa {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Ang '{0}' ay dapat na hindi bababa sa {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Ang '{0}' ay dapat na hindi hihigit sa {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Mangyaring magpasok ng wastong e-mail address.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Ang expression na: {0} ay dapat magbalik ng 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Ang kahilingan ay nagbalik ng error na '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Ang kahilingan ay nagbalik ng walang laman na data o ang 'path' property ay hindi tama",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Ang laki ng file ay hindi dapat lumampas sa {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Mga byte, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Ang maximum na bilang ng mga file na maaari mong i-upload ay {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Hindi ma-upload ang mga file. Mangyaring magdagdag ng handler para sa kaganapang 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Kinakailangan ang tugon: maglagay ng isa pang halaga.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Ang halagang '{0}' ay hindi kabilang sa mga available na pagpipilian.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Ina-upload ang iyong file. Mangyaring maghintay ng ilang segundo at subukang muli.",
  // "Loading..."
  loadingFile: "Naglo-load...",
  // "Choose file(s)..."
  chooseFile: "Pumili ng (mga) file...",
  // "No file selected"
  noFileChosen: "Walang napiling file",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "I-drag at i-drop ang isang file dito o i-click ang button sa ibaba upang pumili ng file na ia-upload.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Sigurado ka bang gusto mong tanggalin ang talang ito?",
  // "This value should be unique."
  keyDuplicationError: "Ang halagang ito ay dapat na natatangi.",
  // "Add Column"
  addColumn: "Magdagdag ng Column",
  // "Add Row"
  addRow: "Magdagdag ng hilera",
  // "Remove"
  removeRow: "Alisin",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Ilipat ang row {0}",
  // "There are no rows."
  noRowsText: "Walang mga hilera.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Hilera {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Magdagdag ng bago",
  // "Remove"
  removePanel: "Alisin",
  // "Show Details"
  showDetails: "Ipakita ang mga detalye",
  // "Hide Details"
  hideDetails: "Itago ang Mga Detalye",
  // "item"
  choices_Item: "aytem",
  // [Auto-translated] "Choice option"
  choices_Choice: "Pagpipilian sa pagpipilian",
  // "Column"
  matrix_column: "Kolum",
  // "Row"
  matrix_row: "hilera",
  // [Auto-translated] "text"
  multipletext_itemname: "Text",
  // "The results are being saved on the server..."
  savingData: "Ang mga resulta ay sini-save sa server...",
  // "An error occurred and we could not save the results."
  savingDataError: "May naganap na error at hindi namin mai-save ang mga resulta.",
  // "The results were saved successfully!"
  savingDataSuccess: "Matagumpay na na-save ang mga resulta!",
  // "Try again"
  saveAgainButton: "Subukan muli",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "Sec",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Gumastos ka ng {0} sa pahinang ito at {1} sa kabuuan.",
  // "You have spent {0} on this page."
  timerSpentPage: "Gumastos ka ng {0} sa pahinang ito.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Gumastos ka ng {0} sa kabuuan.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Gumastos ka ng {0} ng {1} sa pahinang ito at {2} ng {3} sa kabuuan.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Gumastos ka ng {0} sa {1} sa pahinang ito.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Gumastos ka ng {0} sa {1} sa kabuuan.",
  // "Clear"
  clearCaption: "Maaliwalas",
  // [Auto-translated] "Select"
  selectCaption: "Piliin",
  // "Sign here"
  signaturePlaceHolder: "Pumirma dito",
  // "No signature"
  signaturePlaceHolderReadOnly: "Walang pirma",
  // "Select File"
  chooseFileCaption: "Piliin ang File",
  // "Take Photo"
  takePhotoCaption: "Kunan ng litrato",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "I-click ang button sa ibaba para kumuha ng larawan gamit ang camera.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "I-drag at i-drop o pumili ng file na ia-upload o kumuha ng larawan gamit ang camera.",
  // "Replace file"
  replaceFileCaption: "Palitan ang file",
  // "Remove this file"
  removeFileCaption: "Alisin ang file na ito",
  // "Yes"
  booleanCheckedLabel: "Oo",
  // "No"
  booleanUncheckedLabel: "Hindi",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Sigurado ka bang gusto mong alisin ang file na ito: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Sigurado ka bang gusto mong alisin ang lahat ng file?",
  // "Question Title"
  questionTitlePatternText: "Pamagat ng Tanong",
  // "Cancel"
  modalCancelButtonText: "Kanselahin",
  // "Apply"
  modalApplyButtonText: "Mag-apply",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Isara",
  // "Type to search..."
  filterStringPlaceholder: "I-type para maghanap...",
  // "No data to display"
  emptyMessage: "walang maipakitang datos",
  // [Auto-translated] "Loading..."
  loadingPage: "Naglo-load...",
  // [Auto-translated] "Loading..."
  loadingData: "Naglo-load...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Wala pang entry.\nI-click ang button sa ibaba para magdagdag ng bagong entry.",
  // "No entries"
  noEntriesReadonlyText: "Walang entry",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Bagong Panel",
  // "More"
  more: "Higit pa",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Ang lahat ng mga pagpipilian ay pinili para sa pagraranggo",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "I-drag ang mga pagpipilian dito upang i-rank ang mga ito",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ranggo para sa {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // "Cancel"
  cancel: "Kanselahin",
  // "Create \"{0}\" item..."
  createCustomItem: "Lumikha ng \"{0}\" na item ...",
  // [Auto-translated] "Table of contents"
  toc: "Talaan ng mga nilalaman",
  // [Auto-translated] "Progress bar"
  progressbar: "Email Address *",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Pahina {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Walang laman",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Hindi walang laman",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Katumbas",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Hindi katumbas",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Naglalaman",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Hindi naglalaman",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Alinman sa",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Wala sa",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Lahat ng",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Higit pa sa",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mas mababa sa",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Mas malaki o katumbas ng",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mas mababa o katumbas ng",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Lahat ng Filter",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Lahat ng Filter: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Mga Filter",
  // [Auto-translated] "Search"
  filterSearchLabel: "Maghanap",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Maghanap ayon sa {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} o {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, o {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Ipakita Pa",
  // [Auto-translated] "Show Less"
  filterShowLess: "Ipakita ang Mas Kaunti",
  // [Auto-translated] "Clear All"
  filterClearAll: "Linisin Lahat",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Linisin ang {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filter Presets",
  // [Auto-translated] "Save as..."
  filterSaveAs: "I-save bilang...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "I-save",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Idagdag ang \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filter Presets",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Ipakita ang mga {0} item",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Ipakita ang 1 item",
  // [Auto-translated] "Show results"
  filterShowResults: "Ipakita ang mga resulta",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Bagong Filter Preset",
  // [Auto-translated] "Preset name"
  filterPresetName: "Pangalan ng preset",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Mga patlang na i-filter",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "I-filter ang ekspresyon",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Ilagay ang isang preset na pangalan.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "May preset na may ganitong pangalan na.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Pumili ng hindi bababa sa isang field para i-filter.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Pumili ng hindi bababa sa isang halaga para sa bawat napiling field.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Ipasok ang isang ekspresyon.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Hindi wasto ang ekspresyon.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Gumamit ng Ekspresyon",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Piliin ang mga Field",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Mag-type ng ekspresyon dito...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "I-edit ang Filter Preset",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Tanggalin",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Magdagdag ng Bagong...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "I-edit ang napili...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Pagpapahayag",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Maghanap sa mga filter at preset",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Walang nahanap, subukan ang iba't ibang keywords",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Gumawa ng filter gamit ang AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "I-edit ang preset gamit ang AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Ilarawan ang filter na gusto mo...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Gumawa ng Filter",
  // [Auto-translated] "Edit"
  filterAiEdit: "I-edit",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Pagbuo...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Editing...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Hindi makagawa ng filter ang AI. Subukan mo ulit.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Hindi makagawa ang AI ng filter na ganito ang paglalarawan.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "pumili",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "i-toggle",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "mag-navigate",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "magpatuloy",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "isumite",
  // [Auto-translated] "or"
  keyboardHintOrText: "o",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "para sa bagong linya",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "sa susunod na opsyon",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "lumipat",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "buksan",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "isara",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "para sa matapang",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "para sa italics",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "para sa underline",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Pag-format",
  // [Auto-translated] "Bold"
  richTextBold: "Matapang",
  // [Auto-translated] "Italic"
  richTextItalic: "Italiko",
  // [Auto-translated] "Underline"
  richTextUnderline: "I-underline",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Listahan ng mga bullet",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Listahan ng mga numero",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Linisin ang format",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Pamagat ng link",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Tanggalin ang link",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopyahin ang link",
  // [Auto-translated] "Edit link"
  richTextEditLink: "I-edit ang link",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https://, o mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Ilagay ang link na nagsisimula sa http://, https://, o mailto:"
};

// Uncomment the lines below if you create a custom dictionary.
// Replace "en" with a custom locale code (for example, "fr" or "de"),
// Replace `englishStrings` with the name of the variable that contains the custom dictionary.
setupLocale({ localeCode: "fil", strings: philippinesStrings, nativeName: "filipino", englishName: "Filipino" });