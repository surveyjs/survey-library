import { setupLocale } from "survey-core";

export var welshSurveyStrings = {
  // "Previous"
  pagePrevText: "Blaenorol",
  // "Next"
  pageNextText: "Nesaf",
  // [Auto-translated] "First"
  pageFirstText: "Cyntaf",
  // [Auto-translated] "Last"
  pageLastText: "Olaf",
  // [Auto-translated] "of {0}"
  pagerTotalText: "o {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Dewis Tudalen",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Trefnu yn ôl {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Uchel - Isel",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Isel - Uchel",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Wyddor, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Wyddor, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Y mwyaf newydd yn gyntaf",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Yr hynaf yn gyntaf",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Trefnwyd yn ôl {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, yna erbyn {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Trefnu yn ôl",
  // [Auto-translated] "Default"
  sortDefaultText: "Rhagosodiad",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Maes didoli",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Trefn ddidoli",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Ychwanegu lefel didoli",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Gwaredu {0} lefel didoli",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Trefnu {0} maes",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Trefn ddidoli {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Dangos pob lefel trefnu",
  // [Auto-translated] "Add New"
  sortAddNewText: "Ychwanegu Newydd",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Symud lefel trefn {0}",
  // "Complete"
  completeText: "Cwblhau",
  // "Preview"
  previewText: "Rhagolwg",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Rhagolwg",
  // "Edit"
  editText: "Golygu",
  // "Start"
  startSurveyText: "Dechrau",
  // [Auto-translated] "Please leave a comment"
  commentText: "Gadewch sylw os gwelwch yn dda",
  // "Other (describe)"
  otherItemText: "Arall (disgrifiwch)",
  // "None"
  noneItemText: "Dim",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Gwrthod ateb",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Ddim yn gwybod",
  // "Select All"
  selectAllItemText: "Dewis y Cyfan ",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Dad-ddethol yr holl",
  // "Page {0} of {1}"
  progressText: "Tudalen {0} o {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} o {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Cofnod {0} o {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Wedi ateb {0}/{1} cwestiwn",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Cwestiwn {0} o {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Does dim modd gweld tudalen na chwestiwn yn yr arolwg.",
  // "Thank you for completing the survey"
  completingSurvey: "Diolch am lenwi’r holiadur!",
  // "You have already completed this survey."
  completingSurveyBefore: "Rydych chi wedi llenwi’r arolwg hwn yn barod yn ôl ein cofnodion.",
  // "Loading Survey..."
  loadingSurvey: "Wrthi’n Llwytho’r Arolwg...",
  // "Select..."
  placeholder: "Dewiswch...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Dewis...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Dewis...",
  // "value"
  value: "gwerth",
  // "Response required."
  requiredError: "Atebwch y cwestiwn.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Rhaid i chi ddewis Ydw i barhau.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Mae'r gwerth yn anghywir.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Mae'r gwerth yn cynnwys allweddi anhysbys: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Atebwch o leiaf un cwestiwn.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Atebwch y cwestiynau ym mhob rhes.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Rhaid i bob rhes fod â gwerth unigryw.",
  // "The value should be numeric."
  numericError: "Dylai’r gwerth fod yn rhif.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Ni ddylai'r gwerth fod yn llai na {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Rhowch werth sy'n cyfateb i faint cam {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Ni ddylai'r gwerth fod yn fwy na {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Mewnbwn annilys",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Ni chaniateir rhifau.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Cwblhewch y gwerth er mwyn cydweddu â'r ffurf gofynnol.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Rhowch o leiaf {0} nod.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Rhowch lai na {0} nod.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Rhowch o leiaf {0} nod ond dim mwy na {1}.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Llenwch o leiaf {0} rhes.",
  // "Please select at least {0} option(s)."
  minSelectError: "Dewiswch o leiaf {0} amrywiolyn.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Peidiwch â dewis mwy na {0} amrywiolyn.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Dylai’r '{0}' fod yr un fath â {1} neu’n fwy, a’r fath â {2} neu’n llai",
  // "The '{0}' should be at least {1}"
  numericMin: "Dylai’r '{0}' fod yr un fath â {1} neu’n fwy",
  // "The '{0}' should be at most {1}"
  numericMax: "Dylai’r '{0}' fod yr un fath â {1} neu’n llai",
  // "Please enter a valid e-mail address."
  invalidEmail: "Rhowch gyfeiriad e-bost dilys.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Dylai’r mynegiad {0} arwain at 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Roedd y cais wedi arwain at y gwall '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Roedd y cais wedi arwain at ddata gwag neu mae priodwedd y ‘path’ yn anghywir ",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Ddylai’r ffeil ddim bod yn fwy na {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Beitiau, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Uchafswm y ffeiliau y gallwch eu llwytho i fyny yw {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Ni ellir llwytho ffeiliau i fyny. Ychwanegwch handler ar gyfer y digwyddiad 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Rhowch y gwerth arall.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Nid yw'r gwerth '{0}' yn un o'r dewisiadau sydd ar gael.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Mae eich ffeil wrthi’n llwytho i fyny. Arhoswch ychydig o eiliadau a rhoi cynnig arall arni.",
  // "Loading..."
  loadingFile: "Wrthi’n llwytho...",
  // "Choose file(s)..."
  chooseFile: "Dewiswch ffeil(iau)...",
  // "No file selected"
  noFileChosen: "Heb ddewis ffeil ",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Llusgwch a gollwng ffeil yma neu cliciwch ar y botwm isod i ddewis ffeil i'w llwytho i fyny.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Ydych chi am ddileu’r cofnod?",
  // "This value should be unique."
  keyDuplicationError: "Dylai’r gwerth hwn fod yn unigryw.",
  // "Add Column"
  addColumn: "Ychwanegu colofn ",
  // "Add Row"
  addRow: "Ychwanegu rhes",
  // "Remove"
  removeRow: "Tynnu",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Symud {0} rhes",
  // [Auto-translated] "There are no rows."
  noRowsText: "Nid oes unrhyw ffraeau.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Rhes {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Ychwanegu o’r newydd",
  // "Remove"
  removePanel: "Tynnu",
  // [Auto-translated] "Show Details"
  showDetails: "Dangos manylion",
  // [Auto-translated] "Hide Details"
  hideDetails: "Manylion Cuddio",
  // "item"
  choices_Item: "eitem",
  // [Auto-translated] "Choice option"
  choices_Choice: "Dewis opsiwn",
  // "Column"
  matrix_column: "Colofn",
  // "Row"
  matrix_row: "Rhes",
  // [Auto-translated] "text"
  multipletext_itemname: "Testun",
  // "The results are being saved on the server..."
  savingData: "Mae’r canlyniadau’n cael eu cadw ar y gweinydd...",
  // "An error occurred and we could not save the results."
  savingDataError: "Roedd gwall a doedd dim modd cadw’r canlyniadau.",
  // "The results were saved successfully!"
  savingDataSuccess: "Wedi llwyddo i gadw’r canlyniadau!",
  // "Try again"
  saveAgainButton: "Rhowch gynnig arall arni",
  // "min"
  timerMin: "mun",
  // "sec"
  timerSec: "eil",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Rydych chi wedi treulio {0} ar y dudalen hon a {1} gyda’i gilydd.",
  // "You have spent {0} on this page."
  timerSpentPage: "Rydych chi wedi treulio {0} ar y dudalen hon.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Rydych chi wedi treulio {0} gyda’i gilydd.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Rydych chi wedi treulio {0} o {1} ar y dudalen hon a {2} o {3} gyda’i gilydd.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Rydych chi wedi treulio {0} o {1} ar y dudalen hon.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Rydych chi wedi treulio {0} o {1} gyda’i gilydd.",
  // "Clear"
  clearCaption: "Clirio",
  // [Auto-translated] "Select"
  selectCaption: "Dewis",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Arwydd yma",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Dim llofnod",
  // "Select File"
  chooseFileCaption: "Dewiswch ffeil ",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Tynnu Llun",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Cliciwch y botwm isod i dynnu llun gan ddefnyddio'r camera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Llusgwch a gollwng neu dewiswch ffeil i lanlwytho neu dynnu llun gan ddefnyddio'r camera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Amnewid ffeil",
  // "Remove this file"
  removeFileCaption: "Tynnu’r ffeil hon ",
  // "Yes"
  booleanCheckedLabel: "Iawn",
  // "No"
  booleanUncheckedLabel: "Na",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Ydych chi’n siŵr eich bod am dynnu’r ffeil hon: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Ydych chi’n siŵr eich bod am dynnu pob ffeil?",
  // "Question Title"
  questionTitlePatternText: "Teitl y Cwestiwn ",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Canslo",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Cynnig",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Cau",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Teipiwch i chwilio...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Dim data i'w arddangos",
  // [Auto-translated] "Loading..."
  loadingPage: "Llwytho...",
  // [Auto-translated] "Loading..."
  loadingData: "Llwytho...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Dim cofnodion eto.\nCliciwch y botwm isod i ychwanegu cofnod newydd.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Dim cofnodion",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Panel newydd",
  // [Auto-translated] "More"
  more: "Rhagor",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OCÊ",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Dewisir pob dewis ar gyfer graddio",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Llusgwch ddewisiadau yma i'w graddio",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Reng ar gyfer {0}",
  // [Auto-translated] "OK"
  ok: "OCÊ",
  // [Auto-translated] "Cancel"
  cancel: "Canslo",
  // "Create \"{0}\" item..."
  createCustomItem: "Creu eitem \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Tabl cynnwys",
  // [Auto-translated] "Progress bar"
  progressbar: "Bar cynnydd",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Tudalen {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Wag",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ddim yn wag",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Yn hafal",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nid yw'n hafal",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Yn cynnwys",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Nid yw'n cynnwys",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Unrhyw un o",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Dim o",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Pob un o",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Mwy na",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Llai na",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Yn fwy na neu'n hafal i",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Llai na neu'n hafal i",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Pob hidlydd",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Pob hidlydd: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Hidlwyr",
  // [Auto-translated] "Search"
  filterSearchLabel: "Chwilio",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Chwilio yn ôl {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} neu {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, neu {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Dangos Mwy",
  // [Auto-translated] "Show Less"
  filterShowLess: "Dangos Llai",
  // [Auto-translated] "Clear All"
  filterClearAll: "Clirio popeth",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clir {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Rhagosodiadau hidlo",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Cadw fel...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Cadw",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Ychwanegwch \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Rhagosodiadau hidlo",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Dangos {0} eitemau",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Dangos 1 eitem",
  // [Auto-translated] "Show results"
  filterShowResults: "Dangos canlyniadau",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Rhagosodiad Hidlo Newydd",
  // [Auto-translated] "Preset name"
  filterPresetName: "Enw rhagosodedig",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Meysydd i'w hidlo yn ôl",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Mynegiad hidlo",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Rhowch enw rhagosodedig.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Mae rhagosodiad gyda'r enw hwn eisoes yn bodoli.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Dewiswch o leiaf un maes i hidlo yn ei ôl.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Dewiswch o leiaf un gwerth ar gyfer pob maes a ddewiswyd.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Rhowch fynegiad.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Nid yw'r mynegiad yn ddilys.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Defnyddio Mynegiad",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Dewis Meysydd",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Teipiwch ymadrodd yma...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Golygu rhagosodiad hidlo",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Dileu",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Ychwanegu Newydd...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Golygu Selected...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Mynegiant",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Golygu...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Chwilio mewn hidlwyr a rhagosodiadau",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Dim byd wedi'i ganfod, rhowch gynnig ar allweddeiriau gwahanol",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Cynhyrchu hidlydd gydag AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Golygu rhagosodiad gydag AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Disgrifiwch yr hidlydd rydych chi ei eisiau...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Cynhyrchu Hidlydd",
  // [Auto-translated] "Edit"
  filterAiEdit: "Golygu",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Yn cynhyrchu...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Golygu...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Ni allai AI wneud hidlydd. Trio eto.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Ni allai AI wneud hidlydd o'r disgrifiad hwn.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "dewis",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "toglu",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "llywio",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "parhau",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "cyflwyno",
  // [Auto-translated] "or"
  keyboardHintOrText: "neu",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "ar gyfer llinell newydd",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "I'r opsiwn nesaf",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "symud",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "agor",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "cau",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "am feiddgar",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "ar gyfer italig",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "ar gyfer tanlinellu",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Fformatio",
  // [Auto-translated] "Bold"
  richTextBold: "Trwm",
  // [Auto-translated] "Italic"
  richTextItalic: "Italig",
  // [Auto-translated] "Underline"
  richTextUnderline: "Tanlinellu",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strike through",
  // [Auto-translated] "Link"
  richTextLink: "Dolen",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Rhestr fwledi",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Rhestr wedi'i rhifo",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Fformatio clir",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Teitl y ddolen",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Tynnu dolen",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copïo'r ddolen",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Golygu dolen",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https://, neu mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Rhowch ddolen sy'n dechrau gyda http://, https://, neu mailto:"
};

setupLocale({ localeCode: "cy", strings: welshSurveyStrings, nativeName: "cymraeg", englishName: "Welsh" });