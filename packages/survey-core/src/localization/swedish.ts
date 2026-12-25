import { setupLocale } from "survey-core";

export var swedishSurveyStrings = {
  // "Previous"
  pagePrevText: "Föregående",
  // "Next"
  pageNextText: "Nästa",
  // "First"
  pageFirstText: "Första",
  // "Last"
  pageLastText: "Sista",
  // "of {0}"
  pagerTotalText: "av {0}",
  // "Select Page"
  pagerSelectPageTitle: "Välj sida",
  // "Sort by {0}"
  sortByColumnText: "Sortera efter {0}",
  // "High - Low"
  sortHighLowText: "Högst till lägst",
  // "Low - High"
  sortLowHighText: "Lägst till högst",
  // "Alphabet, A - Z"
  sortAZText: "Alfabetiskt, A–Ö",
  // "Alphabet, Z - A"
  sortZAText: "Alfabetiskt, Ö–A",
  // "Newest first"
  sortNewestFirstText: "Nyast först",
  // "Oldest first"
  sortOldestFirstText: "Äldst först",
  // "Sorted by {0}"
  sortOrderText: "Sorterat efter {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // "{0}, then by {1}"
  sortOrderNextText: "{0}, sedan efter {1}",
  // "Sort by"
  sortByText: "Sortera efter",
  // "Default"
  sortDefaultText: "Standard",
  // "Sort field"
  sortFieldAriaLabel: "Sorteringsfält",
  // "Sort order"
  sortDirectionAriaLabel: "Sorteringsordning",
  // "Add sort level"
  sortAddLevelText: "Lägg till sorteringsnivå",
  // "Remove sort level {0}"
  sortRemoveLevelText: "Ta bort sorteringsnivå {0}",
  // "Sort field {0}"
  sortLevelFieldAriaLabel: "Sorteringsfält {0}",
  // "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sorteringsordning {0}",
  // "Show all sort levels"
  sortMoreAriaLabel: "Visa alla sorteringsnivåer",
  // "Add New"
  sortAddNewText: "Lägg till ny",
  // "Move sort level {0}"
  sortMoveLevelAriaLabel: "Flytta sorteringsnivå {0}",
  // "Complete"
  completeText: "Slutför",
  // "Preview"
  previewText: "Förhandsgranska",
  // "Preview"
  previewNavigationTitle: "Förhandsgranskning",
  // "Edit"
  editText: "Redigera",
  // "Start"
  startSurveyText: "Starta",
  // "Please leave a comment"
  commentText: "Lämna gärna en kommentar",
  // "Other (describe)"
  otherItemText: "Annat (beskriv)",
  // "None"
  noneItemText: "Ingen",
  // "Refuse to answer"
  refuseItemText: "Vill inte svara",
  // "Don't know"
  dontKnowItemText: "Vet inte",
  // "Select All"
  selectAllItemText: "Markera alla",
  // "Deselect all"
  deselectAllItemText: "Avmarkera alla",
  // "Page {0} of {1}"
  progressText: "Sida {0} av {1}",
  // "{0} of {1}"
  indexText: "{0} av {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} av {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1} frågor besvarade",
  // "Question {0} of {1}"
  questionPositionProgressText: "Fråga {0} av {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Enkäten innehåller inga synliga element.",
  // "Thank you for completing the survey"
  completingSurvey: "Tack för att du slutförde enkäten",
  // "You have already completed this survey."
  completingSurveyBefore: "Du har redan slutfört den här enkäten.",
  // "Loading Survey..."
  loadingSurvey: "Laddar enkäten...",
  // "Select..."
  placeholder: "Välj...",
  // "Select..."
  ratingOptionsCaption: "Välj...",
  // "Select..."
  buttongroupOptionsCaption: "Välj...",
  // "value"
  value: "värde",
  // "Response required."
  requiredError: "Frågan är obligatorisk.",
  // "You must select Yes to continue."
  requireTrueError: "Du måste välja Ja för att fortsätta.",
  // "The value is incorrect."
  incorrectValueError: "Värdet är felaktigt.",
  // "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Värdet innehåller okända nycklar: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Svar krävs: besvara minst en fråga.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Svar krävs: besvara frågorna på alla rader.",
  // "Each row must have a unique value."
  eachRowUniqueError: "Varje rad måste ha ett unikt värde.",
  // "The value should be numeric."
  numericError: "Värdet ska vara numeriskt.",
  // "The value should not be less than {0}"
  minError: "Värdet får inte vara mindre än {0}",
  // "Please enter a value that matches the step size of {0}."
  stepError: "Ange ett värde som följer stegstorleken {0}.",
  // "The value should not be greater than {0}"
  maxError: "Värdet får inte vara större än {0}",
  // "Invalid input"
  invalidInputError: "Ogiltig inmatning",
  // "Numbers are not allowed."
  textNoDigitsAllow: "Siffror är inte tillåtna.",
  // "Please complete the value to match the required format."
  incompletePatternError: "Fyll i hela värdet enligt det format som krävs.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Ange minst {0} tecken.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Ange högst {0} tecken.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Ange minst {0} och högst {1} tecken.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Fyll i minst {0} rad(er).",
  // "Please select at least {0} option(s)."
  minSelectError: "Välj minst {0} alternativ.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Välj högst {0} alternativ.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' ska vara minst {1} och högst {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' ska vara minst {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' ska vara högst {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Ange en giltig e-postadress.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Uttrycket: {0} ska returnera 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Begäran returnerade felet '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Begäran returnerade tomma data eller så är egenskapen 'path' felaktig",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Filstorleken får inte överstiga {0}.",
  // "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "byte, KB, MB, GB, TB",
  // "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Det maximala antalet filer du kan ladda upp är {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Filer kan inte laddas upp. Lägg till en hanterare för händelsen 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Svar krävs: ange ett annat värde.",
  // "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Värdet '{0}' är inte ett av de tillgängliga alternativen.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Din fil laddas upp. Vänta några sekunder och försök igen.",
  // "Loading..."
  loadingFile: "Laddar...",
  // "Choose file(s)..."
  chooseFile: "Välj fil(er)...",
  // "No file selected"
  noFileChosen: "Ingen fil vald",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Dra och släpp en fil här eller klicka på knappen nedan för att välja en fil att ladda upp.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Vill du ta bort den här posten?",
  // "This value should be unique."
  keyDuplicationError: "Det här värdet ska vara unikt.",
  // "Add Column"
  addColumn: "Lägg till kolumn",
  // "Add Row"
  addRow: "Lägg till rad",
  // "Remove"
  removeRow: "Ta bort",
  // "Move row {0}"
  moveRowAriaLabel: "Flytta rad {0}",
  // "There are no rows."
  noRowsText: "Det finns inga rader.",
  // "Row {rowIndex}"
  rowIndexTemplateTitle: "Rad {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Lägg till ny",
  // "Remove"
  removePanel: "Ta bort",
  // "Show Details"
  showDetails: "Visa detaljer",
  // "Hide Details"
  hideDetails: "Dölj detaljer",
  // "item"
  choices_Item: "alternativ",
  // "Choice option"
  choices_Choice: "Svarsalternativ",
  // "Column"
  matrix_column: "Kolumn",
  // "Row"
  matrix_row: "Rad",
  // [Auto-translated] "text"
  multipletext_itemname: "Text",
  // "The results are being saved on the server..."
  savingData: "Resultaten sparas på servern...",
  // "An error occurred and we could not save the results."
  savingDataError: "Ett fel inträffade och vi kunde inte spara resultaten.",
  // "The results were saved successfully!"
  savingDataSuccess: "Resultaten har sparats!",
  // "Try again"
  saveAgainButton: "Försök igen",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "sek",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Du har använt {0} på den här sidan och {1} totalt.",
  // "You have spent {0} on this page."
  timerSpentPage: "Du har använt {0} på den här sidan.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Du har använt {0} totalt.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Du har använt {0} av {1} på den här sidan och {2} av {3} totalt.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Du har använt {0} av {1} på den här sidan.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Du har använt {0} av {1} totalt.",
  // "Clear"
  clearCaption: "Rensa",
  // "Select"
  selectCaption: "Välj",
  // "Sign here"
  signaturePlaceHolder: "Signera här",
  // "No signature"
  signaturePlaceHolderReadOnly: "Ingen signatur",
  // "Select File"
  chooseFileCaption: "Välj fil",
  // "Take Photo"
  takePhotoCaption: "Ta foto",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "Klicka på knappen nedan för att ta ett foto med kameran.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Dra och släpp eller välj en fil att ladda upp, eller ta ett foto med kameran.",
  // "Replace file"
  replaceFileCaption: "Ersätt fil",
  // "Remove this file"
  removeFileCaption: "Ta bort den här filen",
  // "Yes"
  booleanCheckedLabel: "Ja",
  // "No"
  booleanUncheckedLabel: "Nej",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Är du säker på att du vill ta bort den här filen: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Är du säker på att du vill ta bort alla filer?",
  // "Question Title"
  questionTitlePatternText: "Frågetitel",
  // "Cancel"
  modalCancelButtonText: "Avbryt",
  // "Apply"
  modalApplyButtonText: "Verkställ",
  // "Close"
  popupCloseButtonText: "Stäng",
  // "Type to search..."
  filterStringPlaceholder: "Skriv för att söka...",
  // "No data to display"
  emptyMessage: "Inga data att visa",
  // "Loading..."
  loadingPage: "Laddar...",
  // "Loading..."
  loadingData: "Laddar...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Inga poster än.\nKlicka på knappen nedan för att lägga till en ny post.",
  // "No entries"
  noEntriesReadonlyText: "Inga poster",
  // "New Panel"
  tabTitlePlaceholder: "Ny panel",
  // "More"
  more: "Mer",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Alla alternativ är valda för rangordning",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Dra alternativ hit för att rangordna dem",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang för {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // "Cancel"
  cancel: "Avbryt",
  // "Create \"{0}\" item..."
  createCustomItem: "Skapa objektet \"{0}\"...",
  // "Table of contents"
  toc: "Innehållsförteckning",
  // "Progress bar"
  progressbar: "Förloppsindikator",
  // "Page {0}"
  progressbarPage: "Sida {0}",
  // "Empty"
  conditionOperatorEmpty: "Tomt",
  // "Not empty"
  conditionOperatorNotempty: "Inte tomt",
  // "Equals"
  conditionOperatorEqual: "Lika med",
  // "Does not equal"
  conditionOperatorNotequal: "Inte lika med",
  // "Contains"
  conditionOperatorContains: "Innehåller",
  // "Does not contain"
  conditionOperatorNotcontains: "Innehåller inte",
  // "Any of"
  conditionOperatorAnyof: "Något av",
  // "None of"
  conditionOperatorNoneof: "Inget av",
  // "All of"
  conditionOperatorAllof: "Alla av",
  // "Greater than"
  conditionOperatorGreater: "Större än",
  // "Less than"
  conditionOperatorLess: "Mindre än",
  // "Greater than or equal to"
  conditionOperatorGreaterorequal: "Större än eller lika med",
  // "Less than or equal to"
  conditionOperatorLessorequal: "Mindre än eller lika med",
  // "All Filters"
  filterAllFilters: "Alla filter",
  // "All Filters: {0}"
  filterAllFiltersCount: "Alla filter: {0}",
  // "Filters"
  filterDialogTitle: "Filter",
  // "Search"
  filterSearchLabel: "Sök",
  // "Search by {0}"
  filterSearchPlaceholder: "Sök på {0}",
  // "{0} or {1}"
  filterSearchFieldsOr: "{0} eller {1}",
  // "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} eller {1}",
  // "Show More"
  filterShowMore: "Visa fler",
  // "Show Less"
  filterShowLess: "Visa färre",
  // "Clear All"
  filterClearAll: "Rensa allt",
  // "Clear {0}"
  filterClearChip: "Rensa {0}",
  // "Filter Presets"
  filterPreset: "Filterförinställningar",
  // "Save as..."
  filterSaveAs: "Spara som...",
  // "Save"
  filterSaveAsSave: "Spara",
  // "Add \"{0}\"..."
  filterAddCustomValue: "Lägg till \"{0}\"...",
  // "Filter Presets"
  filterPresetsTitle: "Filterförinställningar",
  // "Show {0} items"
  filterShowResultsCount: "Visa {0} objekt",
  // "Show 1 item"
  filterShowOneResult: "Visa 1 objekt",
  // "Show results"
  filterShowResults: "Visa resultat",
  // "New Filter Preset"
  filterAddPresetTitle: "Ny filterförinställning",
  // "Preset name"
  filterPresetName: "Namn på förinställning",
  // "Fields to filter by"
  filterPresetFieldsLabel: "Fält att filtrera efter",
  // "Filter expression"
  filterPresetExpressionLabel: "Filteruttryck",
  // "Enter a preset name."
  filterPresetNameRequired: "Ange ett namn på förinställningen.",
  // "A preset with this name already exists."
  filterPresetTitleExists: "Det finns redan en förinställning med det här namnet.",
  // "Select at least one field to filter by."
  filterPresetNoConditions: "Välj minst ett fält att filtrera efter.",
  // "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Välj minst ett värde för varje valt fält.",
  // "Enter an expression."
  filterPresetNoExpression: "Ange ett uttryck.",
  // "The expression is not valid."
  filterPresetInvalidExpression: "Uttrycket är inte giltigt.",
  // "Use an Expression"
  filterEditAsText: "Använd ett uttryck",
  // "Select Fields"
  filterEditAsFields: "Välj fält",
  // "Type an expression here..."
  filterExpressionPlaceholder: "Skriv ett uttryck här...",
  // "Edit Filter Preset"
  filterEditPreset: "Redigera filterförinställning",
  // "Delete"
  filterDeletePreset: "Ta bort",
  // "Add New..."
  filterAddPreset: "Lägg till ny...",
  // "Edit Selected..."
  filterEditSelected: "Redigera vald...",
  // "{0} Expression"
  filterPresetExpression: "Uttryck för {0}",
  // "Edit..."
  filterEditExpression: "Redigera...",
  // "Search in filters and presets"
  filterSearchInFilters: "Sök i filter och förinställningar",
  // "Nothing found, try different keywords"
  filterNothingFound: "Inga träffar, prova andra sökord",
  // "Generate a filter with AI"
  filterAiPromptNew: "Generera ett filter med AI",
  // "Edit preset with AI"
  filterAiPromptEdit: "Redigera förinställning med AI",
  // "Describe the filter you want..."
  filterAiPromptPlaceholder: "Beskriv filtret du vill ha...",
  // "Generate Filter"
  filterAiCreate: "Generera filter",
  // "Edit"
  filterAiEdit: "Redigera",
  // "Generating..."
  filterAiCreating: "Genererar...",
  // "Editing..."
  filterAiEditing: "Redigerar...",
  // "AI could not make a filter. Try again."
  filterAiError: "AI kunde inte skapa något filter. Försök igen.",
  // "AI could not make a filter of this description."
  filterAiEmpty: "AI kunde inte skapa något filter utifrån den här beskrivningen.",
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
  // "to select"
  keyboardHintSelectText: "för att välja",
  // "to toggle"
  keyboardHintToggleText: "för att växla",
  // "to navigate"
  keyboardHintNavigateText: "för att navigera",
  // "to continue"
  keyboardHintContinueText: "för att fortsätta",
  // "to submit"
  keyboardHintSubmitText: "för att skicka",
  // "or"
  keyboardHintOrText: "eller",
  // "for a new line"
  keyboardHintNewLineText: "för en ny rad",
  // "to next option"
  keyboardHintNextItemText: "till nästa alternativ",
  // "to move"
  keyboardHintMoveText: "för att flytta",
  // "to open"
  keyboardHintOpenText: "för att öppna",
  // "to close"
  keyboardHintCloseText: "för att stänga",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "för fetstil",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "för kursiv stil",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "för understrykning",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatering",
  // [Auto-translated] "Bold"
  richTextBold: "Fetstil",
  // [Auto-translated] "Italic"
  richTextItalic: "Kursiv",
  // [Auto-translated] "Underline"
  richTextUnderline: "Understryk",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Genomslagning",
  // [Auto-translated] "Link"
  richTextLink: "Länk",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Punktlista",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Numrerad lista",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Tydlig formatering",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Länkens titel",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Ta bort länk",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopiera länk",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Redigera länk",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// eller mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Ange en länk som börjar med http://, https:// eller mailto:"
};

setupLocale({ localeCode: "sv", strings: swedishSurveyStrings, nativeName: "svenska", englishName: "Swedish" });