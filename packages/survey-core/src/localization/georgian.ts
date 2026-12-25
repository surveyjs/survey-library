import { setupLocale } from "survey-core";

export var georgianSurveyStrings = {
  // "Previous"
  pagePrevText: "უკან",
  // "Next"
  pageNextText: "შემდეგ",
  // [Auto-translated] "First"
  pageFirstText: "პირველი",
  // [Auto-translated] "Last"
  pageLastText: "ბოლო",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "აირჩიეთ გვერდი",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "დალაგება {0} მიხედვით",
  // [Auto-translated] "High - Low"
  sortHighLowText: "მაღალი - დაბალი",
  // [Auto-translated] "Low - High"
  sortLowHighText: "დაბალი - მაღალი",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "ანბანი, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "ანბანი, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "ახალი პირველი",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "უძველესი პირველი",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "დალაგებულია {0} მიხედვით",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, შემდეგ {1}",
  // [Auto-translated] "Sort by"
  sortByText: "დალაგება",
  // [Auto-translated] "Default"
  sortDefaultText: "ნაგულისხმევი",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "დალაგების ველი",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "დალაგების მიზნით",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "დალაგების დონის დამატება",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "წაშლა დალაგების დონის {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "ველის დალაგება {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "შეკვეთის დალაგება {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "ყველა დალაგების დონის ჩვენება",
  // [Auto-translated] "Add New"
  sortAddNewText: "ახლის დამატება",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "დალაგების დონის {0} გადატანა",
  // "Complete"
  completeText: "დასრულება",
  // [Auto-translated] "Preview"
  previewText: "გადახედვა",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "წინასწარი ნახვა",
  // [Auto-translated] "Edit"
  editText: "რედაქტირება",
  // [Auto-translated] "Start"
  startSurveyText: "დაქოქვა",
  // [Auto-translated] "Please leave a comment"
  commentText: "გთხოვთ დატოვოთ კომენტარი",
  // "Other (describe)"
  otherItemText: "სხვა (გთხოვთ მიუთითეთ)",
  // [Auto-translated] "None"
  noneItemText: "არცერთი",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "უარი პასუხზე",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "არ ვიცი",
  // [Auto-translated] "Select All"
  selectAllItemText: "ყველას მონიშნა",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "ყველას არჩევა",
  // "Page {0} of {1}"
  progressText: "გვერდი {0} / {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1} {0}",
  // [Auto-translated] "{0} of {1}"
  panelDynamicProgressText: "{1} {0}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // [Auto-translated] "Answered {0}/{1} questions"
  questionsProgressText: "უპასუხეთ {0}/{1} კითხვებს",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "კითხვა {0}/{1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "არცერთი კითხვა არ არის.",
  // "Thank you for completing the survey"
  completingSurvey: "გმადლობთ კითხვარის შევსებისთვის!",
  // [Auto-translated] "You have already completed this survey."
  completingSurveyBefore: "თქვენ უკვე დაასრულეთ ეს გამოკითხვა.",
  // "Loading Survey..."
  loadingSurvey: "ჩატვირთვა სერვერიდან...",
  // "Select..."
  placeholder: "არჩევა...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "აირჩიეთ...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "აირჩიეთ...",
  // [Auto-translated] "value"
  value: "ღირებულება",
  // "Response required."
  requiredError: "გთხოვთ უპასუხეთ კითხვას.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "გასაგრძელებლად უნდა აირჩიოთ დიახ.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "მნიშვნელობა არასწორია.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "მნიშვნელობა შეიცავს უცნობ კლავიშებს: {0}.",
  // [Auto-translated] "Response required: answer at least one question."
  requiredErrorInPanel: "საჭიროა პასუხი: უპასუხეთ მინიმუმ ერთ კითხვას.",
  // [Auto-translated] "Response required: answer questions in all rows."
  requiredInAllRowsError: "საჭიროა პასუხი: უპასუხეთ კითხვებს ყველა რიგში.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "თითოეულ რიგს უნდა ჰქონდეს უნიკალური მნიშვნელობა.",
  // "The value should be numeric."
  numericError: "პასუხი უნდა იყოს რიცხვი.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "ღირებულება არ უნდა იყოს ნაკლები {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "გთხოვთ, შეიყვანოთ მნიშვნელობა, რომელიც შეესაბამება ნაბიჯის ზომას {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "ღირებულება არ უნდა იყოს {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "არასწორი შეყვანა",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "ნომრები არ არის დაშვებული.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "გთხოვთ, შეავსოთ მნიშვნელობა საჭირო ფორმატის შესატყვისად.",
  // "Please enter at least {0} character(s)."
  textMinLength: "გთხოვთ შეიყვანეთ არანაკლებ {0} სიმბოლო.",
  // [Auto-translated] "Please enter no more than {0} character(s)."
  textMaxLength: "გთხოვთ, შეიყვანოთ არაუმეტეს {0} სიმბოლო(ებ)ი.",
  // [Auto-translated] "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "გთხოვთ, შეიყვანოთ მინიმუმ {0} და არაუმეტეს {1} სიმბოლო.",
  // [Auto-translated] "Please fill in at least {0} row(s)."
  minRowCountError: "გთხოვთ შეავსოთ მინიმუმ {0} რიგი( ებ)ი.",
  // "Please select at least {0} option(s)."
  minSelectError: "გთხოვთ აირჩიეთ არანაკლებ {0} ვარიანტი.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "გთხოვთ აირჩიეთ არაუმეტეს {0} ვარიანტი.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' უნდა იყოს მეტი ან ტოლი, ვიდრე {1}, და ნაკლები ან ტოლი ვიდრე {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' უნდა იყოს მეტი ან ტოლი ვიდრე {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' უნდა იყოს ნაკლები ან ტოლი ვიდრე {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "გთხოვთ შეიყვანოთ ელ. ფოსტის რეალური მისამართი.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "გამოთქმა: {0} უნდა დაბრუნდეს \"ჭეშმარიტი\".",
  // [Auto-translated] "The request returned error '{0}'. {1}"
  urlRequestError: "მოთხოვნა დაუბრუნდა შეცდომას '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "მოთხოვნამ დაუბრუნა ცარიელი მონაცემები ან \"ბილიკის\" ქონება არასწორია",
  // [Auto-translated] "The file size should not exceed {0}."
  exceedMaxSize: "ფაილის ზომა არ უნდა აღემატებოდეს {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "ბაიტი, კბ, მბ, გბ, ტუბერკულოზი",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "ფაილების მაქსიმალური რაოდენობა, რომლის ატვირთვაც შეგიძლიათ, არის {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "ფაილების ატვირთვა შეუძლებელია. გთხოვთ, დაამატოთ დამმუშავებელი 'onUploadFiles' ღონისძიებისთვის.",
  // [Auto-translated] "Response required: enter another value."
  otherRequiredError: "საჭიროა პასუხი: შეიყვანეთ სხვა მნიშვნელობა.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "მნიშვნელობა \"{0}\" არ არის ერთ-ერთი ხელმისაწვდომი არჩევანი.",
  // [Auto-translated] "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "თქვენი ფაილი ატვირთვაა. გთხოვთ დაელოდოთ რამდენიმე წამს და კიდევ სცადოთ.",
  // [Auto-translated] "Loading..."
  loadingFile: "იტვირთება...",
  // [Auto-translated] "Choose file(s)..."
  chooseFile: "აირჩიეთ ფაილი...",
  // [Auto-translated] "No file selected"
  noFileChosen: "ფაილი არ არის არჩეული",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "გადაიტანეთ და ჩამოაგდეთ ფაილი აქ ან დააჭირეთ ქვემოთ მოცემულ ღილაკს, რომ აირჩიოთ ფაილი ასატვირთად.",
  // [Auto-translated] "Are you sure you want to delete this record?"
  confirmDelete: "დარწმუნებული ხართ, რომ გსურთ ამ ჩანაწერის წაშლა?",
  // [Auto-translated] "This value should be unique."
  keyDuplicationError: "ეს მნიშვნელობა უნდა იყოს უნიკალური.",
  // [Auto-translated] "Add Column"
  addColumn: "სვეტის დამატება",
  // [Auto-translated] "Add Row"
  addRow: "რიგის დამატება",
  // [Auto-translated] "Remove"
  removeRow: "წაშლა",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "მწკრივი {0} გადატანა",
  // [Auto-translated] "There are no rows."
  noRowsText: "რიგები არ არის.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Row {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // [Auto-translated] "Add new"
  addPanel: "ახალი დამატება",
  // [Auto-translated] "Remove"
  removePanel: "წაშლა",
  // [Auto-translated] "Show Details"
  showDetails: "დეტალების ჩვენება",
  // [Auto-translated] "Hide Details"
  hideDetails: "დეტალების დამალვა",
  // [Auto-translated] "item"
  choices_Item: "ნივთი",
  // [Auto-translated] "Choice option"
  choices_Choice: "არჩევანის ვარიანტი",
  // [Auto-translated] "Column"
  matrix_column: "სვეტი",
  // [Auto-translated] "Row"
  matrix_row: "რიგი",
  // [Auto-translated] "text"
  multipletext_itemname: "ტექსტი",
  // [Auto-translated] "The results are being saved on the server..."
  savingData: "შედეგები ინახება სერვერზე...",
  // [Auto-translated] "An error occurred and we could not save the results."
  savingDataError: "დაფიქსირდა შეცდომა და შედეგი ვერ შევინახავდით.",
  // [Auto-translated] "The results were saved successfully!"
  savingDataSuccess: "შედეგები წარმატებით გადაარჩინეს!",
  // [Auto-translated] "Try again"
  saveAgainButton: "კიდევ სცადე",
  // [Auto-translated] "min"
  timerMin: "წთ",
  // [Auto-translated] "sec"
  timerSec: "წმ",
  // [Auto-translated] "You have spent {0} on this page and {1} in total."
  timerSpentAll: "თქვენ დახარჯეთ {0} ამ გვერდზე და ჯამში {1}.",
  // [Auto-translated] "You have spent {0} on this page."
  timerSpentPage: "თქვენ {0} დახარჯეთ ამ გვერდზე.",
  // [Auto-translated] "You have spent {0} in total."
  timerSpentSurvey: "თქვენ სულ {0} დახარჯეთ.",
  // [Auto-translated] "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "თქვენ დახარჯეთ {1} {0} ამ გვერდზე და ჯამში {3} {2}.",
  // [Auto-translated] "You have spent {0} of {1} on this page."
  timerLimitPage: "თქვენ ამ გვერდზე {1} {0} დახარჯეთ.",
  // [Auto-translated] "You have spent {0} of {1} in total."
  timerLimitSurvey: "თქვენ სულ {1} {0} დახარჯეთ.",
  // [Auto-translated] "Clear"
  clearCaption: "მოწმენდილი ცა",
  // [Auto-translated] "Select"
  selectCaption: "აირჩიე",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "შესვლა აქ",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "ხელმოწერა არ არის",
  // [Auto-translated] "Select File"
  chooseFileCaption: "აირჩიეთ ფაილი",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "გადაიღეთ ფოტო",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "დააჭირეთ ქვემოთ მოცემულ ღილაკს, რომ გადაიღოთ ფოტო კამერის გამოყენებით.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "გადაიტანეთ და ჩამოაგდეთ ან შეარჩიეთ ფაილი კამერის გამოყენებით ფოტოს ასატვირთად ან გადასაღებად.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "ფაილის შეცვლა",
  // [Auto-translated] "Remove this file"
  removeFileCaption: "ამ ფაილის წაშლა",
  // [Auto-translated] "Yes"
  booleanCheckedLabel: "დიახ",
  // [Auto-translated] "No"
  booleanUncheckedLabel: "არა",
  // [Auto-translated] "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "დარწმუნებული ხართ, რომ გსურთ ამ ფაილის წაშლა: {0}?",
  // [Auto-translated] "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "დარწმუნებული ხართ, რომ გსურთ ყველა ფაილის წაშლა?",
  // [Auto-translated] "Question Title"
  questionTitlePatternText: "კითხვის სათაური",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "გაუქმება",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "მიღება",
  // [Auto-translated] "Close"
  popupCloseButtonText: "დახურვა",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "ჩაწერეთ ძებნა...",
  // [Auto-translated] "No data to display"
  emptyMessage: "მონაცემები არ არის საჩვენებლად",
  // [Auto-translated] "Loading..."
  loadingPage: "იტვირთება...",
  // [Auto-translated] "Loading..."
  loadingData: "იტვირთება...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "ჯერ არ არის ჩანაწერები.\nდააჭირეთ ქვემოთ მოცემულ ღილაკს, რომ დაამატოთ ახალი ჩანაწერი.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "ჩანაწერები არ არის",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "ახალი პანელი",
  // [Auto-translated] "More"
  more: "სრულად",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "კარგი",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "ყველა არჩევანი შეირჩევა რეიტინგისთვის",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "გადაიტანეთ არჩევანი აქ, რომ დაასახელოთ ისინი",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "რეიტინგი {0}",
  // [Auto-translated] "OK"
  ok: "კარგი",
  // [Auto-translated] "Cancel"
  cancel: "გაუქმება",
  // "Create \"{0}\" item..."
  createCustomItem: "შექმენით \"{0}\" ელემენტი...",
  // [Auto-translated] "Table of contents"
  toc: "სარჩევი",
  // [Auto-translated] "Progress bar"
  progressbar: "პროგრესის ბარი",
  // [Auto-translated] "Page {0}"
  progressbarPage: "გვერდი {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "ცარიელი",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "არ არის ცარიელი",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "ტოლია",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "არ უდრის",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "შეიცავს",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "არ შეიცავს",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "ნებისმიერი",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "არცერთი",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "ყველა",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "მეტია ვიდრე",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "ნაკლები ვიდრე",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "მეტია ან ტოლია",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "ნაკლები ან ტოლია",
  // [Auto-translated] "All Filters"
  filterAllFilters: "ყველა ფილტრი",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "ყველა ფილტრი: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "ფილტრები",
  // [Auto-translated] "Search"
  filterSearchLabel: "ძებნა",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "ძებნა {0} მიხედვით",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} თუ {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, ან {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "მეტის ჩვენება",
  // [Auto-translated] "Show Less"
  filterShowLess: "ნაკლების ჩვენება",
  // [Auto-translated] "Clear All"
  filterClearAll: "წაშლა",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "სუფთა {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "ფილტრის პრესეტები",
  // [Auto-translated] "Save as..."
  filterSaveAs: "შეინახეთ როგორც...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "შენახვა",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "დაამატეთ \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "ფილტრის პრესეტები",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0} ელემენტის ჩვენება",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "აჩვენე 1 ნივთი",
  // [Auto-translated] "Show results"
  filterShowResults: "შედეგების ჩვენება",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "ახალი ფილტრის პრესეტი",
  // [Auto-translated] "Preset name"
  filterPresetName: "პრესეტის სახელი",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "ველები, რომლითაც უნდა ფილტრირდეს",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "ფილტრის გამოსახულება",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "შეიყვანეთ წინასწარ განსაზღვრული სახელი.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "ამ სახელით წინასწარ განსაზღვრული პარამეტრი უკვე არსებობს.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "აირჩიეთ მინიმუმ ერთი ველი ფილტრაციისთვის.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "აირჩიეთ მინიმუმ ერთი მნიშვნელობა თითოეული არჩეული ველისთვის.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "შეიყვანეთ გამოსახულება.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "გამოთქმა არ არის ვალიდური.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "გამოიყენეთ გამოსახულება",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "აირჩიეთ ველები",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "შეიყვანეთ გამოსახულება აქ...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "ფილტრის პრესეტის რედაქტირება",
  // [Auto-translated] "Delete"
  filterDeletePreset: "წაშლა",
  // [Auto-translated] "Add New..."
  filterAddPreset: "დამატება ახალი...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "რედაქტირება არჩეულია...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} გამოხატულება",
  // [Auto-translated] "Edit..."
  filterEditExpression: "რედაქტირება...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "ძებნა ფილტრებსა და პრესეტებში",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "არაფერი ვიპოვეთ, სცადეთ სხვადასხვა საკვანძო სიტყვები",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "შექმენით ფილტრი AI-ით",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "პრესეტის რედაქტირება AI-ით",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "აღწერეთ ფილტრი, რომელიც გსურთ...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "ფილტრის გენერირება",
  // [Auto-translated] "Edit"
  filterAiEdit: "რედაქტირება",
  // [Auto-translated] "Generating..."
  filterAiCreating: "გენერაცია...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "რედაქტირება...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI-ს ფილტრის შექმნა არ შეეძლო. კიდევ სცადე.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "ხელოვნური ინტელექტი ვერ შექმნა ამ აღწერის ფილტრი.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "ასარჩევად",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "გადართვა",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "ნავიგაცია",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "გაგრძელება",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "წარადგინა",
  // [Auto-translated] "or"
  keyboardHintOrText: "ან",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "ახალი ხაზისთვის",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "შემდეგ ვარიანტზე",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "გადაადგილება",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "გახსნა",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "დახურვა",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "თამამი",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "დახრილი შრიფტისთვის",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "ხაზგასასმელად",
  // [Auto-translated] "Formatting"
  richTextToolbar: "ფორმატირება",
  // [Auto-translated] "Bold"
  richTextBold: "მტკიცე",
  // [Auto-translated] "Italic"
  richTextItalic: "კურსივით",
  // [Auto-translated] "Underline"
  richTextUnderline: "ხაზგასმა",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "გადაკვეთა",
  // [Auto-translated] "Link"
  richTextLink: "ბმული",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "წერტილოვანი სია",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "ნომრირებული სია",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "სუფთა ფორმატირება",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "ბმულის სათაური",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "ბმულის წაშლა",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "ბმულის კოპირება",
  // [Auto-translated] "Edit link"
  richTextEditLink: "ბმულის რედაქტირება",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// ან mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "შეიყვანეთ ბმული, რომელიც იწყება http://, https:// ან mailto-თი:"
};

setupLocale({ localeCode: "ka", strings: georgianSurveyStrings, nativeName: "ქართული", englishName: "Georgian" });