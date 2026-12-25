import { setupLocale } from "survey-core";

export var romanianSurveyStrings = {
  // "Previous"
  pagePrevText: "Precedent",
  // "Next"
  pageNextText: "Următor",
  // [Auto-translated] "First"
  pageFirstText: "Primul",
  // [Auto-translated] "Last"
  pageLastText: "Ultimul",
  // [Auto-translated] "of {0}"
  pagerTotalText: "de {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Selectează pagina",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sortează după {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Sus - Jos",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Jos - Sus",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabet, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Cea mai nouă premieră",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Cea mai veche primă",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sortat după {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, apoi de {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sortează după",
  // [Auto-translated] "Default"
  sortDefaultText: "Implicit",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Câmp de sortare",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ordinea de sortare",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Adaugă nivelul de sortare",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Elimină nivelul de sortare {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Câmpul de sortare {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ordinea de sortare {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Afișează toate nivelurile de tip",
  // [Auto-translated] "Add New"
  sortAddNewText: "Adaugă noutăți",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Nivel de sortare a mișcărilor {0}",
  // "Complete"
  completeText: "Finalizare",
  // "Preview"
  previewText: "previzualizare",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Previzualizare",
  // "Edit"
  editText: "Editați",
  // "Start"
  startSurveyText: "start",
  // [Auto-translated] "Please leave a comment"
  commentText: "Vă rugăm să lăsați un comentariu",
  // "Other (describe)"
  otherItemText: "Altul(precizaţi)",
  // "None"
  noneItemText: "Nici unul",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Refuză să răspundă",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Nu ştiu",
  // "Select All"
  selectAllItemText: "Selectează tot",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Deselectează tot",
  // "Page {0} of {1}"
  progressText: "Pagina {0} din {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} de {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Înregistrare {0} din {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panou {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Răspunsuri la {0} / {1} întrebări",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Întrebarea {0} din {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Nu sunt întrebări pentru acest chestionar",
  // "Thank you for completing the survey"
  completingSurvey: "Vă mulţumim pentru timpul acordat!",
  // "You have already completed this survey."
  completingSurveyBefore: "Din înregistrările noastre reiese că ați completat deja acest chestionar.",
  // "Loading Survey..."
  loadingSurvey: "Chestionarul se încarcă...",
  // "Select..."
  placeholder: "Alegeţi...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Alege...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Alege...",
  // "value"
  value: "valoare",
  // "Response required."
  requiredError: "Răspunsul la această întrebare este obligatoriu.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Trebuie să selectezi Da pentru a continua.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Valoarea este incorectă.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Valoarea conține chei necunoscute: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Vă rugăm să răspundeți la cel puțin o întrebare.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Toate răspunsurile sunt obligatorii",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Fiecare rând trebuie să aibă o valoare unică.",
  // "The value should be numeric."
  numericError: "Răspunsul trebuie să fie numeric.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Valoarea nu trebuie să fie mai mică de {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Introduceți o valoare care se potrivește cu dimensiunea pasului {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Valoarea nu trebuie să fie mai mare de {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Intrare invalidă",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Numerele nu sunt permise.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Vă rugăm să completați valoarea pentru a corespunde formatului cerut.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Trebuie să introduceți minim {0} caractere.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Trebuie să introduceți maxim {0} caractere.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Trebuie să introduceți mai mult de {0} și mai puțin de {1} caractere.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Trebuie să completați minim {0} rânduri.",
  // "Please select at least {0} option(s)."
  minSelectError: "Trebuie să selectați minim {0} opţiuni.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Trebuie să selectați maxim {0} opţiuni.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Răspunsul '{0}' trebuie să fie mai mare sau egal ca {1} şî mai mic sau egal cu {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Răspunsul '{0}' trebuie să fie mai mare sau egal ca {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Răspunsul '{0}' trebuie să fie mai mic sau egal ca {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Trebuie să introduceţi o adresa de email validă.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Expresia: {0} ar trebui să returneze „adevărat”.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Request-ul a returnat eroarea '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Request-ul nu a returnat date sau proprietatea 'path' este incorectă",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Dimensiunea fişierului nu trebuie să depăşească {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Octeți, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Numărul maxim de fișiere pe care le poți încărca este {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Fișierele nu pot fi încărcate. Vă rugăm să adăugați un handler pentru evenimentul \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "Trebuie să completați câmpul 'Altul'.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Valoarea \"{0}\" nu este una dintre opțiunile disponibile.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Fișierul dumneavoastră este în curs de încărcare. Vă rugăm așteptați câteva secunde și reveniți apoi.",
  // "Loading..."
  loadingFile: "Se încarcă...",
  // "Choose file(s)..."
  chooseFile: "Alege fisierele...",
  // "No file selected"
  noFileChosen: "Niciun fișier ales",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Trageți și plasați un fișier aici sau faceți clic pe butonul de mai jos pentru a selecta un fișier de încărcat.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Sunteți sigur că doriți să ștergeți înregistrarea?",
  // "This value should be unique."
  keyDuplicationError: "Valoarea trebuie să fie unică.",
  // "Add Column"
  addColumn: "Adăugați coloană",
  // "Add Row"
  addRow: "Adăugare rând",
  // "Remove"
  removeRow: "Ștergere",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mută rândul {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Nu există rânduri.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Rând {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Adăugare",
  // "Remove"
  removePanel: "Ștergere",
  // [Auto-translated] "Show Details"
  showDetails: "Arată detalii",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ascunde detalii",
  // "item"
  choices_Item: "opțiune",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opțiune de alegere",
  // "Column"
  matrix_column: "Coloană",
  // "Row"
  matrix_row: "Rând",
  // [Auto-translated] "text"
  multipletext_itemname: "Text",
  // "The results are being saved on the server..."
  savingData: "Rezultatele sunt în curs de salvare...",
  // "An error occurred and we could not save the results."
  savingDataError: "A intervenit o eroare, rezultatele nu au putut fi salvate.",
  // "The results were saved successfully!"
  savingDataSuccess: "Rezultatele au fost salvate cu succes!",
  // "Try again"
  saveAgainButton: "Încercați din nou",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "SEC",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Ați petrecut {0} pe această pagină și {1} în total.",
  // "You have spent {0} on this page."
  timerSpentPage: "Ați petrecut {0} pe această pagină.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Ați petrecut {0} în total.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Ați petrecut {0} din {1} pe această pagină și {2} din {3} în total.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Ați petrecut {0} din {1} pe această pagină.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Ați petrecut {0} din {1} în total.",
  // "Clear"
  clearCaption: "clar",
  // [Auto-translated] "Select"
  selectCaption: "Alege",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Semnează aici",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Fără semnătură",
  // "Select File"
  chooseFileCaption: "Alege fișierul",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Faceți o fotografie",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Faceți clic pe butonul de mai jos pentru a face o fotografie folosind camera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Glisați și fixați sau selectați un fișier pentru a încărca sau a face o fotografie folosind camera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Înlocuire fișier",
  // "Remove this file"
  removeFileCaption: "Eliminați acest fișier",
  // "Yes"
  booleanCheckedLabel: "da",
  // "No"
  booleanUncheckedLabel: "Nu",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Sigur doriți să eliminați acest fișier: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Sigur doriți să eliminați toate fișierele?",
  // "Question Title"
  questionTitlePatternText: "Titlul intrebarii",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Anula",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Aplica",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Închide",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Tastați pentru a căuta...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nu există date de afișat",
  // [Auto-translated] "Loading..."
  loadingPage: "Încărcare...",
  // [Auto-translated] "Loading..."
  loadingData: "Încărcare...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Încă nu există înscrieri.\nFaceți clic pe butonul de mai jos pentru a adăuga o nouă intrare.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Fără intrări",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Panou nou",
  // [Auto-translated] "More"
  more: "Mai mult",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Toate opțiunile sunt selectate pentru clasare",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Trageți opțiunile aici pentru a le clasifica",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang pentru {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Anula",
  // "Create \"{0}\" item..."
  createCustomItem: "Creați un articol \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Cuprins",
  // [Auto-translated] "Progress bar"
  progressbar: "Bara de progres",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Pagina {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Gol",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nu gol",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Egal",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nu este egal",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Conține",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Nu conține",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Oricare dintre",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Niciuna dintre ele",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Toate",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Mai mare decât",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mai puțin decât",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Mai mare sau egal cu",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mai mic sau egal cu",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Toate filtrele",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Toate filtrele: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtre",
  // [Auto-translated] "Search"
  filterSearchLabel: "Caută",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Caută după {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} sau {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, sau {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Arată mai mult",
  // [Auto-translated] "Show Less"
  filterShowLess: "Arată mai puțin",
  // [Auto-translated] "Clear All"
  filterClearAll: "Șterge totul",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clar {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Presetări de filtru",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Salvează ca...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Salvează",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Adaugă \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Presetări de filtru",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Arată {0} elemente",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Arată 1 articol",
  // [Auto-translated] "Show results"
  filterShowResults: "Arată rezultatele",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Presetare nouă de filtru",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nume presetat",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Câmpuri după care să se filtreze",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Expresie de filtru",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Introduceți un nume presetat.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Există deja un preset cu acest nume.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Selectați cel puțin un câmp după care să filtrați.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Selectați cel puțin o valoare pentru fiecare câmp selectat.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Introduceți o expresie.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Expresia nu este validă.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Folosiți o expresie",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Selectează câmpuri",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Tastează o expresie aici...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Editează preseta filtrului",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Șterge",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Adaugă nou...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Editare selectată...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Expresie",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Editare...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Căutare în filtre și presetări",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nimic găsit, încearcă cuvinte cheie diferite",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Generează un filtru cu AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Editează preseta cu AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Descrie filtrul pe care îl dorești...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generează filtru",
  // [Auto-translated] "Edit"
  filterAiEdit: "Editare",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generând...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Editare...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI-ul nu a putut crea un filtru. Încearcă din nou.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI nu putea crea un filtru pentru această descriere.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "pentru a selecta",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "pentru comutarea comutării",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "pentru a naviga",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Să continue",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "pentru a depune",
  // [Auto-translated] "or"
  keyboardHintOrText: "sau",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "pentru o nouă linie",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "către următoarea opțiune",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "să se miște",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "pentru deschidere",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Până la încheiere",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "pentru îndrăzneț",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "pentru italice",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "pentru subliniere",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatare",
  // [Auto-translated] "Bold"
  richTextBold: "Îndrăzneț",
  // [Auto-translated] "Italic"
  richTextItalic: "Italic",
  // [Auto-translated] "Underline"
  richTextUnderline: "Subliniază",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Listă cu puncte",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Listă numerotată",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Formatare clară",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Titlul linkului",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Elimină linkul",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copiază linkul",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Editează linkul",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// sau mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Introduceți un link care începe cu http://, https:// sau mailto:"
};

setupLocale({ localeCode: "ro", strings: romanianSurveyStrings, nativeName: "română", englishName: "Romanian" });