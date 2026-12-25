import { setupLocale } from "survey-core";

export var polishSurveyStrings = {
  // "Previous"
  pagePrevText: "Wstecz",
  // "Next"
  pageNextText: "Dalej",
  // [Auto-translated] "First"
  pageFirstText: "Pierwszy",
  // [Auto-translated] "Last"
  pageLastText: "Ostatni",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Wybierz stronę",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sortuj według {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Wysokie - Niskie",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Niskie - Wysokie",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabet, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Najnowsze pierwsze",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Najstarszy pierwszorzędny",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Posortowane według {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, a potem do {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sortuj według",
  // [Auto-translated] "Default"
  sortDefaultText: "Domyślność",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Pole sortowania",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Kolejność sortowania",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Dodaj poziom sortowania",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Usuń sort level {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Pole sortowania {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sortowanie {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Pokaż wszystkie poziomy sortowania",
  // [Auto-translated] "Add New"
  sortAddNewText: "Dodaj Nowe",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Przesuń sortowanie poziomu {0}",
  // "Complete"
  completeText: "Gotowe",
  // "Preview"
  previewText: "Premiera",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Zapowiedź",
  // "Edit"
  editText: "Edycja",
  // [Auto-translated] "Start"
  startSurveyText: "Start",
  // [Auto-translated] "Please leave a comment"
  commentText: "Proszę o komentarz",
  // "Other (describe)"
  otherItemText: "Inna odpowiedź (wpisz)",
  // "None"
  noneItemText: "Brak",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Odmów odpowiedzi",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Nie wiem",
  // "Select All"
  selectAllItemText: "Wybierz wszystkie",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Odznacz wszystko",
  // "Page {0} of {1}"
  progressText: "Strona {0} z {1}",
  // "{0} of {1}"
  indexText: "{0} od {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Zapis {0} z {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Odpowiedzi na {0}/{1} pytania",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Pytanie {0} z {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Nie ma widocznych pytań.",
  // "Thank you for completing the survey"
  completingSurvey: "Dziękujemy za wypełnienie ankiety!",
  // "You have already completed this survey."
  completingSurveyBefore: "Z naszych zapisów wynika, że wypełniłeś już tę ankietę.",
  // "Loading Survey..."
  loadingSurvey: "Trwa wczytywanie ankiety...",
  // "Select..."
  placeholder: "Wybierz...",
  // "Select..."
  ratingOptionsCaption: "Kliknij tutaj, aby ocenić...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Wybrać...",
  // "value"
  value: "Wartość",
  // "Response required."
  requiredError: "Proszę odpowiedzieć na to pytanie.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Musisz wybrać Tak, aby kontynuować.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Wartość jest nieprawidłowa.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Wartość zawiera nieznane klucze: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Proszę odpowiedzieć na co najmniej jedno pytanie.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Proszę odpowiedzieć na wszystkie pytania.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Każdy wiersz musi mieć unikatową wartość.",
  // "The value should be numeric."
  numericError: "W tym polu można wpisać tylko liczby.",
  // "The value should not be less than {0}"
  minError: "Wartość nie powinna być mniejsza niż {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Wprowadź wartość odpowiadającą rozmiarowi kroku {0}.",
  // "The value should not be greater than {0}"
  maxError: "Wartość nie powinna być większa niż {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Nieprawidłowe wejście",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Liczby są niedozwolone.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Prosimy o wypełnienie wartości, aby pasowało do wymaganego formatu.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Proszę wpisać co najmniej {0} znaków.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Proszę wpisać mniej niż {0} znaków.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Proszę wpisać więcej niż {0} i mniej niż {1} znaków.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Proszę uzupełnić przynajmniej {0} wierszy.",
  // "Please select at least {0} option(s)."
  minSelectError: "Proszę wybrać co najmniej {0} pozycji.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Proszę wybrać nie więcej niż {0} pozycji.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Odpowiedź '{0}' powinna być większa lub równa {1} oraz mniejsza lub równa {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Odpowiedź '{0}' powinna być większa lub równa {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Odpowiedź '{0}' powinna być mniejsza lub równa {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Proszę podać prawidłowy adres email.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Wyrażenie: {0} powinno wracać 'prawdziwe'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Żądanie zwróciło błąd '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Żądanie nie zwróciło danych albo ścieżka jest nieprawidłowa",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Rozmiar przesłanego pliku nie może przekraczać {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bajty, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maksymalna liczba plików, które możesz przesłać, to {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Nie można przesłać plików. Dodaj moduł obsługi zdarzenia \"onUploadFiles\".",
  // "Response required: enter another value."
  otherRequiredError: "Proszę podać inną odpowiedź.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Wartość \"{0}\" nie jest jedną z dostępnych opcji.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Trwa przenoszenie Twojego pliku, proszę spróbować ponownie za kilka sekund.",
  // "Loading..."
  loadingFile: "Ładowanie...",
  // "Choose file(s)..."
  chooseFile: "Wybierz plik(i)...",
  // "No file selected"
  noFileChosen: "Nie wybrano żadnego pliku",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Upuść plik tutaj lub kliknij przycisk poniżej, aby załadować plik.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Chcesz skasować nagranie?",
  // "This value should be unique."
  keyDuplicationError: "Ta wartość powinna być wyjątkowa.",
  // "Add Column"
  addColumn: "Dodaj kolumnę",
  // "Add Row"
  addRow: "Dodaj wiersz",
  // "Remove"
  removeRow: "Usuń",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Przesuń rząd {0}",
  // "There are no rows."
  noRowsText: "Nie ma rzędów.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Wiersz {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Dodaj panel",
  // "Remove"
  removePanel: "Usuń",
  // [Auto-translated] "Show Details"
  showDetails: "Pokaż szczegóły",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ukryj szczegóły",
  // "item"
  choices_Item: "element",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opcja wyboru",
  // "Column"
  matrix_column: "Kolumna",
  // "Row"
  matrix_row: "Wiersz",
  // "text"
  multipletext_itemname: "tekst",
  // "The results are being saved on the server..."
  savingData: "Zapisuję wyniki ankiety na serwerze...",
  // "An error occurred and we could not save the results."
  savingDataError: "Wystąpił błąd i wyniki nie mogły zostać zapisane.",
  // "The results were saved successfully!"
  savingDataSuccess: "Wyniki zostały poprawnie zapisane!",
  // "Try again"
  saveAgainButton: "Spróbuj ponownie",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Spędziłeś {0} na tej stronie a w sumie {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Spędziłeś {0} na tej stronie.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Spędziłeś w sumie {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Spędziłeś {0} z {1} na tej stronie a w sumie {2} z {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Spędziłeś {0} z {1} na tej stronie",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Spędziłeś {0} z {1}.",
  // "Clear"
  clearCaption: "Wyczyść",
  // [Auto-translated] "Select"
  selectCaption: "Wybrać",
  // "Sign here"
  signaturePlaceHolder: "Podpisz tutaj",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Brak podpisu",
  // "Select File"
  chooseFileCaption: "Wybierz plik",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Zrób zdjęcie",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kliknij przycisk poniżej, aby zrobić zdjęcie aparatem.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Przeciągnij i upuść lub wybierz plik, który chcesz przesłać lub zrobić zdjęcie za pomocą aparatu.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Zastąp plik",
  // "Remove this file"
  removeFileCaption: "Usuń ten plik",
  // "Yes"
  booleanCheckedLabel: "Tak",
  // "No"
  booleanUncheckedLabel: "Nie",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Jesteś pewien, że chcesz usunąć ten plik: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Jesteś pewien, że chcesz usunąć wszystkie pliki?",
  // "Question Title"
  questionTitlePatternText: "Tytuł pytania",
  // "Cancel"
  modalCancelButtonText: "Anulować",
  // "Apply"
  modalApplyButtonText: "Zastosować",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Zamknij",
  // "Type to search..."
  filterStringPlaceholder: "Wpisz aby wyszukać...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Brak danych do wyświetlenia",
  // [Auto-translated] "Loading..."
  loadingPage: "Ładowania...",
  // [Auto-translated] "Loading..."
  loadingData: "Ładowania...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Nie ma jeszcze wpisów.\nKliknij przycisk poniżej, aby dodać nowy wpis.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Brak zgłoszeń",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nowy panel",
  // [Auto-translated] "More"
  more: "Więcej",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Wszystkie opcje są wybierane do rankingu",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Przeciągnij opcje tutaj, aby je uszeregować",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ranga dla {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Anuluj",
  // "Create \"{0}\" item..."
  createCustomItem: "Utwórz element \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Spis treści",
  // [Auto-translated] "Progress bar"
  progressbar: "Pasek postępu",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Strona {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Puste",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nie puste",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Równi",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nie równa się",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Zawiera",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Nie zawiera",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Dowolny z",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Żadne z nich",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Wszyscy",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Większe niż",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mniej niż",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Większe lub równe",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mniejsze lub równe",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Wszystkie filtry",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Wszystkie filtry: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtry",
  // [Auto-translated] "Search"
  filterSearchLabel: "Szukaj",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Wyszukaj według {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} czy {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, albo {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Pokaż więcej",
  // [Auto-translated] "Show Less"
  filterShowLess: "Pokaż mniej",
  // [Auto-translated] "Clear All"
  filterClearAll: "Wyczyść wszystko",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Oczyść {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Presety filtrów",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Zapisz jako...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Zapisz",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Dodaj \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Presety filtrów",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Pokaż {0} elementy",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Pokaż 1 element",
  // [Auto-translated] "Show results"
  filterShowResults: "Pokaż wyniki",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nowy preset filtra",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nazwa presetu",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Pola do filtrowania",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Wyrażenie filtra",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Wprowadź nazwę predefiniowanego ustawienia.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Preset o tej nazwie już istnieje.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Wybierz co najmniej jedno pole do filtrowania.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Wybierz co najmniej jedną wartość dla każdego wybranego pola.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Wprowadź wyrażenie.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Wyrażenie jest nieprawidłowe.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Użyj wyrażenia",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Wybierz pola",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Wpisz tutaj wyrażenie...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Edytuj preset filtra",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Usuń",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Dodaj nowe...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Edytuj wybrano...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Wyrażenie",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edycja...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Wyszukuj filtry i presety",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nic nie znaleziono, spróbuj różnych słów kluczowych",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Generuj filtr za pomocą AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Edytuj preset za pomocą AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Opisz filtr, który chcesz...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generuj filtr",
  // [Auto-translated] "Edit"
  filterAiEdit: "Edycja",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generowanie...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Edycja...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI nie mogło stworzyć filtra. Spróbuj ponownie.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI nie mogłaby stworzyć filtra o takim opisie.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "d",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "m",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "r",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "g",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "G",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "M",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "t",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "T",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "aby wybrać",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "to toggle",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "żeby nawigować",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "ciąg dalszy",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "do zgłoszenia",
  // [Auto-translated] "or"
  keyboardHintOrText: "lub",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "dla nowej linii",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Do następnej opcji",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "Do ruchu",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "Otworzyć",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "do zamknięcia",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "dla pogrubienia",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "dla kursywy",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "dla podkreślenia",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatowanie",
  // [Auto-translated] "Bold"
  richTextBold: "Pogrubienie",
  // [Auto-translated] "Italic"
  richTextItalic: "Kursywa",
  // [Auto-translated] "Underline"
  richTextUnderline: "Podkreśl",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Przekreśl",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Lista punktowana",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Lista numerowana",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Wyraźne formatowanie",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Tytuł linku",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Usuń link",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopiuj link",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Edytuj link",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// lub mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Wprowadź link zaczynający się od http://, https:// lub mailto:"
};

setupLocale({ localeCode: "pl", strings: polishSurveyStrings, nativeName: "polski", englishName: "Polish" });