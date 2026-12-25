import { setupLocale } from "survey-core";

export var greekSurveyStrings = {
  // "Previous"
  pagePrevText: "Προηγούμενο",
  // "Next"
  pageNextText: "Επόμενο",
  // [Auto-translated] "First"
  pageFirstText: "Πρώτα",
  // [Auto-translated] "Last"
  pageLastText: "Τελευταία",
  // [Auto-translated] "of {0}"
  pagerTotalText: "της {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Επιλογή Σελίδας",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ταξινόμηση κατά {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Υψηλή - Χαμηλή",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Χαμηλή - Υψηλή",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Αλφάβητο, Α - Ω",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Αλφάβητο, Ω - Α",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Πρώτα τα νεότερα",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Πρώτα τα παλαιότερα",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Ταξινόμηση κατά {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, μετά από {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ταξινόμηση ανά",
  // [Auto-translated] "Default"
  sortDefaultText: "Προεπιλογή",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Πεδίο ταξινόμησης",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Σειρά ταξινόμησης",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Προσθήκη επιπέδου ταξινόμησης",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Κατάργηση {0} επιπέδου ταξινόμησης",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Ταξινόμηση πεδίου {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Σειρά ταξινόμησης {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Εμφάνιση όλων των επιπέδων ταξινόμησης",
  // [Auto-translated] "Add New"
  sortAddNewText: "Προσθήκη νέου",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Μετακίνηση επιπέδου ταξινόμησης {0}",
  // "Complete"
  completeText: "Ολοκλήρωση",
  // "Preview"
  previewText: "Προεπισκόπηση",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Προεπισκόπηση",
  // "Edit"
  editText: "Επεξεργασία",
  // "Start"
  startSurveyText: "Αρχή",
  // [Auto-translated] "Please leave a comment"
  commentText: "Παρακαλώ αφήστε ένα σχόλιο",
  // "Other (describe)"
  otherItemText: "Άλλο (παρακαλώ διευκρινίστε)",
  // "None"
  noneItemText: "Κανένας",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Αρνηθείτε να απαντήσετε",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Δεν ξέρω",
  // "Select All"
  selectAllItemText: "Επιλογή όλων",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Αποεπιλογή όλων",
  // "Page {0} of {1}"
  progressText: "Σελίδα {0} από {1}",
  // "{0} of {1}"
  indexText: "{0} από {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Εγγραφή {0} από {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Πίνακας {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Απαντήθηκαν {0} / {1} ερωτήσεις",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Ερώτηση {0} από {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Δεν υπάρχει καμία ορατή σελίδα ή ορατή ερώτηση σε αυτό το ερωτηματολόγιο.",
  // "Thank you for completing the survey"
  completingSurvey: "Ευχαριστούμε για την συμπλήρωση αυτού του ερωτηματολογίου!",
  // "You have already completed this survey."
  completingSurveyBefore: "Τα αρχεία μας δείχνουν ότι έχετε ήδη ολοκληρώσει αυτήν την έρευνα.",
  // "Loading Survey..."
  loadingSurvey: "Το ερωτηματολόγιο φορτώνεται απο το διακομιστή...",
  // "Select..."
  placeholder: "Επιλέξτε...",
  // "Select..."
  ratingOptionsCaption: "Πατήστε για να βαθμολογήσετε εδώ...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Διαλέγω...",
  // "value"
  value: "τιμή",
  // "Response required."
  requiredError: "Παρακαλώ απαντήστε στην ερώτηση.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Πρέπει να επιλέξετε Ναι για να συνεχίσετε.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Η τιμή είναι λανθασμένη.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Η τιμή περιέχει άγνωστα κλειδιά: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Απαντήστε σε τουλάχιστον μία ερώτηση.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Παρακαλώ απαντήστε τις ερωτήσεις σε όλες τις γραμμές.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Κάθε γραμμή πρέπει να έχει μια μοναδική τιμή.",
  // "The value should be numeric."
  numericError: "Η τιμή πρέπει να είναι αριθμητική.",
  // "The value should not be less than {0}"
  minError: "Η τιμή δεν πρέπει να είναι μικρότερη από {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Εισαγάγετε μια τιμή που ταιριάζει με το μέγεθος του βήματος του {0}.",
  // "The value should not be greater than {0}"
  maxError: "Η τιμή δεν πρέπει να είναι μεγαλύτερη από {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Μη έγκυρη εισαγωγή",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Οι αριθμοί δεν επιτρέπονται.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Συμπληρώστε την τιμή για να ταιριάζει με την απαιτούμενη μορφή.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Παρακαλώ συμπληρώστε τουλάχιστον {0} χαρακτήρες.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Εισαγάγετε λιγότερους από {0} χαρακτήρες.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Εισαγάγετε περισσότερους από {0} και λιγότερους από {1} χαρακτήρες.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Παρακαλώ συμπληρώστε τουλάχιστον {0} γραμμές.",
  // "Please select at least {0} option(s)."
  minSelectError: "Παρακαλώ επιλέξτε τουλάχιστον {0} παραλλαγές.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Παρακαλώ επιλέξτε όχι παραπάνω απο {0} παραλλαγές.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Το '{0}' θα πρέπει να είναι ίσο ή μεγαλύτερο απο το {1} και ίσο ή μικρότερο απο το {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Το '{0}' πρέπει να είναι μεγαλύτερο ή ισο με το {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Το '{0}' πρέπει να είναι μικρότερο ή ίσο απο το {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Παρακαλώ δώστε μια αποδεκτή διεύθυνση e-mail.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Η έκφραση: {0} θα πρέπει να επιστρέψει 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Η αίτηση επέστρεψε σφάλμα '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Η αίτηση επέστρεψε κενά δεδομένα ή η ιδιότητα 'μονοπάτι/path' είναι εσφαλμένη",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Το μέγεθος του αρχείου δεν μπορεί να υπερβαίνει τα {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Byte, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Ο μέγιστος αριθμός αρχείων που μπορείτε να ανεβάσετε είναι {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Δεν είναι δυνατή η αποστολή αρχείων. Προσθέστε ένα πρόγραμμα χειρισμού για το συμβάν 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Παρακαλώ συμπληρώστε την τιμή για το πεδίο 'άλλο'.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Η τιμή «{0}» δεν είναι μία από τις διαθέσιμες επιλογές.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Το αρχείο σας ανεβαίνει. Παρακαλώ περιμένετε μερικά δευτερόλεπτα και δοκιμάστε ξανά.",
  // "Loading..."
  loadingFile: "Φόρτωση...",
  // "Choose file(s)..."
  chooseFile: "Επιλογή αρχείων ...",
  // "No file selected"
  noFileChosen: "Δεν έχει επιλεγεί αρχείο",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Αποθέστε το αρχείο σας εδώ ή κάντε κλικ στο κουμπί παρακάτω για να φορτώσετε το αρχείο.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Θέλετε να διαγράψετε την εγγραφή;",
  // "This value should be unique."
  keyDuplicationError: "Αυτή η τιμή πρέπει να είναι μοναδική.",
  // "Add Column"
  addColumn: "Προσθήκη στήλης",
  // "Add Row"
  addRow: "Προσθήκη γραμμής",
  // "Remove"
  removeRow: "Αφαίρεση",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Μετακίνηση γραμμής {0}",
  // "There are no rows."
  noRowsText: "Δεν υπάρχουν εγγραφές.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Γραμμή {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Προσθέστε νέο",
  // "Remove"
  removePanel: "Αφαίρεση",
  // [Auto-translated] "Show Details"
  showDetails: "Εμφάνιση λεπτομερειών",
  // [Auto-translated] "Hide Details"
  hideDetails: "Απόκρυψη λεπτομερειών",
  // "item"
  choices_Item: "είδος",
  // [Auto-translated] "Choice option"
  choices_Choice: "Επιλογή επιλογής",
  // "Column"
  matrix_column: "Στήλη",
  // "Row"
  matrix_row: "Γραμμή",
  // "text"
  multipletext_itemname: "κείμενο",
  // "The results are being saved on the server..."
  savingData: "Τα αποτελέσματα αποθηκεύονται στον διακομιστή ...",
  // "An error occurred and we could not save the results."
  savingDataError: "Παρουσιάστηκε σφάλμα και δεν ήταν δυνατή η αποθήκευση των αποτελεσμάτων.",
  // "The results were saved successfully!"
  savingDataSuccess: "Τα αποτελέσματα αποθηκεύτηκαν με επιτυχία!",
  // "Try again"
  saveAgainButton: "Προσπάθησε ξανά",
  // "min"
  timerMin: "ελάχ",
  // "sec"
  timerSec: "δευτ",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Έχετε δαπανήσει {0} σε αυτήν τη σελίδα και {1} συνολικά.",
  // "You have spent {0} on this page."
  timerSpentPage: "Έχετε ξοδέψει {0} σε αυτήν τη σελίδα.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Έχετε ξοδέψει συνολικά {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Έχετε δαπανήσει {0} από {1} σε αυτήν τη σελίδα και {2} από {3} συνολικά.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Έχετε ξοδέψει {0} από {1} σε αυτήν τη σελίδα.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Έχετε ξοδέψει {0} από {1} συνολικά.",
  // "Clear"
  clearCaption: "Εκκαθάριση",
  // [Auto-translated] "Select"
  selectCaption: "Διαλέγω",
  // "Sign here"
  signaturePlaceHolder: "Υπογράψτε εδώ",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Χωρίς υπογραφή",
  // "Select File"
  chooseFileCaption: "Επιλέξτε αρχείο",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Λήψη φωτογραφίας",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Κάντε κλικ στο παρακάτω κουμπί για να τραβήξετε μια φωτογραφία χρησιμοποιώντας την κάμερα.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Σύρετε και αποθέστε ή επιλέξτε ένα αρχείο για αποστολή ή λήψη φωτογραφίας χρησιμοποιώντας την κάμερα.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Αντικατάσταση αρχείου",
  // "Remove this file"
  removeFileCaption: "Διαγράψτε αυτό το αρχείο",
  // "Yes"
  booleanCheckedLabel: "Ναι",
  // "No"
  booleanUncheckedLabel: "Όχι",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Είστε βέβαιοι ότι θέλετε να διαγράψετε αυτό το αρχείο: {0};",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Είστε βέβαιοι ότι θέλετε να διαγράψετε όλα τα αρχεία;",
  // "Question Title"
  questionTitlePatternText: "Τίτλος ερώτησης",
  // "Cancel"
  modalCancelButtonText: "Άκυρο",
  // "Apply"
  modalApplyButtonText: "Εφαρμογή",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Κλείσιμο",
  // "Type to search..."
  filterStringPlaceholder: "Πληκτρολογήστε για αναζήτηση...",
  // "No data to display"
  emptyMessage: "Δεν υπάρχουν δεδομένα προς εμφάνιση",
  // [Auto-translated] "Loading..."
  loadingPage: "Φόρτωση...",
  // [Auto-translated] "Loading..."
  loadingData: "Φόρτωση...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Δεν υπάρχουν ακόμη εγγραφές.\nΚάντε κλικ στο κουμπί παρακάτω για να προσθέσετε μια νέα εγγραφή.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Δεν υπάρχουν καταχωρήσεις",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Νέο πάνελ",
  // "More"
  more: "Περισσότερα",
  // "OK"
  tagboxDoneButtonCaption: "ΟΚ",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Όλες οι επιλογές επιλέγονται για κατάταξη",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Σύρετε τις επιλογές εδώ για να τις κατατάξετε",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Κατάταξη για {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Ακυρώνω",
  // "Create \"{0}\" item..."
  createCustomItem: "Δημιουργία στοιχείου \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Πίνακας περιεχομένων",
  // [Auto-translated] "Progress bar"
  progressbar: "Γραμμή προόδου",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Σελίδα {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Άδειο",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Όχι άδειο",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Ίσον",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Δεν ισούται",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Περιέχει",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Δεν περιέχει",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Οποιοδήποτε από τα",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Κανένα από τα",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Όλα",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Μεγαλύτερο από",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Λιγότερο από",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Μεγαλύτερο ή ίσο με",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Μικρότερο ή ίσο με",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Όλα τα Φίλτρα",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Όλα τα φίλτρα: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Φίλτρα",
  // [Auto-translated] "Search"
  filterSearchLabel: "Αναζήτηση",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Αναζήτηση κατά {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} ή {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} ή {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Δείτε περισσότερα",
  // [Auto-translated] "Show Less"
  filterShowLess: "Εμφάνιση λιγότερων",
  // [Auto-translated] "Clear All"
  filterClearAll: "Καθαρισμός Όλων",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Καθαρό {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Προεπιλογές Φίλτρων",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Αποθήκευση ως...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Αποθήκευση",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Πρόσθεσε «{0}»...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Προεπιλογές Φίλτρων",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Εμφάνιση {0} αντικειμένων",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Εμφάνιση 1 αντικειμένου",
  // [Auto-translated] "Show results"
  filterShowResults: "Εμφάνιση αποτελεσμάτων",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Νέα Προεπιλογή Φίλτρου",
  // [Auto-translated] "Preset name"
  filterPresetName: "Όνομα προεπιλογής",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Πεδία για φιλτράρισμα",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Έκφραση φίλτρου",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Εισάγετε ένα όνομα προεπιλογής.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Υπάρχει ήδη μια προεπιλογή με αυτό το όνομα.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Επιλέξτε τουλάχιστον ένα πεδίο για φιλτράρισμα.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Επιλέξτε τουλάχιστον μία τιμή για κάθε επιλεγμένο πεδίο.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Εισάγετε μια έκφραση.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Η έκφραση δεν είναι έγκυρη.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Χρησιμοποιήστε μια Έκφραση",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Επιλογή πεδίων",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Πληκτρολογήστε μια έκφραση εδώ...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Επεξεργασία Προεπιλογής Φίλτρου",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Διαγραφή",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Προσθήκη Νέου...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Επεξεργασία Επιλεγμένων...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Έκφραση",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Επεξεργασία...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Αναζήτηση σε φίλτρα και προεπιλογές",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Δεν βρέθηκε τίποτα, δοκίμασε διαφορετικές λέξεις-κλειδιά",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Δημιουργήστε ένα φίλτρο με AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Επεξεργασία προεπιλογής με AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Περιγράψτε το φίλτρο που θέλετε...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Δημιουργία φίλτρου",
  // [Auto-translated] "Edit"
  filterAiEdit: "Επεξεργασία",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Δημιουργώντας...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Επεξεργασία...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Η τεχνητή νοημοσύνη δεν μπόρεσε να φτιάξει φίλτρο. Δοκίμασε ξανά.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Η τεχνητή νοημοσύνη δεν μπόρεσε να φτιάξει φίλτρο αυτής της περιγραφής.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "για να επιλέξετε",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "για εναλλαγή",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "για πλοήγηση",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "για να συνεχίσω",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "για να υποβάλετε",
  // [Auto-translated] "or"
  keyboardHintOrText: "ή",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "για μια νέα γραμμή",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "στην επόμενη επιλογή",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "να μετακινηθείς",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "να ανοίξει",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "να κλείσω",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "για έντονη γραφή",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "για πλάγια γραφή",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "για υπογράμμιση",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Μορφοποίηση",
  // [Auto-translated] "Bold"
  richTextBold: "Έντονο",
  // [Auto-translated] "Italic"
  richTextItalic: "Πλάγια γραφή",
  // [Auto-translated] "Underline"
  richTextUnderline: "Υπογράμμιση",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Διαγραφή",
  // [Auto-translated] "Link"
  richTextLink: "Σύνδεσμος",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Λίστα με κουκκίδες",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Αριθμημένη λίστα",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Καθαρή μορφοποίηση",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Τίτλος συνδέσμου",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Αφαίρεση συνδέσμου",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Αντιγραφή συνδέσμου",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Σύνδεσμος επεξεργασίας",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// ή ταχυδρομικά:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Εισάγετε έναν σύνδεσμο που ξεκινά με http://, https:// ή mailto:"
};

setupLocale({ localeCode: "el", strings: greekSurveyStrings, nativeName: "ελληνικά", englishName: "Greek" });