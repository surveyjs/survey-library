import { setupLocale } from "survey-core";

export var traditionalChineseSurveyStrings = {
  // "Previous"
  pagePrevText: "上一頁",
  // "Next"
  pageNextText: "下一頁",
  // [Auto-translated] "First"
  pageFirstText: "第一",
  // [Auto-translated] "Last"
  pageLastText: "最後",
  // [Auto-translated] "of {0}"
  pagerTotalText: "以及{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "選擇頁面",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "依{0}排序",
  // [Auto-translated] "High - Low"
  sortHighLowText: "高 - 低",
  // [Auto-translated] "Low - High"
  sortLowHighText: "低 - 高",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "字母表，A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "字母表，Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "最新先行",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "最年長的先",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "依{0}排序",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}，然後{1}",
  // [Auto-translated] "Sort by"
  sortByText: "排序方式",
  // [Auto-translated] "Default"
  sortDefaultText: "預設",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "排序欄位",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "排序順序",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "新增排序層級",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "移除排序層級{0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "排序欄位{0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "排序順序{0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "顯示各種等級",
  // [Auto-translated] "Add New"
  sortAddNewText: "新增",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "移動排序等級{0}",
  // "Complete"
  completeText: "提交問卷",
  // [Auto-translated] "Preview"
  previewText: "預覽",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "預覽",
  // [Auto-translated] "Edit"
  editText: "編輯",
  // [Auto-translated] "Start"
  startSurveyText: "開始",
  // [Auto-translated] "Please leave a comment"
  commentText: "請發表評論",
  // "Other (describe)"
  otherItemText: "填寫其他答案",
  // [Auto-translated] "None"
  noneItemText: "沒有",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "拒絕回答",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "不知道",
  // [Auto-translated] "Select All"
  selectAllItemText: "全選",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "取消全選",
  // "Page {0} of {1}"
  progressText: "第 {0} 頁, 共 {1} 頁",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1}{0}",
  // [Auto-translated] "{0} of {1}"
  panelDynamicProgressText: "{1}{0}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "面板 {panelIndex}",
  // [Auto-translated] "Answered {0}/{1} questions"
  questionsProgressText: "回答了{0}/{1}問題",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "問題 {0} / {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "問卷中沒有問題或頁面",
  // "Thank you for completing the survey"
  completingSurvey: "感謝您的參與!",
  // [Auto-translated] "You have already completed this survey."
  completingSurveyBefore: "您已經完成了此調查。",
  // "Loading Survey..."
  loadingSurvey: "問卷載入中...",
  // "Select..."
  placeholder: "請選擇...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "選擇。。。",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "選擇。。。",
  // [Auto-translated] "value"
  value: "價值",
  // "Response required."
  requiredError: "請填寫此問題",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "您必須選擇「是」才能繼續。",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "數值是錯誤的。",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "該值包含未知的鍵：{0}。",
  // [Auto-translated] "Response required: answer at least one question."
  requiredErrorInPanel: "需要回答：至少回答一個問題。",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "請填寫所有行中問題",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "每行必須具有唯一值。",
  // "The value should be numeric."
  numericError: "答案必須是個數字",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "該值不應小於 {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "請輸入與步長相符的值{0}。",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "該值不應大於 {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "無效輸入",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "不允許使用數位。",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "請填寫該數值以符合所需格式。",
  // "Please enter at least {0} character(s)."
  textMinLength: "答案長度至少 {0} 個字元",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "答案長度不能超過 {0} 個字元",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "答案長度必須在 {0} - {1} 個字元之間",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "最少需要填寫 {0} 行答案",
  // "Please select at least {0} option(s)."
  minSelectError: "最少需要選擇 {0} 項答案",
  // "Please select no more than {0} option(s)."
  maxSelectError: "最多只能選擇 {0} 項答案",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "答案 '{0}' 必須大於等於 {1} 且小於等於 {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "答案 '{0}' 必須大於等於 {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "答案 '{0}' 必須小於等於 {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "請輸入有效的 Email 地址",
  // [Auto-translated] "The expression: {0} should return 'true'."
  invalidExpression: "表達式：{0}應返回「true」。",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "載入選項時發生錯誤 '{0}': {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "未能載入有效的選項或請求參數路徑有誤",
  // "The file size should not exceed {0}."
  exceedMaxSize: "文件大小不能超過 {0}",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "位元組、KB、MB、GB、TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "你最多只能上傳檔案數量{0}。",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "無法上傳檔。請為「onUploadFiles」事件添加處理程式。",
  // "Response required: enter another value."
  otherRequiredError: "請完成其他問題",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "「{0}」這個數值並不是可用的選項之一。",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "文件上傳中... 請耐心等待幾秒後重試",
  // [Auto-translated] "Loading..."
  loadingFile: "裝載。。。",
  // [Auto-translated] "Choose file(s)..."
  chooseFile: "選擇檔案...",
  // [Auto-translated] "No file selected"
  noFileChosen: "未選擇檔案",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "將檔案拖放到此處或按下下面的按鈕選擇要上傳的檔。",
  // [Auto-translated] "Are you sure you want to delete this record?"
  confirmDelete: "您確定要刪除此記錄嗎？",
  // [Auto-translated] "This value should be unique."
  keyDuplicationError: "此值應該是唯一的。",
  // [Auto-translated] "Add Column"
  addColumn: "添加列",
  // "Add Row"
  addRow: "添加答案",
  // "Remove"
  removeRow: "刪除答案",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "往{0}行移動",
  // [Auto-translated] "There are no rows."
  noRowsText: "沒有行。",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "行 {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // [Auto-translated] "Add new"
  addPanel: "新增",
  // [Auto-translated] "Remove"
  removePanel: "刪除",
  // [Auto-translated] "Show Details"
  showDetails: "顯示詳細資訊",
  // [Auto-translated] "Hide Details"
  hideDetails: "隱藏詳細資訊",
  // "item"
  choices_Item: "選項",
  // [Auto-translated] "Choice option"
  choices_Choice: "Choice 選項",
  // "Column"
  matrix_column: "列",
  // "Row"
  matrix_row: "行",
  // [Auto-translated] "text"
  multipletext_itemname: "發簡訊",
  // "The results are being saved on the server..."
  savingData: "正在將結果保存到服務器...",
  // "An error occurred and we could not save the results."
  savingDataError: "在保存結果過程中發生了錯誤，結果未能保存",
  // "The results were saved successfully!"
  savingDataSuccess: "結果保存成功!",
  // "Try again"
  saveAgainButton: "請重試",
  // [Auto-translated] "min"
  timerMin: "最小",
  // [Auto-translated] "sec"
  timerSec: "秒",
  // [Auto-translated] "You have spent {0} on this page and {1} in total."
  timerSpentAll: "您在此頁面上花費了{0}，總共{1}。",
  // [Auto-translated] "You have spent {0} on this page."
  timerSpentPage: "您在此頁面上花費了{0}。",
  // [Auto-translated] "You have spent {0} in total."
  timerSpentSurvey: "你總共花了{0}。",
  // [Auto-translated] "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "您在此頁面上花費了{0}{1}，總共花費了{2}{3}。",
  // [Auto-translated] "You have spent {0} of {1} on this page."
  timerLimitPage: "您在此頁面上花費了{0}{1}。",
  // [Auto-translated] "You have spent {0} of {1} in total."
  timerLimitSurvey: "您總共花費了{1}的{0}。",
  // [Auto-translated] "Clear"
  clearCaption: "清楚",
  // [Auto-translated] "Select"
  selectCaption: "選擇",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "在此簽名",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "無簽名",
  // [Auto-translated] "Select File"
  chooseFileCaption: "選擇檔案",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "拍照",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "按下下面的按鈕使用相機拍照。",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "拖放或選擇要上傳的檔或使用相機拍攝照片。",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "替換檔",
  // [Auto-translated] "Remove this file"
  removeFileCaption: "刪除此檔",
  // [Auto-translated] "Yes"
  booleanCheckedLabel: "是的",
  // [Auto-translated] "No"
  booleanUncheckedLabel: "不",
  // [Auto-translated] "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "是否確實要刪除此檔：{0}？",
  // [Auto-translated] "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "是否確實要刪除所有檔？",
  // [Auto-translated] "Question Title"
  questionTitlePatternText: "問題標題",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "取消",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "應用",
  // [Auto-translated] "Close"
  popupCloseButtonText: "關閉",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "鍵入以搜尋...",
  // [Auto-translated] "No data to display"
  emptyMessage: "沒有要顯示的數據",
  // [Auto-translated] "Loading..."
  loadingPage: "裝載。。。",
  // [Auto-translated] "Loading..."
  loadingData: "裝載。。。",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "還沒有條目。\n單擊下面的按鈕添加新條目。",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "暫無條目",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "新面板",
  // [Auto-translated] "More"
  more: "更多",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "還行",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "所有選項均被選中進行排名",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "將選項拖到此處以對其進行排名",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "{0} 排名",
  // [Auto-translated] "OK"
  ok: "還行",
  // [Auto-translated] "Cancel"
  cancel: "取消",
  // "Create \"{0}\" item..."
  createCustomItem: "建立 {0} 項目...",
  // [Auto-translated] "Table of contents"
  toc: "目錄",
  // [Auto-translated] "Progress bar"
  progressbar: "進度條",
  // [Auto-translated] "Page {0}"
  progressbarPage: "頁{0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "空的",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "不是空的",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "平等",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "不等於",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "包含",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "不包含",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "任一",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "一個都沒有",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "全部",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "大於",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "低於",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "大於或等於",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "小於或等於",
  // [Auto-translated] "All Filters"
  filterAllFilters: "所有篩選條件",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "所有篩選條件：{0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "篩選器",
  // [Auto-translated] "Search"
  filterSearchLabel: "搜尋",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "依{0}搜尋",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0}或{1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}，或者{1}",
  // [Auto-translated] "Show More"
  filterShowMore: "顯示更多",
  // [Auto-translated] "Show Less"
  filterShowLess: "顯示較少",
  // [Auto-translated] "Clear All"
  filterClearAll: "清除全部",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "清{0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "濾鏡預設",
  // [Auto-translated] "Save as..."
  filterSaveAs: "另存為...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "儲存",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "加上「{0}」......",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "濾鏡預設",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "顯示{0}項目",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "顯示 1 件商品",
  // [Auto-translated] "Show results"
  filterShowResults: "顯示結果",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "新增濾鏡預設",
  // [Auto-translated] "Preset name"
  filterPresetName: "預設名稱",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "要篩選的欄位",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "篩選表達式",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "輸入預設名稱。",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "已有同名預設存在。",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "選取至少一個欄位進行篩選。",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "為每個選取欄位至少選擇一個值。",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "輸入一個表達式。",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "此表達式無效。",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "使用表達式",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "選擇欄位",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "在此輸入一個表達式...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "編輯篩選預設",
  // [Auto-translated] "Delete"
  filterDeletePreset: "刪除",
  // [Auto-translated] "Add New..."
  filterAddPreset: "新增...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "編輯已選取...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0}表達式",
  // [Auto-translated] "Edit..."
  filterEditExpression: "編輯...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "在篩選器和預設中搜尋",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "沒找到任何東西，試試不同的關鍵字",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "用 AI 生成濾鏡",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "使用 AI 編輯預設",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "描述你想要的濾鏡......",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "產生篩選器",
  // [Auto-translated] "Edit"
  filterAiEdit: "編輯",
  // [Auto-translated] "Generating..."
  filterAiCreating: "正在生成...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "編輯中......",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI 無法製作濾鏡。再試一次。",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI 無法做出這種描述的篩選器。",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "選擇",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "切換",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "導航",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "繼續",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "服從",
  // [Auto-translated] "or"
  keyboardHintOrText: "或",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "新線路",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "下一個選項",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "搬家",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "開場",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "結束",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "粗體",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "針對斜體",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "針對底線",
  // [Auto-translated] "Formatting"
  richTextToolbar: "格式化",
  // [Auto-translated] "Bold"
  richTextBold: "粗體",
  // [Auto-translated] "Italic"
  richTextItalic: "斜體",
  // [Auto-translated] "Underline"
  richTextUnderline: "底線",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "刪除線",
  // [Auto-translated] "Link"
  richTextLink: "連結",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "項目符號列表",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "編號清單",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "清晰格式化",
  // [Auto-translated] "URL"
  richTextLinkUrl: "網址",
  // [Auto-translated] "Link title"
  richTextLinkText: "連結標題",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "移除連結",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "複製連結",
  // [Auto-translated] "Edit link"
  richTextEditLink: "編輯連結",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://、https:// 或 mailto：",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "請輸入以 http://、https:// 或 mailto 開頭的連結："
};

setupLocale({ localeCode: "zh-tw", strings: traditionalChineseSurveyStrings, nativeName: "繁體中文", englishName: "Tranditional Chinese" });