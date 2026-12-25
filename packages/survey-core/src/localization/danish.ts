import { setupLocale } from "survey-core";

export var danishSurveyStrings = {
  // "Previous"
  pagePrevText: "Tilbage",
  // "Next"
  pageNextText: "Videre",
  // [Auto-translated] "First"
  pageFirstText: "Første",
  // [Auto-translated] "Last"
  pageLastText: "Sidste",
  // [Auto-translated] "of {0}"
  pagerTotalText: "af {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Vælg side",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sorter efter {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Høj - Lav",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Lav - Høj",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabet, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Nyeste første",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Ældste første",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sorteret efter {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, så ved {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sorter efter",
  // [Auto-translated] "Default"
  sortDefaultText: "Default",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sorteringsfelt",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sorteringsrækkefølge",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Tilføj sorteringsniveau",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Fjern sorteringsniveau {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sorteringsfelt {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sorteringsrækkefølge {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Vis alle sortniveauer",
  // [Auto-translated] "Add New"
  sortAddNewText: "Tilføj nyt",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Flyt sorteringsniveau {0}",
  // "Complete"
  completeText: "Færdig",
  // "Preview"
  previewText: "Forpremiere",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Forhåndsvisning",
  // "Edit"
  editText: "Redigér",
  // [Auto-translated] "Start"
  startSurveyText: "Start",
  // [Auto-translated] "Please leave a comment"
  commentText: "Efterlad venligst en kommentar",
  // "Other (describe)"
  otherItemText: "Valgfrit svar...",
  // "None"
  noneItemText: "Ingen",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Nægt at svare",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Ved ikke",
  // "Select All"
  selectAllItemText: "Vælg alle",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Fravælg alle",
  // "Page {0} of {1}"
  progressText: "Side {0} af {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} af {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Optag {0} af {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Besvarede {0} / {1} spørgsmål",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Spørgsmål {0} af {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Der er ingen synlige spørgsmål.",
  // "Thank you for completing the survey"
  completingSurvey: "Mange tak for din besvarelse!",
  // "You have already completed this survey."
  completingSurveyBefore: "Vores data viser at du allerede har gennemført dette spørgeskema.",
  // "Loading Survey..."
  loadingSurvey: "Spørgeskemaet hentes fra serveren...",
  // "Select..."
  placeholder: "Vælg...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Markere...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Markere...",
  // "value"
  value: "værdi",
  // "Response required."
  requiredError: "Besvar venligst spørgsmålet.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Du skal vælge Ja for at fortsætte.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Værdien er forkert.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Værdien indeholder ukendte nøgler: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Besvar venligst mindst ét spørgsmål.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Besvar venligst spørgsmål i alle rækker.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Hver række skal have en entydig værdi.",
  // "The value should be numeric."
  numericError: "Angiv et tal.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "Værdien bør ikke være mindre end {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Indtast en værdi, der matcher trinstørrelsen på {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "Værdien bør ikke være større end {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Ugyldig input",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Numre er ikke tilladt.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Udfyld venligst værdien for at matche det krævede format.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Angiv mindst {0} tegn.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Please enter less than {0} characters.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Angiv mere end {0} og mindre end {1} tegn.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Udfyld mindst {0} rækker.",
  // "Please select at least {0} option(s)."
  minSelectError: "Vælg venligst mindst {0} svarmulighed(er).",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Vælg venligst færre {0} svarmuligheder(er).",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' skal være lig med eller større end {1} og lig med eller mindre end {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' skal være lig med eller større end {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' skal være lig med eller mindre end {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Angiv venligst en gyldig e-mail adresse.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Udtrykket: {0} skal returnere 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Forespørgslen returnerede fejlen '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Forespørgslen returnerede ingen data eller 'path' parameteren er forkert",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Filstørrelsen må ikke overstige {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Det maksimale antal filer, du kan uploade, er {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Filer kan ikke uploades. Tilføj en handler for hændelsen 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Angiv en værdi for dit valgfrie svar.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Værdien '{0}' er ikke en af de tilgængelige muligheder.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Din fil bliver uploadet. Vent nogle sekunder og prøv eventuelt igen.",
  // "Loading..."
  loadingFile: "Indlæser...",
  // "Choose file(s)..."
  chooseFile: "Vælg fil(er)...",
  // "No file selected"
  noFileChosen: "Ingen fil er valgt",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Træk og slip en fil her, eller klik på knappen nedenfor for at vælge en fil, der skal uploades.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Vil du fjerne den?",
  // "This value should be unique."
  keyDuplicationError: "Denne værdi skal være unik.",
  // "Add Column"
  addColumn: "Tilføj kolonne",
  // "Add Row"
  addRow: "Tilføj række",
  // "Remove"
  removeRow: "Fjern",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Flyt række {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Der er ingen rækker.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Række {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Tilføj ny",
  // "Remove"
  removePanel: "Fjern",
  // [Auto-translated] "Show Details"
  showDetails: "Vis detaljer",
  // [Auto-translated] "Hide Details"
  hideDetails: "Skjul detaljer",
  // "item"
  choices_Item: "valg",
  // [Auto-translated] "Choice option"
  choices_Choice: "Valgmulighed",
  // "Column"
  matrix_column: "Kolonne",
  // "Row"
  matrix_row: "Række",
  // [Auto-translated] "text"
  multipletext_itemname: "Tekst",
  // "The results are being saved on the server..."
  savingData: "Resultaterne bliver gemt på serveren...",
  // "An error occurred and we could not save the results."
  savingDataError: "Der opstod en fejl og vi kunne ikke gemme resultatet.",
  // "The results were saved successfully!"
  savingDataSuccess: "Resultatet blev gemt!",
  // "Try again"
  saveAgainButton: "Prøv igen",
  // [Auto-translated] "min"
  timerMin: "Min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Du har brugt {0} på denne side og {1} i alt.",
  // "You have spent {0} on this page."
  timerSpentPage: "Du har brugt {0} på denne side.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Du har brugt {0} i alt.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Du har brugt {0} af {1} på denne side og {2} af {3} i alt.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Du har brugt {0} af {1} på denne side.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Du har brugt {0} af {1} i alt.",
  // "Clear"
  clearCaption: "Fjern",
  // [Auto-translated] "Select"
  selectCaption: "Markere",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Tilmeld dig her",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Ingen underskrift",
  // "Select File"
  chooseFileCaption: "Vælg fil",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Tag billede",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Klik på knappen nedenfor for at tage et billede med kameraet.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Træk og slip, eller vælg en fil, der skal uploades, eller tag et billede med kameraet.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Erstat fil",
  // "Remove this file"
  removeFileCaption: "Fjern denne fil",
  // "Yes"
  booleanCheckedLabel: "Ja",
  // "No"
  booleanUncheckedLabel: "Ingen",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Er du sikker på, at du vil fjerne denne fil: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Er du sikker på, at du vil fjerne alle filer?",
  // "Question Title"
  questionTitlePatternText: "Spørgsmåls titel",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Aflyse",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Anvende",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Luk",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Skriv for at søge...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Ingen data at vise",
  // [Auto-translated] "Loading..."
  loadingPage: "Pålæsning...",
  // [Auto-translated] "Loading..."
  loadingData: "Pålæsning...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Ingen tilmeldinger endnu.\nKlik på knappen nedenfor for at tilføje en ny post.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Ingen poster",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nyt panel",
  // [Auto-translated] "More"
  more: "Mere",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Alle valg er udvalgt til rangering",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Træk valgmuligheder her for at rangere dem",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang for {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Aflyse",
  // "Create \"{0}\" item..."
  createCustomItem: "Opret \"{0}\" element...",
  // [Auto-translated] "Table of contents"
  toc: "Indholdsfortegnelse",
  // [Auto-translated] "Progress bar"
  progressbar: "Statuslinje",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Side {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Tomt",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ikke tomt",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Lig",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Er ikke lig",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Indeholder",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Indeholder ikke",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Nogen af",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ingen af",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Hele",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Større end",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Mindre end",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Større end eller lig med",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Mindre end eller lig med",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Alle filtre",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Alle filtre: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtre",
  // [Auto-translated] "Search"
  filterSearchLabel: "Søg",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Søg efter {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} eller {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, eller {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Vis mere",
  // [Auto-translated] "Show Less"
  filterShowLess: "Vis mindre",
  // [Auto-translated] "Clear All"
  filterClearAll: "Ryd alt",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clear {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filterindstillinger",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Gem som...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Gem",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Tilføj \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filterindstillinger",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Vis {0} elementer",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Vis 1 vare",
  // [Auto-translated] "Show results"
  filterShowResults: "Vis resultater",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nyt filterpreset",
  // [Auto-translated] "Preset name"
  filterPresetName: "Forudindstillet navn",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Felter, der skal filtreres efter",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filterudtryk",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Indtast et forudindstillet navn.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Et preset med dette navn eksisterer allerede.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Vælg mindst ét felt til filtrering.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Vælg mindst én værdi for hvert valgt felt.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Indtast et udtryk.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Udtrykket er ikke gyldigt.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Brug et udtryk",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Vælg felter",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Skriv et udtryk her...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Rediger filterforudindstilling",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Slet",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Tilføj nyt...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Rediger valgt...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Udtryk",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Rediger...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Søg i filtre og forudindstillinger",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Intet fundet, prøv forskellige søgeord",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Generer et filter med AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Rediger forudindstilling med AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Beskriv det filter, du ønsker...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generer filter",
  // [Auto-translated] "Edit"
  filterAiEdit: "Rediger",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Genererer...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Redigering...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI kunne ikke lave et filter. Prøv igen.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI kunne ikke lave et filter ud af denne beskrivelse.",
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
  keyboardHintSelectText: "At vælge",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "at skifte til og fra",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "At navigere",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "at fortsætte",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "at indsende",
  // [Auto-translated] "or"
  keyboardHintOrText: "eller",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "For en ny linje",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "til næste mulighed",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "at bevæge sig",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "at åbne",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Lukker",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "for fed",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "for kursiv",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "for understrik",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatering",
  // [Auto-translated] "Bold"
  richTextBold: "Fed",
  // [Auto-translated] "Italic"
  richTextItalic: "Kursiv",
  // [Auto-translated] "Underline"
  richTextUnderline: "Understrik",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Opdelte punktopstillinger",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Nummereret liste",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Klar formatering",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Linktitel",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Fjern link",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopier link",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Rediger link",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// eller mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Indtast et link, der starter med http://, https:// eller mailto:"
};

setupLocale({ localeCode: "da", strings: danishSurveyStrings, nativeName: "dansk", englishName: "Danish" });