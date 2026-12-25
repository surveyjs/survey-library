import { setupLocale } from "survey-core";

export var croatianStrings = {
  // "Previous"
  pagePrevText: "Prethodni",
  // "Next"
  pageNextText: "Sljedeći",
  // [Auto-translated] "First"
  pageFirstText: "Prvo",
  // [Auto-translated] "Last"
  pageLastText: "Zadnji",
  // [Auto-translated] "of {0}"
  pagerTotalText: "od {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Odaberi stranicu",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sortirajte po {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Visoko - Nisko",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Nisko - Visoko",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Abeceda, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Abeceda, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Najnoviji prvi",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Najstariji prvi",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sortirano po {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, pa do {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sortiraj po",
  // [Auto-translated] "Default"
  sortDefaultText: "Zadano stanje",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sort polje",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Redoslijed sortiranja",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Dodaj razinu sortiranja",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Uklonite razinu sortiranja {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Polje sortiranja {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Redoslijed sortiranja {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Prikaži sve razine sortiranja",
  // [Auto-translated] "Add New"
  sortAddNewText: "Dodaj novo",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Premještaj sortiranje razine {0}",
  // "Complete"
  completeText: "Kompletan",
  // "Preview"
  previewText: "Pregled",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Pregled",
  // "Edit"
  editText: "Uređivanje",
  // "Start"
  startSurveyText: "Početak",
  // [Auto-translated] "Please leave a comment"
  commentText: "Molimo ostavite komentar",
  // "Other (describe)"
  otherItemText: "Ostali (opis)",
  // "None"
  noneItemText: "Nitko",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Odbijte odgovoriti",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Ne znam",
  // [Auto-translated] "Select All"
  selectAllItemText: "Odaberi sve",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Poništite odabir svega",
  // "Page {0} of {1}"
  progressText: "Stranica {0} od {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Zapisa {0} od {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Ploča {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Odgovorio na {0}/{1} pitanja",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Pitanje {0} od {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "U anketi nema vidljive stranice ili pitanja.",
  // "Thank you for completing the survey"
  completingSurvey: "Hvala vam što ste završili anketu!",
  // "You have already completed this survey."
  completingSurveyBefore: "Naši zapisi pokazuju da ste već završili ovu anketu.",
  // "Loading Survey..."
  loadingSurvey: "Anketa o učitavanje...",
  // "Select..."
  placeholder: "Odaberite...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Odabirati...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Odabirati...",
  // "value"
  value: "vrijednost",
  // "Response required."
  requiredError: "Molim vas odgovorite na pitanje.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Morate odabrati Da da biste nastavili.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Vrijednost nije točna.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Vrijednost sadrži nepoznate ključeve: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Molim vas odgovorite na barem jedno pitanje.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Odgovorite na pitanja u svim redovima.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Svaki redak mora imati jedinstvenu vrijednost.",
  // "The value should be numeric."
  numericError: "Vrijednost bi trebala biti brojčana.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Vrijednost ne smije biti manja od {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Unesite vrijednost koja odgovara veličini koraka {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Vrijednost ne smije biti veća od {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Nevažeći ulaz",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Brojevi nisu dopušteni.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Molimo ispunite vrijednost kako bi odgovarala potrebnom formatu.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Unesite najmanje {0} znak(ova).",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Unesite manje od {0} znak(ova).",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Unesite više od {0} i manje od {1} znakova.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Molimo ispunite najmanje {0} redaka.",
  // "Please select at least {0} option(s)."
  minSelectError: "Odaberite barem {0} varijante.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Odaberite ne više od {0} varijanti.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}'bi trebao biti jednak ili više od {1} i jednak ili manji od {2}.",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' bi trebao biti jednak ili više od {1}.",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' bi trebao biti jednak ili manji od {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Unesite valjanu e-mail adresu.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Izraz: {0} treba vratiti 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Zahtjev vratio pogrešku '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Zahtjev je vratio prazne podatke ili je 'path' svojstvo netočna.",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Veličina datoteke ne smije prelaziti {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bajtovi, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maksimalan broj datoteka koje možete učitati je {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Datoteke se ne mogu prenijeti. Dodajte rukovatelja za događaj 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Unesite drugu vrijednost.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Vrijednost '{0}' nije jedna od dostupnih opcija.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Vaša datoteka se prenosi. Pričekajte nekoliko sekundi i pokušajte ponovno.",
  // "Loading..."
  loadingFile: "Učitavanje...",
  // "Choose file(s)..."
  chooseFile: "Odaberite datoteku...",
  // "No file selected"
  noFileChosen: "Nije odabrana datoteka",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Ovdje povucite i ispustite datoteku ili kliknite gumb u nastavku da biste odabrali datoteku za prijenos.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Želite li izbrisati zapis?",
  // "This value should be unique."
  keyDuplicationError: "Ta bi vrijednost trebala biti jedinstvena.",
  // "Add Column"
  addColumn: "Dodavanje stupca",
  // "Add Row"
  addRow: "Dodavanje redaka",
  // "Remove"
  removeRow: "Ukloniti",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Pomakni red {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Nema redova.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Redak {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Dodavanje novih",
  // "Remove"
  removePanel: "Ukloniti",
  // [Auto-translated] "Show Details"
  showDetails: "Pokaži detalje",
  // [Auto-translated] "Hide Details"
  hideDetails: "Sakrij detalje",
  // "item"
  choices_Item: "stavku",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opcija izbora",
  // "Column"
  matrix_column: "Stupca",
  // "Row"
  matrix_row: "Redak",
  // [Auto-translated] "text"
  multipletext_itemname: "Tekstualna poruka",
  // "The results are being saved on the server..."
  savingData: "Rezultati se spremaju na poslužitelju...",
  // "An error occurred and we could not save the results."
  savingDataError: "Došlo je do pogreške i nismo mogli spremiti rezultate.",
  // "The results were saved successfully!"
  savingDataSuccess: "Rezultati su uspješno spremljeni!",
  // "Try again"
  saveAgainButton: "Pokušaj ponovo",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "SEC",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Vi ste proveli {0} na ovoj stranici i {1} ukupno.",
  // "You have spent {0} on this page."
  timerSpentPage: "Potrošili ste {0} na ovu stranicu.",
  // "You have spent {0} in total."
  timerSpentSurvey: "You have spent {0} in total. {0}.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Vi ste proveli {0} od {1} na ovoj stranici i {2} od {3} ukupno.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Potrošio si {0} od {1} na ovoj stranici.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Ukupno ste potrošili {0} od {1}.",
  // "Clear"
  clearCaption: "Očistiti",
  // [Auto-translated] "Select"
  selectCaption: "Odabirati",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Potpiši ovdje",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Bez potpisa",
  // "Select File"
  chooseFileCaption: "Odaberite datoteku",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Snimi fotografiju",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kliknite donji gumb da biste snimili fotografiju pomoću kamere.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Povucite i ispustite ili odaberite datoteku za prijenos ili snimanje fotografije pomoću kamere.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Zamijeni datoteku",
  // "Remove this file"
  removeFileCaption: "Uklonite ovu datoteku",
  // "Yes"
  booleanCheckedLabel: "Da",
  // "No"
  booleanUncheckedLabel: "Ne",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Jeste li sigurni da želite ukloniti ovu datoteku: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Jeste li sigurni da želite ukloniti sve datoteke?",
  // "Question Title"
  questionTitlePatternText: "Naslov pitanja",
  // "Cancel"
  modalCancelButtonText: "Otkazati",
  // "Apply"
  modalApplyButtonText: "Primijeniti",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Zatvori",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Upišite za pretraživanje...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nema podataka za prikaz",
  // [Auto-translated] "Loading..."
  loadingPage: "Učitavanje...",
  // [Auto-translated] "Loading..."
  loadingData: "Učitavanje...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Još nema unosa.\nKliknite gumb u nastavku da biste dodali novi unos.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Nema unosa",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nova ploča",
  // [Auto-translated] "More"
  more: "Više",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Svi izbori su odabrani za rangiranje",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Povucite izbore ovdje da biste ih rangirali",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang za {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Otkazati",
  // "Create \"{0}\" item..."
  createCustomItem: "Stvorite \"{0}\" stavku...",
  // [Auto-translated] "Table of contents"
  toc: "Tablica sadržaja",
  // [Auto-translated] "Progress bar"
  progressbar: "Traka napretka",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Stranica {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Prazno",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nije prazno",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Jednaki",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Nije jednako",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Sadrži",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Ne sadrži",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Bilo koji od",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Nijedan od",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Sve",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Veće od",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Manje od",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Veće ili jednako",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Manje ili jednako",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Svi filteri",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Svi filteri: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filteri",
  // [Auto-translated] "Search"
  filterSearchLabel: "Pretraži",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Pretraži po {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} ili {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, ili {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Prikaži više",
  // [Auto-translated] "Show Less"
  filterShowLess: "Prikaži manje",
  // [Auto-translated] "Clear All"
  filterClearAll: "Očisti sve",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Očisti {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Predlošci filtera",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Spremi kao...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Spremi",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Dodaj \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Predlošci filtera",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Prikaži {0} stavke",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Prikaži 1 artikl",
  // [Auto-translated] "Show results"
  filterShowResults: "Prikaži rezultate",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Novi predložak filtera",
  // [Auto-translated] "Preset name"
  filterPresetName: "Naziv predloška",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Polja za filtriranje",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Izraz filtra",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Unesite naziv predloška.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Predložak s ovim imenom već postoji.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Odaberite barem jedno polje po kojem želite filtrirati.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Odaberite barem jednu vrijednost za svako odabrano polje.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Unesite izraz.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Izraz nije valjan.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Koristite izraz",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Odaberite polja",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Ovdje upišite izraz...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Uredi predložak filtra",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Izbriši",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Dodaj novo...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Uredi odabrano...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Izraz",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Uređivanje...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Pretraži u filtrima i predlošcima",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Ništa nije pronađeno, pokušajte s različitim ključnim riječima",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Generirajte filtar pomoću umjetne inteligencije",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Uređivanje unaprijed postavljenih postavki pomoću AI-ja",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Opišite filter koji želite...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generiraj filtar",
  // [Auto-translated] "Edit"
  filterAiEdit: "Uredi",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generira...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Uređivanje...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI nije mogao napraviti filter. Pokušajte ponovno.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI nije mogao napraviti filter takvog opisa.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "za odabir",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "za prebacivanje",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "za navigaciju",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "nastavit će se",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "za predaju",
  // [Auto-translated] "or"
  keyboardHintOrText: "ili",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "za novu liniju",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Na sljedeću opciju",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "da se pomakne",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "otvoriti",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "za zatvaranje",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "za podebljano",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "za kurziv",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "za podcrtati",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatiranje",
  // [Auto-translated] "Bold"
  richTextBold: "Podebljano",
  // [Auto-translated] "Italic"
  richTextItalic: "kurziv",
  // [Auto-translated] "Underline"
  richTextUnderline: "Podcrtaj",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Precrtano",
  // [Auto-translated] "Link"
  richTextLink: "Poveznica",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Popis s nabrajanjima",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Numerirani popis",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Jasno oblikovanje",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Naslov poveznice",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Ukloni poveznicu",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopiraj poveznicu",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Uredi poveznicu",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// ili mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Unesite poveznicu koja počinje s http://, https:// ili mailto:"
};

setupLocale({ localeCode: "hr", strings: croatianStrings, nativeName: "hrvatski", englishName: "Croatian" });