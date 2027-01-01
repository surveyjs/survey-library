import { setupLocale } from "survey-core";

export var koreanStrings = {
  // "Previous"
  pagePrevText: "이전",
  // "Next"
  pageNextText: "다음",
  // "First"
  pageFirstText: "처음",
  // "Last"
  pageLastText: "마지막",
  // "of {0}"
  pagerTotalText: "/ {0}",
  // "Select Page"
  pagerSelectPageTitle: "페이지 선택",
  // "Sort by {0}"
  sortByColumnText: "{0}(으)로 정렬",
  // "High - Low"
  sortHighLowText: "높은 순",
  // "Low - High"
  sortLowHighText: "낮은 순",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "알파벳, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "알파벳, Z - A",
  // "Newest first"
  sortNewestFirstText: "최신순",
  // "Oldest first"
  sortOldestFirstText: "오래된 순",
  // "Sorted by {0}"
  sortOrderText: "{0} 기준 정렬",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, 그다음에는 {1}",
  // [Auto-translated] "Sort by"
  sortByText: "정렬",
  // [Auto-translated] "Default"
  sortDefaultText: "기본 설정",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "정렬 필드",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "정렬 순서",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "정렬 단계 추가",
  // "Remove sort level {0}"
  sortRemoveLevelText: "정렬 단계 {0} 제거",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "정렬 필드 {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "정렬 순서 {0}",
  // "Show all sort levels"
  sortMoreAriaLabel: "모든 정렬 단계 표시",
  // [Auto-translated] "Add New"
  sortAddNewText: "새 항목 추가하기",
  // "Move sort level {0}"
  sortMoveLevelAriaLabel: "정렬 단계 {0} 이동",
  // "Complete"
  completeText: "완료",
  // "Preview"
  previewText: "미리보기",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "미리보기",
  // "Edit"
  editText: "수정",
  // "Start"
  startSurveyText: "시작",
  // [Auto-translated] "Please leave a comment"
  commentText: "코멘트를 남겨주세요",
  // "Other (describe)"
  otherItemText: "기타 (설명)",
  // "None"
  noneItemText: "없음",
  // "Refuse to answer"
  refuseItemText: "응답 거부",
  // "Don't know"
  dontKnowItemText: "모름",
  // "Select All"
  selectAllItemText: "모두 선택",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "모두 선택 해제",
  // "Page {0} of {1}"
  progressText: "페이지 {0} / {1}",
  // "{0} of {1}"
  indexText: "{0} / {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} / {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "패널 {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0} / {1} 개의 질문에 답변함",
  // "Question {0} of {1}"
  questionPositionProgressText: "질문 {0} / {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "설문지에 보여지는 페이지나 질문이 없습니다.",
  // "Thank you for completing the survey"
  completingSurvey: "설문조사를 완료해 주셔서 감사합니다.",
  // "You have already completed this survey."
  completingSurveyBefore: "기록에 따르면 이미 설문 조사를 마치셨습니다.",
  // "Loading Survey..."
  loadingSurvey: "설문조사를 불러오는 중입니다...",
  // "Select..."
  placeholder: "선택...",
  // "Select..."
  ratingOptionsCaption: "선택...",
  // "Select..."
  buttongroupOptionsCaption: "선택...",
  // "value"
  value: "값",
  // "Response required."
  requiredError: "응답이 필요합니다.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "계속하려면 '예'를 선택해야 합니다.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "값이 잘못됐어요.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "이 값에는 알려지지 않은 키들이 포함되어 있습니다: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "하나 이상의 질문에 답하십시오.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "모든 행에 있는 질문에 답하십시오.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "각 행에는 고유한 값이 있어야 합니다.",
  // "The value should be numeric."
  numericError: "값은 숫자여야 합니다.",
  // "The value should not be less than {0}"
  minError: "값은 {0}보다 작으면 안됩니다.",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "{0}의 스텝 크기와 일치하는 값을 입력하십시오.",
  // "The value should not be greater than {0}"
  maxError: "값은 {0}보다 클 수 없습니다.",
  // [Auto-translated] "Invalid input"
  invalidInputError: "잘못된 입력",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "숫자는 허용되지 않습니다.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "필요한 형식에 맞게 값을 작성해 주세요.",
  // "Please enter at least {0} character(s)."
  textMinLength: "최소 {0}자 이상 입력하세요.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "답변의 길이는 {0}자를 초과 할 수 없습니다.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "답변의 길이는 {0} - {1}자 사이여야 합니다.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "최소 {0}개의 행을 채우십시오",
  // "Please select at least {0} option(s)."
  minSelectError: "최소 {0}개의 옵션을 선택하세요.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "최대 {0}개의 옵션까지 선택할 수 있습니다.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}'은 {1}보다 크거나 같고 {2}보다 작거나 같아야합니다.",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}'은 {1}보다 크거나 같아야합니다.",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}'은 {1}보다 작거나 같아야합니다.",
  // "Please enter a valid e-mail address."
  invalidEmail: "올바른 이메일 주소를 입력하십시오.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "표현식: {0}은 '참'이어야 합니다.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "'{0}'으로 잘못된 요청입니다. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "비어있는 데이터를 요청했거나 잘못된 속성의 경로입니다.",
  // "The file size should not exceed {0}."
  exceedMaxSize: "파일 크기가 {0}을 초과 할 수 없습니다.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "바이트, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "업로드할 수 있는 최대 파일 수는 {0}입니다.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "파일을 업로드할 수 없습니다. 'onUploadFiles'이벤트에 대한 핸들러를 추가하십시오.",
  // "Response required: enter another value."
  otherRequiredError: "응답이 필요합니다: 다른 값을 입력하세요.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "값 '{0}'는 선택 가능한 옵션 중 하나가 아닙니다.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "파일 업로드 중입니다. 잠시 후 다시 시도하십시오.",
  // "Loading..."
  loadingFile: "불러오는 중...",
  // "Choose file(s)..."
  chooseFile: "파일 선택...",
  // "No file selected"
  noFileChosen: "선택된 파일이 없습니다.",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "파일을 여기에 놓거나 아래 버튼을 클릭하여 파일을 불러오세요.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "기록을 삭제하시겠습니까?",
  // "This value should be unique."
  keyDuplicationError: " 이 값은 고유해야합니다.",
  // "Add Column"
  addColumn: "열 추가",
  // "Add Row"
  addRow: "행 추가",
  // "Remove"
  removeRow: "제거",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "{0}행 이동",
  // "There are no rows."
  noRowsText: "행이 없습니다.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "행 {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "추가",
  // "Remove"
  removePanel: "제거",
  // [Auto-translated] "Show Details"
  showDetails: "세부 정보 표시",
  // [Auto-translated] "Hide Details"
  hideDetails: "세부 정보 숨기기",
  // "item"
  choices_Item: "항목",
  // [Auto-translated] "Choice option"
  choices_Choice: "선택 옵션",
  // "Column"
  matrix_column: "열",
  // "Row"
  matrix_row: "행",
  // "text"
  multipletext_itemname: "텍스트",
  // "The results are being saved on the server..."
  savingData: "결과가 서버에 저장 중입니다...",
  // "An error occurred and we could not save the results."
  savingDataError: "오류가 발생하여 결과를 저장할 수 없습니다.",
  // "The results were saved successfully!"
  savingDataSuccess: "결과가 성공적으로 저장되었습니다.",
  // "Try again"
  saveAgainButton: "다시 시도하세요.",
  // "min"
  timerMin: "분",
  // "sec"
  timerSec: "초",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "현재 페이지에서 {0}을 소요해 총 {1}이 걸렸습니다.",
  // "You have spent {0} on this page."
  timerSpentPage: "현재 페이지에서 {0}이 걸렸습니다.",
  // "You have spent {0} in total."
  timerSpentSurvey: "총 {0}이 걸렸습니다.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "현재 페이지에서 {0}/{1}을 소요해 총 {2}/{3}이 걸렸습니다.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "현재 페이지에서 {0}/{1}이 걸렸습니다.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "총 {0}/{1}이 걸렸습니다.",
  // "Clear"
  clearCaption: "지우기",
  // "Select"
  selectCaption: "선택",
  // "Sign here"
  signaturePlaceHolder: "서명하세요.",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "서명 없음",
  // "Select File"
  chooseFileCaption: "파일 선택",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "사진 찍기",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "아래 버튼을 클릭하여 카메라로 사진을 찍습니다.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "업로드할 파일을 드래그 앤 드롭하거나 선택하거나 카메라를 사용하여 사진을 찍습니다.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "파일 바꾸기",
  // "Remove this file"
  removeFileCaption: "파일 제거",
  // "Yes"
  booleanCheckedLabel: "예",
  // "No"
  booleanUncheckedLabel: "아니오",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "{0} 파일을 제거 하시겠습니까?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "모든 파일을 제거 하시겠습니까?",
  // "Question Title"
  questionTitlePatternText: "질문 제목",
  // "Cancel"
  modalCancelButtonText: "취소",
  // "Apply"
  modalApplyButtonText: "적용",
  // [Auto-translated] "Close"
  popupCloseButtonText: "닫기",
  // "Type to search..."
  filterStringPlaceholder: "검색어 입력...",
  // [Auto-translated] "No data to display"
  emptyMessage: "표시할 데이터가 없습니다.",
  // "Loading..."
  loadingPage: "불러오는 중...",
  // "Loading..."
  loadingData: "불러오는 중...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "아직 항목이 없습니다.\n새 항목을 추가하려면 아래 버튼을 클릭하세요.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "항목 없음",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "새 패널",
  // "More"
  more: "더보기",
  // "OK"
  tagboxDoneButtonCaption: "확인",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "모든 선택 항목이 순위를 위해 선택됩니다.",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "선택 항목을 여기로 드래그하여 순위를 매깁니다",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "{0} 등급",
  // "OK"
  ok: "확인",
  // [Auto-translated] "Cancel"
  cancel: "취소",
  // "Create \"{0}\" item..."
  createCustomItem: "\"{0}\" 항목 만들기...",
  // [Auto-translated] "Table of contents"
  toc: "목차",
  // [Auto-translated] "Progress bar"
  progressbar: "진행률 표시줄",
  // [Auto-translated] "Page {0}"
  progressbarPage: "페이지 {0}",
  // "Empty"
  conditionOperatorEmpty: "비어 있음",
  // "Not empty"
  conditionOperatorNotempty: "비어 있지 않음",
  // "Equals"
  conditionOperatorEqual: "같음",
  // "Does not equal"
  conditionOperatorNotequal: "같지 않음",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "포함",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "포함되지 않음",
  // "Any of"
  conditionOperatorAnyof: "다음 중 하나",
  // "None of"
  conditionOperatorNoneof: "다음 중 해당 없음",
  // "All of"
  conditionOperatorAllof: "다음 모두",
  // "Greater than"
  conditionOperatorGreater: "초과",
  // "Less than"
  conditionOperatorLess: "미만",
  // "Greater than or equal to"
  conditionOperatorGreaterorequal: "이상",
  // "Less than or equal to"
  conditionOperatorLessorequal: "이하",
  // [Auto-translated] "All Filters"
  filterAllFilters: "모든 필터",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "모든 필터: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "필터",
  // [Auto-translated] "Search"
  filterSearchLabel: "검색",
  // [Auto-translated] "Condition for {0}"
  filterConditionLabel: "{0} 조건",
  // "Search by {0}"
  filterSearchPlaceholder: "{0}(으)로 검색",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} 아니면 {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, 혹은 {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "더 보기",
  // "Show Less"
  filterShowLess: "간략히 보기",
  // [Auto-translated] "Clear All"
  filterClearAll: "모두 지우기",
  // "Clear {0}"
  filterClearChip: "{0} 지우기",
  // [Auto-translated] "Filter Presets"
  filterPreset: "필터 프리셋",
  // [Auto-translated] "Save as..."
  filterSaveAs: "다른 이름으로 저장...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "저장",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "\"{0}\"를 추가하세요...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "필터 프리셋",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0} 항목 보기",
  // "Show 1 item"
  filterShowOneResult: "항목 1개 보기",
  // [Auto-translated] "Show results"
  filterShowResults: "결과 보기",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "새 필터 프리셋",
  // [Auto-translated] "Preset name"
  filterPresetName: "프리셋 이름",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "필터링할 필드",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "필터 표현식",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "프리셋 이름을 입력하세요.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "이 이름을 가진 프리셋이 이미 존재합니다.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "필터링할 필드 중 적어도 하나 선택하세요.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "선택된 각 필드에 대해 최소 하나의 값을 선택하십시오.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "식을 입력하세요.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "해당 표현식은 유효하지 않습니다.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "표현식 사용하기",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "필드 선택",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "여기에 식을 입력하세요...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "필터 프리셋 편집",
  // [Auto-translated] "Delete"
  filterDeletePreset: "삭제",
  // [Auto-translated] "Add New..."
  filterAddPreset: "새 항목 추가...",
  // "Edit Selected..."
  filterEditSelected: "선택 항목 편집...",
  // "{0} Expression"
  filterPresetExpression: "{0} 표현식",
  // [Auto-translated] "Edit..."
  filterEditExpression: "수정...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "필터 및 프리셋에서 검색",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "아무것도 찾지 못했으니 다른 키워드를 시도해 보세요",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "AI로 필터 생성하기",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "AI로 프리셋 편집하기",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "원하는 필터를 설명해 주세요...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "필터 생성",
  // [Auto-translated] "Edit"
  filterAiEdit: "수정",
  // [Auto-translated] "Generating..."
  filterAiCreating: "생성 중...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "편집 중...",
  // "AI could not make a filter. Try again."
  filterAiError: "AI가 필터를 만들지 못했습니다. 다시 시도해 보세요.",
  // "AI could not make a filter of this description."
  filterAiEmpty: "AI가 이 설명에 맞는 필터를 만들지 못했습니다.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "선택하기",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "토글하기",
  // "to navigate"
  keyboardHintNavigateText: "이동",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "계속하기",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "제출하기",
  // [Auto-translated] "or"
  keyboardHintOrText: "또는",
  // "for a new line"
  keyboardHintNewLineText: "줄 바꿈",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "다음 옵션으로",
  // "to move"
  keyboardHintMoveText: "이동",
  // "to open"
  keyboardHintOpenText: "열기",
  // "to close"
  keyboardHintCloseText: "닫기",
  // "for bold"
  keyboardHintBoldText: "굵게",
  // "for italics"
  keyboardHintItalicText: "이탤릭",
  // "for underline"
  keyboardHintUnderlineText: "밑줄",
  // [Auto-translated] "Formatting"
  richTextToolbar: "서식",
  // [Auto-translated] "Bold"
  richTextBold: "굵게",
  // [Auto-translated] "Italic"
  richTextItalic: "이탤릭",
  // [Auto-translated] "Underline"
  richTextUnderline: "밑줄 긋기",
  // "Strikethrough"
  richTextStrikethrough: "취소선",
  // [Auto-translated] "Link"
  richTextLink: "링크",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "글머리표 목록",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "번호가 매겨진 목록",
  // "Clear formatting"
  richTextClearFormatting: "서식 지우기",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "링크 제목",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "링크 제거",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "링크 복사",
  // "Edit link"
  richTextEditLink: "링크 편집",
  // "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "http://, https:// 또는 mailto:로 시작하는 링크를 입력하세요.",
  expressionFunctions: {
    age: {
      description: "생년월일로부터 만 나이를 계산합니다.",
      params: {
        birthdate: "생년월일입니다. 보통 {birthdate}와 같은 질문에서 읽어옵니다."
      }
    },
    avg: {
      description: "개별로 제공된 숫자나 배열에 담긴 숫자의 평균을 계산합니다.",
      params: {
        values: "평균을 구할 개별 숫자 또는 숫자 배열입니다."
      }
    },
    avgInArray: {
      description: "항목 컬렉션에서 지정한 데이터 필드의 숫자 평균을 계산합니다.",
      params: {
        question: "읽어올 항목 컬렉션입니다. 예를 들어 `{orders}`로 참조하는 다중 선택 매트릭스, 동적 매트릭스 또는 동적 패널의 답변입니다.",
        valueField: "평균을 구할 데이터 필드의 이름을 따옴표로 감싼 값입니다. 예를 들어 `'quantity'`라는 이름의 매트릭스 열이나 패널 질문입니다.",
        filter: "필드 값으로 항목을 선택하는 표현식입니다. 예를 들어 `{price} > 0`입니다."
      }
    },
    count: {
      description: "개별 값과 배열 항목을 함께 셉니다. 중첩 배열의 항목도 포함하며, `null`과 `undefined`는 건너뜁니다.",
      params: {
        values: "개수를 셀 개별 값 또는 값 배열입니다."
      }
    },
    countInArray: {
      description: "지정한 데이터 필드에 비어 있지 않은 값이 있는 항목이 몇 개인지 셉니다.",
      params: {
        question: "읽어올 항목 컬렉션입니다. 예를 들어 `{orders}`로 참조하는 다중 선택 매트릭스, 동적 매트릭스 또는 동적 패널의 답변입니다.",
        valueField: "값을 확인할 데이터 필드의 이름을 따옴표로 감싼 값입니다. 예를 들어 `'quantity'`라는 이름의 매트릭스 열이나 패널 질문입니다.",
        filter: "필드 값으로 항목을 선택하는 표현식입니다. 예를 들어 `{price} > 0`입니다."
      }
    },
    currentDate: {
      description: "현재 날짜와 시간을 반환합니다."
    },
    currentYear: {
      description: "사용되지 않습니다. 대신 year() 함수를 사용하세요."
    },
    dateAdd: {
      description: "날짜를 지정한 시간 단위만큼 이동합니다.",
      params: {
        date: "이동할 날짜입니다.",
        numberToAdd: "더할 단위 수입니다. 빼려면 음수를 사용하세요.",
        interval: "더하거나 뺄 단위입니다. 'days'(기본값), 'hours', 'minutes', 'seconds', 'months', 'years' 중 하나를 사용하세요."
      }
    },
    dateDiff: {
      description: "두 날짜의 차이를 요청한 단위로 측정합니다.",
      params: {
        fromDate: "비교의 시작 날짜입니다.",
        toDate: "비교의 종료 날짜입니다.",
        interval: "결과의 단위입니다. 'days'(기본값), 'hours', 'minutes', 'seconds', 'months', 'years' 중 하나를 사용하세요."
      }
    },
    day: {
      description: "날짜에서 해당 월의 일자를 1부터 31까지의 숫자로 추출합니다.",
      params: {
        date: "{startDate}와 같은 날짜 값입니다. 생략하거나 비어 있으면 오늘 날짜를 사용합니다."
      }
    },
    diffDays: {
      description: "사용되지 않습니다. 대신 dateDiff() 함수를 사용하세요."
    },
    displayValue: {
      description: "질문 답변의 표시 텍스트를 조회합니다.",
      params: {
        questionName: "'q1'과 같이 따옴표로 감싼 질문 이름입니다.",
        value: "조회할 답변입니다. 예를 들어 선택지의 저장된 값입니다. 생략하거나 비어 있으면 현재 답변을 사용합니다."
      }
    },
    getComment: {
      description: "응답자가 질문에 입력한 코멘트를 반환합니다. 특정 선택지의 코멘트, 또는 '기타' 항목과 질문의 코멘트입니다.",
      params: {
        questionName: "따옴표로 감싼 값: 'q1'"
      }
    },
    getDate: {
      description: "값을 JavaScript Date로 변환합니다.",
      params: {
        value: "날짜 질문의 답변이나 '2026-01-15'와 같은 날짜 문자열입니다."
      }
    },
    getYear: {
      description: "사용되지 않습니다. 대신 year() 함수를 사용하세요."
    },
    hasValue: {
      description: "설문 데이터에 키가 있으면 값이 비어 있어도(\"\", null, {} 또는 []) true를 반환하고, 키가 없으면 false를 반환합니다.",
      params: {
        name: "따옴표로 감싼 값 이름 또는 경로: 'q1', 'panel.q1', 'matrix.row1.col1'"
      }
    },
    iif: {
      description: "조건에 따라 두 값 중 하나를 선택합니다.",
      params: {
        condition: "어느 값을 반환할지 결정하는 표현식입니다.",
        valueIfTrue: "조건이 참일 때의 결과입니다.",
        valueIfFalse: "조건이 거짓일 때의 결과입니다."
      }
    },
    isContainerReady: {
      description: "지정한 페이지나 패널의 모든 질문이 유효성 검사를 통과하면 true를 반환합니다.",
      params: {
        nameOfPanelOrPage: "검사할 페이지나 패널의 이름을 'page1'과 같이 따옴표로 감싼 값입니다."
      }
    },
    isDisplayMode: {
      description: "설문이 읽기 전용 표시 모드나 미리보기 모드이면 true를 반환합니다."
    },
    max: {
      description: "개별 인수와 배열 항목 중에서 가장 큰 숫자를 찾습니다.",
      params: {
        values: "비교할 개별 숫자 또는 숫자 배열입니다."
      }
    },
    maxInArray: {
      description: "데이터 필드에서 가장 큰 숫자를 찾습니다. 그 숫자나 같은 항목의 다른 필드 값을 반환합니다.",
      params: {
        question: "읽어올 항목 컬렉션입니다. 예를 들어 `{orders}`로 참조하는 다중 선택 매트릭스, 동적 매트릭스 또는 동적 패널의 답변입니다.",
        valueField: "비교할 데이터 필드의 이름을 따옴표로 감싼 값입니다. 예를 들어 `'price'`라는 이름의 매트릭스 열이나 패널 질문입니다.",
        returnFieldOrFilter: "따옴표로 감싼 데이터 필드 이름이나 필터 표현식입니다. 필드 이름을 전달하면 가장 큰 숫자가 있는 항목의 값을 결과로 반환합니다.",
        filter: "필드 값으로 항목을 선택하는 표현식입니다. 예를 들어 `{price} > 0`입니다. `returnFieldOrFilter`에 데이터 필드를 지정할 때 이 매개변수를 사용하세요."
      }
    },
    min: {
      description: "개별 인수와 배열 항목 중에서 가장 작은 숫자를 찾습니다.",
      params: {
        values: "비교할 개별 숫자 또는 숫자 배열입니다."
      }
    },
    minInArray: {
      description: "데이터 필드에서 가장 작은 숫자를 찾습니다. 그 숫자나 같은 항목의 다른 필드 값을 반환합니다.",
      params: {
        question: "읽어올 항목 컬렉션입니다. 예를 들어 `{orders}`로 참조하는 다중 선택 매트릭스, 동적 매트릭스 또는 동적 패널의 답변입니다.",
        valueField: "비교할 데이터 필드의 이름을 따옴표로 감싼 값입니다. 예를 들어 `'price'`라는 이름의 매트릭스 열이나 패널 질문입니다.",
        returnFieldOrFilter: "따옴표로 감싼 데이터 필드 이름이나 필터 표현식입니다. 필드 이름을 전달하면 가장 작은 숫자가 있는 항목의 값을 결과로 반환합니다.",
        filter: "필드 값으로 항목을 선택하는 표현식입니다. 예를 들어 `{price} > 0`입니다. `returnFieldOrFilter`에 데이터 필드를 지정할 때 이 매개변수를 사용하세요."
      }
    },
    month: {
      description: "날짜에서 월을 1(1월)부터 12(12월)까지의 숫자로 추출합니다.",
      params: {
        date: "{startDate}와 같은 날짜 값입니다. 생략하거나 비어 있으면 오늘 날짜를 사용합니다."
      }
    },
    propertyValue: {
      description: "사용되지 않습니다. 대신 `{$q1.visible}`과 같은 속성 참조를 사용하세요.",
      params: {
        questionName: "'q1'과 같이 따옴표로 감싼 질문 이름입니다.",
        propertyName: "읽을 속성의 이름을 'visible'과 같이 따옴표로 감싼 값입니다."
      }
    },
    round: {
      description: "숫자를 지정한 정밀도에서 가장 가까운 값으로 반올림합니다.",
      params: {
        num: "반올림할 숫자입니다.",
        precision: "소수 자릿수입니다. 기본값은 0이며 정수로 반올림합니다."
      }
    },
    substring: {
      description: "0부터 시작하는 문자 위치를 사용해 텍스트의 일부를 추출합니다.",
      params: {
        text: "추출할 원본 텍스트입니다. 숫자는 문자를 추출하기 전에 문자열로 변환됩니다.",
        start: "포함할 첫 문자의 0부터 시작하는 위치입니다.",
        end: "제외할 첫 문자의 0부터 시작하는 위치입니다. 기본값은 텍스트의 끝입니다."
      }
    },
    sum: {
      description: "개별 인수와 배열의 숫자를 더합니다. 중첩 배열도 포함합니다.",
      params: {
        values: "더할 개별 숫자 또는 숫자 배열입니다."
      }
    },
    sumInArray: {
      description: "항목 컬렉션에서 지정한 데이터 필드의 숫자를 더합니다.",
      params: {
        question: "읽어올 항목 컬렉션입니다. 예를 들어 `{orders}`로 참조하는 다중 선택 매트릭스, 동적 매트릭스 또는 동적 패널의 답변입니다.",
        dataFieldName: "합계를 구할 데이터 필드의 이름을 따옴표로 감싼 값입니다. 예를 들어 `'total'`이라는 이름의 매트릭스 열이나 패널 질문입니다.",
        filter: "필드 값으로 항목을 선택하는 표현식입니다. 예를 들어 `{price} > 0`입니다."
      }
    },
    today: {
      description: "오늘 날짜를 시간이 `00:00:00.000`으로 설정된 값으로 반환합니다. 일수를 더하거나 뺄 수 있습니다.",
      params: {
        daysToAdd: "오늘부터 이동할 일수입니다. 기본값은 0입니다. 어제는 -1을 사용하세요."
      }
    },
    trunc: {
      description: "지정한 소수 자릿수 이후의 숫자를 버립니다.",
      params: {
        num: "버림할 숫자입니다.",
        precision: "유지할 소수 자릿수입니다. 기본값은 0이며 정수 부분만 유지합니다."
      }
    },
    weekday: {
      description: "날짜에서 요일을 0(일요일)부터 6(토요일)까지의 숫자로 추출합니다.",
      params: {
        date: "{startDate}와 같은 날짜 값입니다. 생략하거나 비어 있으면 오늘 날짜를 사용합니다."
      }
    },
    year: {
      description: "날짜에서 연도를 추출합니다.",
      params: {
        date: "{startDate}와 같은 날짜 값입니다. 생략하거나 비어 있으면 오늘 날짜를 사용합니다."
      }
    }
  }
};

setupLocale({ localeCode: "ko", strings: koreanStrings, nativeName: "한국어", englishName: "Korean" });
