import { setupLocale } from "survey-core";

export var norwegianSurveyStrings = {
  // "Previous"
  pagePrevText: "Forrige",
  // "Next"
  pageNextText: "Neste",
  // [Auto-translated] "First"
  pageFirstText: "Først",
  // [Auto-translated] "Last"
  pageLastText: "Siste",
  // [Auto-translated] "of {0}"
  pagerTotalText: "av {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Velg side",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sorter etter {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Høyt - Lavt",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Lav - Høy",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabetet, A - Å",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Nyeste første",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Eldste første",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sortert etter {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, så ved {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sorter etter",
  // [Auto-translated] "Default"
  sortDefaultText: "Default",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sorteringsfelt",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sorteringsrekkefølge",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Legg til sorteringsnivå",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Fjern sorteringsnivå {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sorteringsfelt {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sorteringsrekkefølge {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Vis alle sorteringsnivåer",
  // [Auto-translated] "Add New"
  sortAddNewText: "Legg til nytt",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Flytt sorteringsnivå {0}",
  // "Complete"
  completeText: "Fullfør",
  // "Preview"
  previewText: "Forhåndsvisning",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Forhåndsvisning",
  // "Edit"
  editText: "Redigere",
  // [Auto-translated] "Start"
  startSurveyText: "Start",
  // [Auto-translated] "Please leave a comment"
  commentText: "Legg igjen en kommentar",
  // "Other (describe)"
  otherItemText: "Annet (beskriv)",
  // "None"
  noneItemText: "Ingen",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Nekter å svare",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Vet ikke",
  // "Select All"
  selectAllItemText: "Velg alle",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Fjern merket for alle",
  // "Page {0} of {1}"
  progressText: "Side {0} av {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} av {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Ta opp {0} av {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Besvarte {0} / {1} spørsmål",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Spørsmål {0} av {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Det er ingen synlig side eller spørsmål i undersøkelsen.",
  // "Thank you for completing the survey"
  completingSurvey: "Takk for at du fullførte undersøkelsen!",
  // "You have already completed this survey."
  completingSurveyBefore: "Våre data viser at du allerede har gjennomført denne undersøkelsen.",
  // "Loading Survey..."
  loadingSurvey: "Undersøkelsen laster...",
  // "Select..."
  placeholder: "Velg...",
  // "Select..."
  ratingOptionsCaption: "Velg...",
  // "Select..."
  buttongroupOptionsCaption: "Velg...",
  // "value"
  value: "verdi",
  // "Response required."
  requiredError: "Vennligst svar på spørsmålet.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Du må velge Ja for å fortsette.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Verdien er feil.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Verdien inneholder ukjente nøkler: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Vennligst svar på minst ett spørsmål.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Vennligst svar på spørsmål i alle rader.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Hver rad må ha en unik verdi.",
  // "The value should be numeric."
  numericError: "Verdien skal være numerisk.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Verdien bør ikke være mindre enn {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Angi en verdi som samsvarer med trinnstørrelsen på {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Verdien bør ikke være større enn {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Ugyldig input",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Tall er ikke tillatt.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Vennligst fyll ut verdien for å matche det nødvendige formatet.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Vennligst skriv inn minst {0} tegn.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Vennligst skriv inn mindre enn {0} tegn.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Vennligst skriv inn mer enn {0} og mindre enn {1} tegn.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Vennligst fyll inn minst {0} rader.",
  // "Please select at least {0} option(s)."
  minSelectError: "Vennligst velg minst {0} varianter.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Vennligst ikke velg mer enn {0} varianter.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' bør være lik eller mer enn {1} og lik eller mindre enn {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' bør være lik eller mer enn {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' bør være lik eller mindre enn {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Vennligst skriv inn en gyldig e-post adresse.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Uttrykket: {0} skal returnere 'sant'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Forespørselen returnerte feilen '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Forespørselen returnerte tomme data, eller 'sti' -egenskapen er feil",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Filstørrelsen bør ikke overstige {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Maksimalt antall filer du kan laste opp er {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Filer kan ikke lastes opp. Legg til et behandlingsprogram for onUploadFiles-hendelsen.",
  // "Response required: enter another value."
  otherRequiredError: "Vennligst skriv inn den andre verdien.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Verdien '{0}' er ikke et av de tilgjengelige valgene.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Filen din lastes opp. Vennligst vent noen sekunder og prøv igjen.",
  // "Loading..."
  loadingFile: "Laster inn ...",
  // "Choose file(s)..."
  chooseFile: "Velg fil (er) ...",
  // "No file selected"
  noFileChosen: "Ingen fil valgt",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Dra og slipp en fil her eller klikk på knappen nedenfor for å velge en fil du vil laste opp.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Ønsker du å slette posten?",
  // "This value should be unique."
  keyDuplicationError: "Denne verdien skal være unik.",
  // "Add Column"
  addColumn: "Legg til kolonne",
  // "Add Row"
  addRow: "Legg til rad",
  // "Remove"
  removeRow: "Fjern",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Flytt rad {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Det er ingen rader.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Rad {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Legg til ny",
  // "Remove"
  removePanel: "Fjerne",
  // [Auto-translated] "Show Details"
  showDetails: "Vis detaljer",
  // [Auto-translated] "Hide Details"
  hideDetails: "Skjul detaljer",
  // "item"
  choices_Item: "element",
  // [Auto-translated] "Choice option"
  choices_Choice: "Valg alternativ",
  // "Column"
  matrix_column: "Kolonne",
  // "Row"
  matrix_row: "Rad",
  // [Auto-translated] "text"
  multipletext_itemname: "Tekst",
  // "The results are being saved on the server..."
  savingData: "Resultatene lagres på serveren ...",
  // "An error occurred and we could not save the results."
  savingDataError: "Det oppsto en feil, og vi kunne ikke lagre resultatene.",
  // "The results were saved successfully!"
  savingDataSuccess: "Resultatene ble lagret!",
  // "Try again"
  saveAgainButton: "Prøv igjen",
  // [Auto-translated] "min"
  timerMin: "Min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Du har tilbrakt {0} på denne siden og {1} totalt.",
  // "You have spent {0} on this page."
  timerSpentPage: "Du har tilbrakt {0} på denne siden.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Du har tilbrakt {0} totalt.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Du har tilbrakt {0} av {1} på denne siden og totalt {2} av {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Du har tilbrakt {0} av {1} på denne siden.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Du har tilbrakt {0} av {1} totalt.",
  // "Clear"
  clearCaption: "Tøm",
  // "Select"
  selectCaption: "Velg",
  // "Sign here"
  signaturePlaceHolder: "Signer her",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Ingen signatur",
  // "Select File"
  chooseFileCaption: "Velg Fil",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Ta bilde",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Klikk på knappen nedenfor for å ta et bilde med kameraet.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Dra og slipp eller velg en fil for å laste opp eller ta et bilde med kameraet.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Erstatt fil",
  // "Remove this file"
  removeFileCaption: "Fjern denne filen",
  // "Yes"
  booleanCheckedLabel: "Ja",
  // "No"
  booleanUncheckedLabel: "Nei",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Er du sikker på at du vil fjerne denne filen: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Er du sikker på at du vil fjerne alle filene?",
  // "Question Title"
  questionTitlePatternText: "Spørsmålstittel",
  // "Cancel"
  modalCancelButtonText: "Avbryt",
  // "Apply"
  modalApplyButtonText: "Bruk",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Lukk",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Skriv for å søke ...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Ingen data å vise",
  // [Auto-translated] "Loading..."
  loadingPage: "Lasting...",
  // [Auto-translated] "Loading..."
  loadingData: "Lasting...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Ingen oppføringer ennå.\nKlikk på knappen nedenfor for å legge til en ny oppføring.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Ingen oppføringer",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nytt panel",
  // [Auto-translated] "More"
  more: "Mer",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Alle valg er valgt for rangering",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Dra valg hit for å rangere dem",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang for {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // "Cancel"
  cancel: "Avbryt",
  // "Create \"{0}\" item..."
  createCustomItem: "Lag \"{0}\" element...",
  // [Auto-translated] "Table of contents"
  toc: "Innhold",
  // [Auto-translated] "Progress bar"
  progressbar: "Fremdriftsindikator",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Side {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tomt",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ikke tomt",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Likeverdig",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Er ikke lik",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Inneholder",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Inneholder ikke",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Hvilken som helst av",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ingen av",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Hele",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Større enn",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mindre enn",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Større enn eller lik",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mindre enn eller lik",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Alle filtre",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Alle filtre: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtre",
  // [Auto-translated] "Search"
  filterSearchLabel: "Søk",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Søk etter {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} eller {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, eller {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Vis mer",
  // [Auto-translated] "Show Less"
  filterShowLess: "Vis mindre",
  // [Auto-translated] "Clear All"
  filterClearAll: "Fjern alt",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Klar {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filterforhåndsinnstillinger",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Lagre som...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Lagre",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Legg til «{0}»...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filterforhåndsinnstillinger",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Vis {0} elementer",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Vis 1 element",
  // [Auto-translated] "Show results"
  filterShowResults: "Vise resultater",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Ny filterforhåndsinnstilling",
  // [Auto-translated] "Preset name"
  filterPresetName: "Forhåndsinnstilt navn",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Felt som skal filtreres etter",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filteruttrykk",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Skriv inn et forhåndsinnstilt navn.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "En forhåndsinnstilling med dette navnet eksisterer allerede.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Velg minst ett felt å filtrere etter.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Velg minst én verdi for hvert valgt felt.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Skriv inn et uttrykk.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Uttrykket er ikke gyldig.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Bruk et uttrykk",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Velg felter",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Skriv inn et uttrykk her...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Rediger filterforhåndsinnstilling",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Slett",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Legg til Nytt...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Rediger valgt...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Uttrykk",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Søk i filtre og forhåndsinnstillinger",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Ingenting funnet, prøv forskjellige nøkkelord",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Generer et filter med AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Rediger forhåndsinnstilling med AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Beskriv filteret du vil ha...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generer filter",
  // [Auto-translated] "Edit"
  filterAiEdit: "Rediger",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Genererer...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Redigering...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI kunne ikke lage et filter. Prøv igjen.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI kunne ikke lage et filter av denne beskrivelsen.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "d",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "m",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "å",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "t",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "T",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "M",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "f",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "F",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "For å velge",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "for å veksle",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "For å navigere",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "for å fortsette",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "å underkaste seg",
  // [Auto-translated] "or"
  keyboardHintOrText: "eller",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "For en ny linje",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Til neste alternativ",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "Å flytte",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "å åpne",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "for å avslutte",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "for fet skrift",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "for kursiv",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "for understrekning",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatering",
  // [Auto-translated] "Bold"
  richTextBold: "Fet skrift",
  // [Auto-translated] "Italic"
  richTextItalic: "Kursiv",
  // [Auto-translated] "Underline"
  richTextUnderline: "Understrek",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Gjennomslag",
  // [Auto-translated] "Link"
  richTextLink: "Lenke",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Punktliste",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Nummerert liste",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Klar formatering",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Lenketittel",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Fjern lenke",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopier lenke",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Rediger lenke",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// eller mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Skriv inn en lenke som starter med http://, https:// eller mailto:"
};

setupLocale({ localeCode: "no", strings: norwegianSurveyStrings, nativeName: "norsk", englishName: "Norwegian" });
