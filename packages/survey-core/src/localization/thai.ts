import { setupLocale } from "survey-core";

export var thaiStrings = {
  // "Previous"
  pagePrevText: "ก่อนหน้า",
  // "Next"
  pageNextText: "ถัดไป",
  // [Auto-translated] "First"
  pageFirstText: "อันดับแรก",
  // [Auto-translated] "Last"
  pageLastText: "สุดท้าย",
  // [Auto-translated] "of {0}"
  pagerTotalText: "ของ{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "เลือกหน้า",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "เรียงตาม{0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "สูง - ต่ํา",
  // [Auto-translated] "Low - High"
  sortLowHighText: "ต่ํา - สูง",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "ตัวอักษร, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "ตัวอักษร, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "ใหม่ล่าสุดก่อน",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "คนแรกที่เก่าแก่ที่สุด",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "เรียงตาม{0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0} แล้วก็{1}",
  // [Auto-translated] "Sort by"
  sortByText: "เรียงตาม",
  // [Auto-translated] "Default"
  sortDefaultText: "ค่าเริ่มต้น",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "ฟิลด์เรียงลําดับ",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "ลําดับการจัดเรียง",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "เพิ่มระดับการจัดเรียง",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "ลบระดับการจัดเรียง{0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "ฟิลด์เรียงลําดับ {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "เรียงลําดับ{0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "แสดงระดับการจัดเรียงทั้งหมด",
  // [Auto-translated] "Add New"
  sortAddNewText: "เพิ่มใหม่",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "ย้ายระดับการจัดเรียง{0}",
  // "Complete"
  completeText: "สำเร็จ",
  // "Preview"
  previewText: "ดูตัวอย่าง",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "ตัวอย่าง",
  // "Edit"
  editText: "แก้ไข",
  // "Start"
  startSurveyText: "เริ่ม",
  // [Auto-translated] "Please leave a comment"
  commentText: "กรุณาแสดงความคิดเห็น",
  // "Other (describe)"
  otherItemText: "อื่นๆ (โปรดระบุ)",
  // "None"
  noneItemText: "ไม่มี",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "ปฏิเสธที่จะตอบ",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "ไม่ทราบ",
  // "Select All"
  selectAllItemText: "เลือกทั้งหมด",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "ยกเลิกการเลือกทั้งหมด",
  // "Page {0} of {1}"
  progressText: "หน้าที่ {0} จาก {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} of {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "รายการที่ {0} จาก {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "แผง {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "คำตอบที่ {0}/{1} จำนวนคำถาม",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "คำถาม {0} จาก {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "ไม่มีหน้าเพจที่มองเห็น หรือ คำถามใน survey นี้",
  // "Thank you for completing the survey"
  completingSurvey: "ขอบคุณที่ทำ survey จนเสร็จ",
  // "You have already completed this survey."
  completingSurveyBefore: "รายการของเราแสดงว่าคุณได้ทำ survey เสร็จเรียบร้อยแล้ว",
  // "Loading Survey..."
  loadingSurvey: "กำลังโหลด Survey...",
  // "Select..."
  placeholder: "เลือก...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "เลือก   ",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "เลือก   ",
  // "value"
  value: "ข้อมูล",
  // "Response required."
  requiredError: "กรุณาตอบคำถาม",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "คุณต้องเลือก ใช่ เพื่อดําเนินการต่อ",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "ค่านั้นไม่ถูกต้อง",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "ค่านี้มีคีย์ที่ไม่รู้จัก: {0}",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "กรุณาตอบขั้นต่ำหนึ่งคำถาม",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "กรุณาตอบคำถามในทุกๆแถว",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "แต่ละแถวต้องมีค่าที่ไม่ซ้ํากัน",
  // "The value should be numeric."
  numericError: "ข้อมูลที่ใส่ต้องเป็นตัวเลข",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "ค่าไม่ควรน้อยกว่า {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "โปรดป้อนค่าที่ตรงกับขนาดขั้นตอนของ {0}",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "ค่าไม่ควรเกิน{0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "อินพุตไม่ถูกต้อง",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "ไม่อนุญาตให้ใช้หมายเลข",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "โปรดกรอกค่าให้ตรงกับรูปแบบที่ต้องการ",
  // "Please enter at least {0} character(s)."
  textMinLength: "กรุณาใส่ขั้นต่ำจำนวน {0} ตัวอักษร",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "กรุณาใส่ไม่เกินจำนวน {0} ตัวอักษร",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "กรุณาใส่ขั้นต่ำจำนวน {0} และไม่เกินจำนวน {1} ตัวอักษร",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "กรุณาใส่ขั้นต่ำจำนวน {0} แถว",
  // "Please select at least {0} option(s)."
  minSelectError: "กรุณาเลือกอย่างน้อย {0} รายการ",
  // "Please select no more than {0} option(s)."
  maxSelectError: "กรุณาเลือกไม่เกิน {0} รายการ",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' ต้องมากกว่าหรือเท่ากับ {1} และน้อยกว่าหรือเท่ากับ {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' ต้องมากกว่าหรือเท่ากับ {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' น้อยกว่าหรือเท่ากับ {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "กรุณาใส่อีเมล์แอดเดรสที่ถูกต้อง",
  // "The expression: {0} should return 'true'."
  invalidExpression: "The expression: {0} ต้องรีเทิร์น 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "รีเควสรีเทิร์น error '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "รีเควสรีเทิร์นข้อมูลว่างเปล่า หรือ 'path' property ไม่ถูกต้อง",
  // "The file size should not exceed {0}."
  exceedMaxSize: "ขนาดไฟล์ต้องไม่เกิน {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "ไบต์, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "จํานวนไฟล์สูงสุดที่คุณสามารถอัปโหลดได้คือ {0}",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "ไม่สามารถอัปโหลดไฟล์ได้ โปรดเพิ่มตัวจัดการสําหรับเหตุการณ์ 'onUploadFiles'",
  // "Response required: enter another value."
  otherRequiredError: "กรุณาใส่ค่าอื่น",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "ค่า '{0}' ไม่ใช่ตัวเลือกที่มีอยู่",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "ไฟล์ของคุณกำลังอัพโหลดอยู่. กรุณารอสักครู่แล้วทำการลองอีกครั้ง",
  // "Loading..."
  loadingFile: "กำลังโหลด...",
  // "Choose file(s)..."
  chooseFile: "เลือกไฟล์...",
  // "No file selected"
  noFileChosen: "ไม่ไฟล์ที่เลือก",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "ลากและวางไฟล์ที่นี่หรือคลิกปุ่มด้านล่างเพื่อเลือกไฟล์ที่จะอัปโหลด",
  // "Are you sure you want to delete this record?"
  confirmDelete: "คุณต้องการลบรายการนี้จริงหรือไม่?",
  // "This value should be unique."
  keyDuplicationError: "ข้อมูลนี้ต้องเป็น unique.",
  // "Add Column"
  addColumn: "เพิ่มคอลัมน์",
  // "Add Row"
  addRow: "เพิ่มแถว",
  // "Remove"
  removeRow: "ลบ",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "ย้ายแถว{0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "ไม่มีแถว",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "แถว {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "เพิ่ม",
  // "Remove"
  removePanel: "ลบ",
  // [Auto-translated] "Show Details"
  showDetails: "แสดงรายละเอียด",
  // [Auto-translated] "Hide Details"
  hideDetails: "ซ่อนรายละเอียด",
  // "item"
  choices_Item: "ชิ้น",
  // [Auto-translated] "Choice option"
  choices_Choice: "ตัวเลือกตัวเลือก",
  // "Column"
  matrix_column: "คอลัมน์",
  // "Row"
  matrix_row: "แถว",
  // [Auto-translated] "text"
  multipletext_itemname: "ข้อความ",
  // "The results are being saved on the server..."
  savingData: "ผลลัพท์กำลังบันทึกลงที่เซิร์ฟเวอร์...",
  // "An error occurred and we could not save the results."
  savingDataError: "มีความผิดพลาดเกิดขึ้นส่งผลให้ไม่สามารถบันทึกผลได้",
  // "The results were saved successfully!"
  savingDataSuccess: "บันทึกสำเร็จแล้ว",
  // "Try again"
  saveAgainButton: "รบกวนลองอีกครั้ง",
  // "min"
  timerMin: "นาที",
  // "sec"
  timerSec: "วินาที",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "คุณใช้เวลา {0} บนหน้านี้และ {1} รวมทั้งหมด",
  // "You have spent {0} on this page."
  timerSpentPage: "คุณใช้เวลา {0} บนหน้านี้",
  // "You have spent {0} in total."
  timerSpentSurvey: "คุณใช้เวลา {0} รวมทั้งหมด",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "คุณใช้เวลา {0} ของ {1} บนหน้านี้และ {2} ของ {3} รวมทั้งหมด",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "คุณใช้เวลา {0} ของ {1} บนหน้านี้",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "คุณใช้เวลา {0} ของ {1} รวมทั้งหมด",
  // "Clear"
  clearCaption: "เคลียร์",
  // [Auto-translated] "Select"
  selectCaption: "เลือก",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "ลงชื่อที่นี่",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "ไม่มีลายเซ็น",
  // "Select File"
  chooseFileCaption: "เลือกไฟล์",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "ถ่ายรูป",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "คลิกปุ่มด้านล่างเพื่อถ่ายภาพโดยใช้กล้อง",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "ลากและวางหรือเลือกไฟล์ที่จะอัปโหลดหรือถ่ายภาพโดยใช้กล้อง",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "แทนที่ไฟล์",
  // "Remove this file"
  removeFileCaption: "นำไฟล์นี้ออก",
  // "Yes"
  booleanCheckedLabel: "ใช่",
  // "No"
  booleanUncheckedLabel: "ไม่ใช่",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "คุณแน่ใจที่จะนำไฟล์นี้ออกใช่หรือไม่: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "คุณแน่ใจที่จะนำไฟล์ทั้งหมดออกใช่หรือไม่",
  // "Question Title"
  questionTitlePatternText: "ชื่อคำถาม",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "ยกเลิก",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "ใช้",
  // [Auto-translated] "Close"
  popupCloseButtonText: "ปิด",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "พิมพ์เพื่อค้นหา...",
  // [Auto-translated] "No data to display"
  emptyMessage: "ไม่มีข้อมูลที่จะแสดง",
  // [Auto-translated] "Loading..."
  loadingPage: "การโหลด   ",
  // [Auto-translated] "Loading..."
  loadingData: "การโหลด   ",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "ยังไม่มีรายการ\nคลิกปุ่มด้านล่างเพื่อเพิ่มรายการใหม่",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "ไม่มีรายการ",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "แผงใหม่",
  // [Auto-translated] "More"
  more: "อีก",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "ตกลง, ได้",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "ตัวเลือกทั้งหมดถูกเลือกสําหรับการจัดอันดับ",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "ลากตัวเลือกที่นี่เพื่อจัดอันดับ",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "อันดับสําหรับ {0}",
  // [Auto-translated] "OK"
  ok: "ตกลง, ได้",
  // [Auto-translated] "Cancel"
  cancel: "ยกเลิก",
  // "Create \"{0}\" item..."
  createCustomItem: "สร้างรายการ \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "สารบัญ",
  // [Auto-translated] "Progress bar"
  progressbar: "แถบความคืบหน้า",
  // [Auto-translated] "Page {0}"
  progressbarPage: "หน้า {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "ว่างเปล่า",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "ไม่ว่างเปล่า",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "เท่าเทียมกัน",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "ไม่เท่ากับ",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "ประกอบด้วย",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "ไม่มี",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "หนึ่งใน",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "ไม่มีเลย",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "ทั้งหมด",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "มากกว่า",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "น้อยกว่า",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "มากกว่าหรือเท่ากับ",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "น้อยกว่าหรือเท่ากับ",
  // [Auto-translated] "All Filters"
  filterAllFilters: "ตัวกรองทั้งหมด",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "ตัวกรองทั้งหมด: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "ตัวกรอง",
  // [Auto-translated] "Search"
  filterSearchLabel: "ค้นหา",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "ค้นหาตาม{0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0}หรือ{1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} หรือ{1}",
  // [Auto-translated] "Show More"
  filterShowMore: "แสดงเพิ่มเติม",
  // [Auto-translated] "Show Less"
  filterShowLess: "แสดงน้อยลง",
  // [Auto-translated] "Clear All"
  filterClearAll: "ล้างทั้งหมด",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "เคลียร์{0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "ตัวกรองที่ตั้งไว้ล่วงหน้า",
  // [Auto-translated] "Save as..."
  filterSaveAs: "บันทึกเป็น...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "บันทึก",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "เพิ่ม \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "ตัวกรองที่ตั้งไว้ล่วงหน้า",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "แสดงรายการ{0}",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "แสดง 1 รายการ",
  // [Auto-translated] "Show results"
  filterShowResults: "แสดงผลลัพธ์",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "การตั้งค่าตัวกรองใหม่",
  // [Auto-translated] "Preset name"
  filterPresetName: "ชื่อที่ตั้งไว้ล่วงหน้า",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "ฟิลด์ที่จะกรองตาม",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "นิพจน์กรอง",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "ป้อนชื่อที่ตั้งไว้ล่วงหน้า",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "มีพรีเซ็ตที่ใช้ชื่อนี้อยู่แล้ว",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "เลือกอย่างน้อยหนึ่งฟิลด์เพื่อกรอง",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "เลือกค่าอย่างน้อยหนึ่งค่าสําหรับแต่ละฟิลด์ที่เลือก",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "กรอกนิพจน์",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "นิพจน์นี้ไม่ถูกต้อง",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "ใช้นิพจน์",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "เลือกฟิลด์",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "พิมพ์นิพจน์ที่นี่...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "แก้ไขการตั้งค่าตัวกรองล่วงหน้า",
  // [Auto-translated] "Delete"
  filterDeletePreset: "ลบ",
  // [Auto-translated] "Add New..."
  filterAddPreset: "เพิ่มใหม่...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "แก้ไขที่เลือก...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} การแสดงออก",
  // [Auto-translated] "Edit..."
  filterEditExpression: "แก้ไข...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "ค้นหาในตัวกรองและการตั้งค่าล่วงหน้า",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "ไม่พบอะไรเลย ลองใช้คีย์เวิร์ดต่าง ๆ ดู",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "สร้างตัวกรองด้วย AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "แก้ไขพรีเซ็ตด้วย AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "อธิบายฟิลเตอร์ที่คุณต้องการ...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "สร้างตัวกรอง",
  // [Auto-translated] "Edit"
  filterAiEdit: "แก้ไข",
  // [Auto-translated] "Generating..."
  filterAiCreating: "กําลังสร้าง...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "กําลังตัดต่อ...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI ไม่สามารถสร้างตัวกรองได้ลองใหม่อีกครั้ง",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI ไม่สามารถสร้างตัวกรองสําหรับคําอธิบายนี้ได้",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "เพื่อเลือก",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "สลับ",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "นําทาง",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "ดําเนินการต่อ",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "ส่ง",
  // [Auto-translated] "or"
  keyboardHintOrText: "หรือ",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "สําหรับสายใหม่",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "ไปยังตัวเลือกถัดไป",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "ย้าย",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "เปิด",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "ปิด",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "สําหรับตัวหนา",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "สําหรับตัวเอียง",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "ขีดเส้นใต้",
  // [Auto-translated] "Formatting"
  richTextToolbar: "การจัดรูปแบบ",
  // [Auto-translated] "Bold"
  richTextBold: "ตัวหนา",
  // [Auto-translated] "Italic"
  richTextItalic: "ตัวเอียง",
  // [Auto-translated] "Underline"
  richTextUnderline: "ขีดเส้นใต้",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "การขีดฆ่า",
  // [Auto-translated] "Link"
  richTextLink: "ลิงก์",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "รายการหัวข้อย่อย",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "รายการหมายเลข",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "ล้างการจัดรูปแบบ",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "ลิงก์ชื่อเรื่อง",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "ลบลิงก์",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "คัดลอกลิงก์",
  // [Auto-translated] "Edit link"
  richTextEditLink: "แก้ไขลิงก์",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// หรือ mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "ป้อนลิงก์ที่ขึ้นต้นด้วย http://, https:// หรือ mailto:"
};

setupLocale({ localeCode: "th", strings: thaiStrings, nativeName: "ไทย", englishName: "Thai" });