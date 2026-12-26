import { setupLocale } from "survey-core";

export var vietnameseSurveyStrings = {
  // "Previous"
  pagePrevText: "Trở về",
  // "Next"
  pageNextText: "Tiếp theo",
  // [Auto-translated] "First"
  pageFirstText: "Đầu tiên",
  // [Auto-translated] "Last"
  pageLastText: "Cuối cùng",
  // [Auto-translated] "of {0}"
  pagerTotalText: "/ {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Chọn trang",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sắp xếp theo {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Cao - Thấp",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Thấp - Cao",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Bảng chữ cái, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Bảng chữ cái, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Mới nhất trước",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Cũ nhất trước",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sắp xếp theo {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, rồi đến {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sắp xếp theo",
  // [Auto-translated] "Default"
  sortDefaultText: "Mặc định",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Trường sắp xếp",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Thứ tự sắp xếp",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Thêm mức sắp xếp",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Xóa mức sắp xếp {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Trường sắp xếp {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Thứ tự sắp xếp {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Hiển thị tất cả mức sắp xếp",
  // [Auto-translated] "Add New"
  sortAddNewText: "Thêm mới",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Di chuyển mức sắp xếp {0}",
  // "Complete"
  completeText: "Hoàn thành",
  // "Preview"
  previewText: "Xem trước",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Xem trước",
  // "Edit"
  editText: "Chỉnh sửa",
  // "Start"
  startSurveyText: "Bắt đầu",
  // [Auto-translated] "Please leave a comment"
  commentText: "Vui lòng để lại bình luận",
  // "Other (describe)"
  otherItemText: "Khác (mô tả)",
  // "None"
  noneItemText: "Trống",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Từ chối trả lời",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Không biết",
  // "Select All"
  selectAllItemText: "Chọn tất cả",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Bỏ chọn tất cả",
  // "Page {0} of {1}"
  progressText: "Trang {0} / {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} / {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Dòng {0} / {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Mục {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Đã trả lời {0}/{1} câu hỏi",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Câu hỏi {0} trên {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Không có trang hoặc câu hỏi nào được hiển thị trong cuộc khảo sát này.",
  // "Thank you for completing the survey"
  completingSurvey: "Cảm ơn đã hoàn thành khảo sát!",
  // "You have already completed this survey."
  completingSurveyBefore: "Hồ sơ chúng tôi cho thấy rằng bạn đã hoàn thành cuộc khảo sát này.",
  // "Loading Survey..."
  loadingSurvey: "Đang tải khảo sát...",
  // "Select..."
  placeholder: "Chọn...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Chọn...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Chọn...",
  // "value"
  value: "Giá trị",
  // "Response required."
  requiredError: "Vui lòng trả lời câu hỏi.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Bạn phải chọn Có để tiếp tục.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Giá trị không chính xác.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Giá trị chứa các khóa không xác định: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Vui lòng trả lời ít nhất một câu hỏi.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Vui lòng trả lời các câu hỏi trên tất cả các dòng.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Mỗi hàng phải có một giá trị duy nhất.",
  // "The value should be numeric."
  numericError: "Giá trị nên là kiểu số.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Giá trị không được nhỏ hơn {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Vui lòng nhập giá trị phù hợp với bước nhảy {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Giá trị không được lớn hơn {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Đầu vào không hợp lệ",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Số không được phép.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Vui lòng hoàn thành giá trị để phù hợp với định dạng yêu cầu.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Vui lòng nhập ít nhất {0} kí tự.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Vui lòng nhập không quá {0} kí tự.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Vui lòng nhập ít nhất {0} và không quá {1} kí tự.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Vui lòng nhập ít nhất {0} dòng.",
  // "Please select at least {0} option(s)."
  minSelectError: "Vui lòng chọn ít nhất {0} loại.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Vui lòng không chọn nhiều hơn {0} loại.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Giá trị '{0}' nên bằng hoặc lớn hơn {1} và bằng hoặc nhỏ hơn {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Giá trị '{0}' nên bằng hoặc lớn hơn {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Giá trị '{0}' nên bằng hoặc nhỏ hơn {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Vui lòng điền địa chỉ email hợp lệ.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Biểu thức: {0} nên trả về 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Yêu cầu trả về lỗi '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Yêu cầu trả về dữ liệu trống hoặc thuộc tính 'path' không đúng",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Kích thước tập tin không nên vượt quá {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Byte, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Số lượng tệp tối đa bạn có thể tải lên là {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Không thể tải tệp lên. Vui lòng thêm trình xử lý cho sự kiện 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Vui lòng điền giá trị khác.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Giá trị '{0}' không phải là một trong những lựa chọn có sẵn.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Tập tin đang được tải lên. Vui lòng chờ một lúc và thử lại.",
  // "Loading..."
  loadingFile: "Đang tải...",
  // "Choose file(s)..."
  chooseFile: "Chọn các tập tin...",
  // "No file selected"
  noFileChosen: "Không có tập tin nào được chọn",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Kéo và thả tệp vào đây hoặc nhấp vào nút bên dưới để chọn tệp để tải lên.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Bạn muốn xóa dòng này?",
  // "This value should be unique."
  keyDuplicationError: "Giá trị này không nên bị trùng lặp.",
  // "Add Column"
  addColumn: "Thêm cột",
  // "Add Row"
  addRow: "Thêm dòng",
  // "Remove"
  removeRow: "Xóa",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Di chuyển hàng {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Không có hàng.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Hàng {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Thêm mới",
  // "Remove"
  removePanel: "Xóa",
  // [Auto-translated] "Show Details"
  showDetails: "Hiển thị chi tiết",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ẩn chi tiết",
  // "item"
  choices_Item: "mục",
  // [Auto-translated] "Choice option"
  choices_Choice: "Lựa chọn",
  // "Column"
  matrix_column: "Cột",
  // "Row"
  matrix_row: "Dòng",
  // [Auto-translated] "text"
  multipletext_itemname: "văn bản",
  // "The results are being saved on the server..."
  savingData: "Kết quả đang lưu lại trên hệ thống...",
  // "An error occurred and we could not save the results."
  savingDataError: "Có lỗi xảy ra và chúng ta không thể lưu kết quả.",
  // "The results were saved successfully!"
  savingDataSuccess: "Kết quả đã được lưu thành công!",
  // "Try again"
  saveAgainButton: "Thử lại",
  // "min"
  timerMin: "phút",
  // "sec"
  timerSec: "giây",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Bạn đã sử dụng {0} trên trang này và {1} trên toàn bộ.",
  // "You have spent {0} on this page."
  timerSpentPage: "Bạn đã sử dụng {0} trên trang.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Bạn đã sử dụng {0} trên toàn bộ.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Bạn đã sử dụng {0} / {1} trên trang này và {2} / {3} trên toàn bộ.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Bạn đã sử dụng {0} / {1} trên trang này.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Bạn đã sử dụng {0} / {1} trên toàn bộ.",
  // "Clear"
  clearCaption: "Xóa",
  // [Auto-translated] "Select"
  selectCaption: "Chọn",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Ký tên tại đây",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Không có chữ ký",
  // "Select File"
  chooseFileCaption: "Chọn tập tin",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Chụp ảnh",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Nhấp vào nút bên dưới để chụp ảnh bằng máy ảnh.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Kéo và thả hoặc chọn tệp để tải lên hoặc chụp ảnh bằng máy ảnh.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Thay thế tập tin",
  // "Remove this file"
  removeFileCaption: "Xóa tập tin",
  // "Yes"
  booleanCheckedLabel: "Có",
  // "No"
  booleanUncheckedLabel: "Không",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Bạn có chắc chắn muốn xóa tập tin này: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Bạn có chắc chắn muốn xóa toàn bộ tập tin?",
  // "Question Title"
  questionTitlePatternText: "Tiêu đề câu hỏi",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Hủy",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Áp dụng",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Đóng",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Nhập để tìm kiếm...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Không có dữ liệu để hiển thị",
  // [Auto-translated] "Loading..."
  loadingPage: "Đang tải...",
  // [Auto-translated] "Loading..."
  loadingData: "Đang tải...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Chưa có mục nhập.\nNhấp vào nút bên dưới để thêm mục mới.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Không có mục nhập",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Mục mới",
  // [Auto-translated] "More"
  more: "Xem thêm",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Tất cả các lựa chọn được chọn để xếp hạng",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Kéo các lựa chọn vào đây để xếp hạng chúng",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Thứ hạng của {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Hủy",
  // "Create \"{0}\" item..."
  createCustomItem: "Tạo mục \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Mục lục",
  // [Auto-translated] "Progress bar"
  progressbar: "Thanh tiến trình",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Trang {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Trống",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Không trống",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Bằng",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Không bằng",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Chứa",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Không chứa",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Bất kỳ giá trị nào trong số",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Không có giá trị nào trong số",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Tất cả",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Lớn hơn",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Nhỏ hơn",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Lớn hơn hoặc bằng",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Nhỏ hơn hoặc bằng",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Tất cả bộ lọc",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Tất cả bộ lọc: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Bộ lọc",
  // [Auto-translated] "Search"
  filterSearchLabel: "Tìm kiếm",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Tìm kiếm theo {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} hoặc {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, hoặc {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Xem thêm",
  // [Auto-translated] "Show Less"
  filterShowLess: "Hiển thị ít hơn",
  // [Auto-translated] "Clear All"
  filterClearAll: "Xóa tất cả",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Xóa {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Bộ lọc đặt sẵn",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Lưu thành...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Lưu",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Thêm \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Bộ lọc đặt sẵn",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Hiển thị {0} mục",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Hiển thị 1 mục",
  // [Auto-translated] "Show results"
  filterShowResults: "Xem kết quả",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Bộ lọc đặt sẵn mới",
  // [Auto-translated] "Preset name"
  filterPresetName: "Tên bộ lọc đặt sẵn",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Các trường để lọc",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Biểu thức lọc",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Nhập tên bộ lọc đặt sẵn.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Đã có bộ lọc đặt sẵn với tên này.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Chọn ít nhất một trường để lọc.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Chọn ít nhất một giá trị cho mỗi trường đã chọn.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Nhập một biểu thức.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Biểu thức này không hợp lệ.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Sử dụng một biểu thức",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Chọn các trường",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Gõ một biểu thức tại đây...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Chỉnh sửa bộ lọc đặt sẵn",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Xóa",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Thêm mới...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Chỉnh sửa mục đã chọn...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "Biểu thức {0}",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Chỉnh sửa...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Tìm kiếm trong bộ lọc và bộ lọc đặt sẵn",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Không tìm thấy gì, hãy thử các từ khóa khác nhau",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Tạo bộ lọc bằng AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Chỉnh sửa bộ lọc đặt sẵn bằng AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Mô tả bộ lọc bạn muốn...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Tạo bộ lọc",
  // [Auto-translated] "Edit"
  filterAiEdit: "Chỉnh sửa",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Đang tạo...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Đang chỉnh sửa...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI không thể tạo bộ lọc. Vui lòng thử lại.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI không thể tạo ra bộ lọc cho mô tả này.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "để chọn",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "để chọn/bỏ chọn",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "để điều hướng",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "để tiếp tục",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "để gửi",
  // [Auto-translated] "or"
  keyboardHintOrText: "hoặc",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "để xuống dòng",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "để đến tùy chọn tiếp theo",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "để di chuyển",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "để mở",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "để đóng",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "để in đậm",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "để in nghiêng",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "để gạch chân",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Định dạng",
  // [Auto-translated] "Bold"
  richTextBold: "In đậm",
  // [Auto-translated] "Italic"
  richTextItalic: "In nghiêng",
  // [Auto-translated] "Underline"
  richTextUnderline: "Gạch chân",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Gạch ngang",
  // [Auto-translated] "Link"
  richTextLink: "Liên kết",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Danh sách gạch đầu dòng",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Danh sách đánh số",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Xóa định dạng",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Tiêu đề liên kết",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Xóa liên kết",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Sao chép liên kết",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Chỉnh sửa liên kết",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// hoặc mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Nhập liên kết bắt đầu bằng http://, https:// hoặc mailto:"
};

setupLocale({ localeCode: "vi", strings: vietnameseSurveyStrings, nativeName: "Tiếng Việt", englishName: "Vietnamese" });