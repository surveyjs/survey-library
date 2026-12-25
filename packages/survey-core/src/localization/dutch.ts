import { setupLocale } from "survey-core";

export var dutchSurveyStrings = {
  // "Previous"
  pagePrevText: "Vorige",
  // "Next"
  pageNextText: "Volgende",
  // [Auto-translated] "First"
  pageFirstText: "Eerste",
  // [Auto-translated] "Last"
  pageLastText: "Laatste",
  // [Auto-translated] "of {0}"
  pagerTotalText: "van {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Selecteer pagina",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sorteer op {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Hoog - Laag",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Laag - Hoog",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabet, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Nieuwste primeur",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Oudste eerste",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sorteer op {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, dan door {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sorteer op",
  // [Auto-translated] "Default"
  sortDefaultText: "Standaard",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sorteerveld",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sorteervolgorde",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Voeg sorteerniveau toe",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Verwijder sorteerniveau {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sorteerveld {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sorteervolgorde {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Laat alle sorteerniveaus zien",
  // [Auto-translated] "Add New"
  sortAddNewText: "Voeg Nieuw toe",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Plaats op niveau {0}",
  // "Complete"
  completeText: "Verzenden",
  // "Preview"
  previewText: "Voorbeeld",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Preview",
  // "Edit"
  editText: "Bewerk",
  // [Auto-translated] "Start"
  startSurveyText: "Start",
  // [Auto-translated] "Please leave a comment"
  commentText: "Laat een reactie achter",
  // "Other (describe)"
  otherItemText: "Anders, nl.",
  // "None"
  noneItemText: "Geen",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Weiger te antwoorden",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Weet niet",
  // "Select All"
  selectAllItemText: "Selecteer Alles",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Alles deselecteren",
  // "Page {0} of {1}"
  progressText: "Pagina {0} van {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} van {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Record {0} of {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Paneel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Geantwoord {0}/{1} vragen",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Vraag {0} van {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Er is geen zichtbare pagina of vraag in deze vragenlijst",
  // "Thank you for completing the survey"
  completingSurvey: "Bedankt voor het invullen van de vragenlijst",
  // "You have already completed this survey."
  completingSurveyBefore: "Onze gegevens tonen aan dat je deze vragenlijst reeds beantwoord hebt.",
  // "Loading Survey..."
  loadingSurvey: "De vragenlijst is aan het laden...",
  // "Select..."
  placeholder: "Kies...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Selecteren...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Selecteren...",
  // "value"
  value: "waarde",
  // "Response required."
  requiredError: "Dit is een vereiste vraag",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Je moet Ja kiezen om door te gaan.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "De waarde is onjuist.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "De waarde bevat onbekende sleutels: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Gelieve ten minste een vraag te beantwoorden.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Deze vraag vereist één antwoord per rij",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Elke rij moet een unieke waarde hebben.",
  // "The value should be numeric."
  numericError: "Het antwoord moet een getal zijn",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "De waarde mag niet lager zijn dan {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Voer een waarde in die overeenkomt met de stapgrootte van {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "De waarde mag niet groter zijn dan {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Ongeldige invoer",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Nummers zijn niet toegestaan.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Vul de waarde in om aan het vereiste formaat te voldoen.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Vul minstens {0} karakters in",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Gelieve minder dan {0} karakters in te vullen.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Gelieve meer dan {0} en minder dan {1} karakters in te vullen.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Gelieve ten minste {0} rijen in te vullen.",
  // "Please select at least {0} option(s)."
  minSelectError: "Selecteer minimum {0} antwoorden",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Selecteer niet meer dan {0} antwoorden",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Uw antwoord '{0}' moet groter of gelijk zijn aan {1} en kleiner of gelijk aan {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Uw antwoord '{0}' moet groter of gelijk zijn aan {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Uw antwoord '{0}' moet groter of gelijk zijn aan {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Vul een geldig e-mailadres in",
  // "The expression: {0} should return 'true'."
  invalidExpression: "De uitdrukking: {0} moet 'waar' teruggeven.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "De vraag keerde een fout terug '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "De vraag gaf een leeg antwoord terug of de 'pad' eigenschap is niet correct",
  // "The file size should not exceed {0}."
  exceedMaxSize: "De grootte van het bestand mag niet groter zijn dan {0}",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Het maximale aantal bestanden dat je kunt uploaden is {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Bestanden kunnen niet worden geüpload. Voeg een handler toe voor de gebeurtenis 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Vul het veld 'Anders, nl.' in",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "De waarde '{0}' is niet een van de beschikbare opties.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Uw bestand wordt geüpload. Gelieve enkele seconden te wachten en opnieuw te proberen.",
  // "Loading..."
  loadingFile: "Laden...",
  // "Choose file(s)..."
  chooseFile: "Kies uw bestand(en)...",
  // "No file selected"
  noFileChosen: "Geen bestand gekozen",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Sleep het bestand naar hier",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Wilt u deze gegevens verwijderen?",
  // "This value should be unique."
  keyDuplicationError: "Deze waarde moet uniek zijn.",
  // "Add Column"
  addColumn: "Voeg kolom toe",
  // "Add Row"
  addRow: "Voeg rij toe",
  // "Remove"
  removeRow: "Verwijder",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Rij {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Er zijn geen rijen.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Rij {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Nieuwe toevoegen",
  // "Remove"
  removePanel: "Verwijder",
  // [Auto-translated] "Show Details"
  showDetails: "Toon details",
  // [Auto-translated] "Hide Details"
  hideDetails: "Verberg details",
  // "item"
  choices_Item: "onderwerp",
  // [Auto-translated] "Choice option"
  choices_Choice: "Keuze optie",
  // "Column"
  matrix_column: "Kolom",
  // "Row"
  matrix_row: "Rij",
  // [Auto-translated] "text"
  multipletext_itemname: "Tekst",
  // "The results are being saved on the server..."
  savingData: "De resultaten worden bewaard op de server...",
  // "An error occurred and we could not save the results."
  savingDataError: "Er was een probleem en we konden de resultaten niet bewaren.",
  // "The results were saved successfully!"
  savingDataSuccess: "De resultaten werden succesvol bewaard!",
  // "Try again"
  saveAgainButton: "Probeer opnieuw",
  // "min"
  timerMin: "minimum",
  // [Auto-translated] "sec"
  timerSec: "sec",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "U heeft {0} gespendeerd op deze pagina en {1} in totaal.",
  // "You have spent {0} on this page."
  timerSpentPage: "U heeft {0} op deze pagina gespendeerd.",
  // "You have spent {0} in total."
  timerSpentSurvey: "U heeft in totaal {0} gespendeerd.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "U heeft {0} van {1} op deze pagina gespendeerd en {2} van {3} in totaal.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "U heeft {0} van {1} gespendeerd op deze pagina.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "U heeft {0} van {1} in het totaal.",
  // "Clear"
  clearCaption: "Verwijder",
  // [Auto-translated] "Select"
  selectCaption: "Selecteren",
  // "Sign here"
  signaturePlaceHolder: "Hier tekenen",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Geen handtekening",
  // "Select File"
  chooseFileCaption: "Gekozen bestand",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Foto maken",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Klik op de onderstaande knop om een foto te maken met de camera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Sleep en zet neer of selecteer een bestand om te uploaden of maak een foto met de camera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Bestand vervangen",
  // "Remove this file"
  removeFileCaption: "Verwijder dit bestand",
  // "Yes"
  booleanCheckedLabel: "Ja",
  // "No"
  booleanUncheckedLabel: "Nee",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Weet u zeker dat u deze file wilt verwijderen: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Weet u zeker dat u al deze files wilt verwijderen?",
  // "Question Title"
  questionTitlePatternText: "Titel van de vraag",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Annuleren",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Toepassen",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Sluit",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Typ om te zoeken...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Geen gegevens om weer te geven",
  // [Auto-translated] "Loading..."
  loadingPage: "Laden...",
  // [Auto-translated] "Loading..."
  loadingData: "Laden...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Nog geen inschrijvingen.\nKlik op de onderstaande knop om een nieuw item toe te voegen.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Geen inzendingen",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nieuw paneel",
  // [Auto-translated] "More"
  more: "Meer",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Alle keuzes zijn geselecteerd voor rangschikking",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Sleep keuzes hierheen om ze te rangschikken",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang voor {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Annuleren",
  // "Create \"{0}\" item..."
  createCustomItem: "Maak een \"{0}\" item...",
  // [Auto-translated] "Table of contents"
  toc: "Inhoudsopgave",
  // [Auto-translated] "Progress bar"
  progressbar: "Voortgangsbalk",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Pagina {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Leeg",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Niet leeg",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Gelijk",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Is niet gelijk aan",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Bevat",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Bevat niet",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Elk van",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Geen van",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Alles van",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Groter dan",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Minder dan",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Groter dan of gelijk aan",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Minder dan of gelijk aan",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Alle filters",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Alle filters: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filters",
  // [Auto-translated] "Search"
  filterSearchLabel: "Zoeken",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Zoeken op {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} of {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, of {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Meer weergeven",
  // [Auto-translated] "Show Less"
  filterShowLess: "Minder weergeven",
  // [Auto-translated] "Clear All"
  filterClearAll: "Alles schoonmaken",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clear {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filterpresets",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Opgeslagen als...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Opslaan",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Voeg \"{0}\" toe...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filterpresets",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Toon {0} items",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "1 item weergeven",
  // [Auto-translated] "Show results"
  filterShowResults: "Resultaten tonen",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nieuwe filterpreset",
  // [Auto-translated] "Preset name"
  filterPresetName: "Vooraf ingestelde naam",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Velden waarop gefilterd moet worden",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filterexpressie",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Voer een vooraf ingestelde naam in.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Er bestaat al een preset met deze naam.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Selecteer ten minste één veld om op te filteren.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Selecteer ten minste één waarde voor elk geselecteerd veld.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Voer een uitdrukking in.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "De uitdrukking is niet geldig.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Gebruik een expressie",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Selecteer velden",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Typ hier een uitdrukking...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Filter-instelling bewerken",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Verwijderen",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Voeg nieuw toe...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Geselecteerde bewerkingen...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Uiting",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Zoeken in filters en presets",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Niets gevonden, probeer verschillende zoekwoorden",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Genereer een filter met AI",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Preset bewerken met AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Beschrijf het filter dat je wilt...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Filter genereren",
  // [Auto-translated] "Edit"
  filterAiEdit: "Edit",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Genereren...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Bewerken...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI kon geen filter maken. Probeer het opnieuw.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AI kon geen filter maken van deze beschrijving.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "d",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "m",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "j",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "u",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "U",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "M",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "t",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "T",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "om te selecteren",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "om te wisselen",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Om te navigeren",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "om door te gaan",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "om zich te onderwerpen",
  // [Auto-translated] "or"
  keyboardHintOrText: "of",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "voor een nieuwe lijn",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Naar volgende optie",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "om te bewegen",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "om te openen",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "om te sluiten",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "voor vetgedrukt",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "voor cursief",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "voor onderstreping",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Opmaak",
  // [Auto-translated] "Bold"
  richTextBold: "Vetgedrukt",
  // [Auto-translated] "Italic"
  richTextItalic: "Cursief",
  // [Auto-translated] "Underline"
  richTextUnderline: "Onderstreep",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Opsommingstekenlijst",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Genummerde lijst",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Duidelijke opmaak",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Linktitel",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Link verwijderen",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Link kopiëren",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Link bewerken",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// of mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Voer een link in die begint met http://, https:// of mailto:"
};

setupLocale({ localeCode: "nl", strings: dutchSurveyStrings, nativeName: "nederlands", englishName: "Dutch" });