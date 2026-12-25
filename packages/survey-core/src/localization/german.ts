import { setupLocale } from "survey-core";

export var germanSurveyStrings = {
  // "Previous"
  pagePrevText: "Zurück",
  // "Next"
  pageNextText: "Weiter",
  // [Auto-translated] "First"
  pageFirstText: "Erster",
  // [Auto-translated] "Last"
  pageLastText: "Letzter",
  // [Auto-translated] "of {0}"
  pagerTotalText: "von {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Seite auswählen",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Nach {0} sortieren",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Hoch - Niedrig",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Niedrig – Hoch",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alphabet, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alphabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Neueste Erste",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Ältester Erster",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sortiert nach {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, dann bis {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sortieren nach",
  // [Auto-translated] "Default"
  sortDefaultText: "Default",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sortierfeld",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sortierreihenfolge",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Sortierebene hinzufügen",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Sortierstufe entfernen {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sortierfeld {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sortierreihenfolge {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Zeigen Sie alle Sortierungsstufen",
  // [Auto-translated] "Add New"
  sortAddNewText: "Neue hinzufügen",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Move sort Level {0}",
  // "Complete"
  completeText: "Abschließen",
  // "Preview"
  previewText: "Vorschau",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Vorschau",
  // "Edit"
  editText: "Bearbeiten",
  // [Auto-translated] "Start"
  startSurveyText: "Start",
  // [Auto-translated] "Please leave a comment"
  commentText: "Bitte hinterlassen Sie einen Kommentar",
  // "Other (describe)"
  otherItemText: "Sonstiges (Bitte angeben)",
  // "None"
  noneItemText: "Nichts trifft zu",
  // "Refuse to answer"
  refuseItemText: "Antwort verweigern",
  // "Don't know"
  dontKnowItemText: "Weiß ich nicht",
  // "Select All"
  selectAllItemText: "Alles auswählen",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Alle abwählen",
  // "Page {0} of {1}"
  progressText: "Seite {0} von {1}",
  // "{0} of {1}"
  indexText: "{0} von {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Eintrag {0} von {1}",
  // "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Bereich {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1} Fragen beantwortet",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Frage {0} von {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Es sind keine Fragen vorhanden.",
  // "Thank you for completing the survey"
  completingSurvey: "Vielen Dank, dass Sie die Umfrage abgeschlossen haben!",
  // "You have already completed this survey."
  completingSurveyBefore: "Sie haben diese Umfrage bereits abgeschlossen.",
  // "Loading Survey..."
  loadingSurvey: "Umfrage wird geladen...",
  // "Select..."
  placeholder: "Bitte auswählen...",
  // "Select..."
  ratingOptionsCaption: "Tippen Sie hier, um zu bewerten...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Auswählen...",
  // "value"
  value: "Wert",
  // "Response required."
  requiredError: "Bitte beantworten Sie diese Frage.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Du musst Ja auswählen, um fortzufahren.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Der Wert ist falsch.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Der Wert enthält unbekannte Schlüssel: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Bitte beantworten Sie mindestens eine Frage.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Bitte beantworten Sie alle Fragen.",
  // "Each row must have a unique value."
  eachRowUniqueError: "Jede Zeile muss einen eindeutigen Wert haben.",
  // "The value should be numeric."
  numericError: "Der Wert muss eine Zahl sein.",
  // "The value should not be less than {0}"
  minError: "Der Wert sollte nicht kleiner als {0} sein",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Geben Sie einen Wert ein, der der Schrittweite von {0} entspricht.",
  // "The value should not be greater than {0}"
  maxError: "Der Wert sollte nicht größer als {0} sein",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Ungültige Eingabe",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Zahlen sind nicht erlaubt.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Bitte füllen Sie den Wert aus, um dem erforderlichen Format zu entsprechen.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Bitte geben Sie mindestens {0} Zeichen ein.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Bitte geben Sie nicht mehr als {0} Zeichen ein.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Bitte geben Sie mindestens {0} und maximal {1} Zeichen ein.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Bitte machen Sie in mindestens {0} Zeilen eine Eingabe.",
  // "Please select at least {0} option(s)."
  minSelectError: "Bitte wählen Sie mindestens {0} Antwort(en) aus.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Bitte wählen Sie nicht mehr als {0} Antwort(en) aus.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' muss größer oder gleich {1} und kleiner oder gleich {2} sein",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' muss größer oder gleich {1} sein",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' muss kleiner oder gleich {1} sein",
  // "Please enter a valid e-mail address."
  invalidEmail: "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "Der Ausdruck: {0} muss den Wert 'wahr' zurückgeben.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Ein Netzwerkdienst hat folgenden Fehler zurückgegeben '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "Eine Netzwerkdienst hat ungültige Daten zurückgegeben",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Die Datei darf nicht größer als {0} sein.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Die maximale Anzahl an Dateien, die du hochladen kannst, ist {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Dateien können nicht hochgeladen werden. Fügen Sie einen Handler für das Ereignis 'onUploadFiles' hinzu.",
  // "Response required: enter another value."
  otherRequiredError: "Bitte geben Sie einen Wert an.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Der Wert '{0}' ist keine der verfügbaren Optionen.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Bitte warten Sie bis der Upload Ihrer Dateien abgeschlossen ist.",
  // "Loading..."
  loadingFile: "Wird hochgeladen...",
  // "Choose file(s)..."
  chooseFile: "Datei(en) auswählen...",
  // "No file selected"
  noFileChosen: "Keine Datei ausgewählt",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Legen Sie hier eine Datei ab oder klicken Sie auf die Schaltfläche unten, um die Datei zu laden.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Wollen Sie den Eintrag löschen?",
  // "This value should be unique."
  keyDuplicationError: "Dieser Wert muss einmalig sein.",
  // "Add Column"
  addColumn: "Spalte hinzufügen",
  // "Add Row"
  addRow: "Zeile hinzufügen",
  // "Remove"
  removeRow: "Entfernen",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Reihe {0}",
  // "There are no rows."
  noRowsText: "Es gibt keine Reihen.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Zeile {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Neu hinzufügen",
  // "Remove"
  removePanel: "Entfernen",
  // "Show Details"
  showDetails: "Details anzeigen",
  // "Hide Details"
  hideDetails: "Details ausblenden",
  // "item"
  choices_Item: "Element",
  // [Auto-translated] "Choice option"
  choices_Choice: "Wahlmöglichkeit",
  // "Column"
  matrix_column: "Spalte",
  // "Row"
  matrix_row: "Zeile",
  // "text"
  multipletext_itemname: "Text",
  // "The results are being saved on the server..."
  savingData: "Die Ergebnisse werden auf dem Server gespeichert...",
  // "An error occurred and we could not save the results."
  savingDataError: "Es ist ein Fehler aufgetreten. Die Ergebnisse konnten nicht gespeichert werden.",
  // "The results were saved successfully!"
  savingDataSuccess: "Die Ergebnisse wurden gespeichert!",
  // "Try again"
  saveAgainButton: "Erneut absenden",
  // "min"
  timerMin: "Min.",
  // "sec"
  timerSec: "Sek.",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Sie waren {0} auf dieser Seite und brauchten insgesamt {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Sie waren {0} auf dieser Seite.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Sie haben insgesamt {0} gebraucht.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Sie waren {0} von {1} auf dieser Seite und brauchten insgesamt {2} von {3}.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Sie waren {0} von {1} auf dieser Seite.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Sie haben insgesamt {0} von {1} gebraucht.",
  // "Clear"
  clearCaption: "Auswahl entfernen",
  // "Select"
  selectCaption: "Auswählen",
  // "Sign here"
  signaturePlaceHolder: "Hier unterschreiben",
  // "No signature"
  signaturePlaceHolderReadOnly: "Keine Unterschrift",
  // "Select File"
  chooseFileCaption: "Datei auswählen",
  // "Take Photo"
  takePhotoCaption: "Foto machen",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "Klicken Sie auf die Schaltfläche unten, um ein Foto mit der Kamera aufzunehmen.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Ziehen Sie eine Datei per Drag & Drop oder wählen Sie sie aus, um sie hochzuladen oder machen Sie ein Foto mit der Kamera.",
  // "Replace file"
  replaceFileCaption: "Datei ersetzen",
  // "Remove this file"
  removeFileCaption: "Datei löschen",
  // "Yes"
  booleanCheckedLabel: "Ja",
  // "No"
  booleanUncheckedLabel: "Nein",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Sind Sie sicher, dass Sie diese Datei löschen möchten: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Sind Sie sicher, dass Sie alle Dateien löschen möchten?",
  // "Question Title"
  questionTitlePatternText: "Fragentitel",
  // "Cancel"
  modalCancelButtonText: "Abbrechen",
  // "Apply"
  modalApplyButtonText: "Anwenden",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Schließen",
  // "Type to search..."
  filterStringPlaceholder: "Tippen Sie, um zu suchen...",
  // "No data to display"
  emptyMessage: "Es gibt noch keine Daten.",
  // [Auto-translated] "Loading..."
  loadingPage: "Wird hochgeladen...",
  // [Auto-translated] "Loading..."
  loadingData: "Wird hochgeladen...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Es gibt noch keine Einträge.\nKlicken Sie auf die Schaltfläche unten, um einen neuen Eintrag hinzuzufügen.",
  // "No entries"
  noEntriesReadonlyText: "Es gibt keine Einträge.",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Neues Panel",
  // "More"
  more: "Mehr",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Alle Auswahlmöglichkeiten sind in einer Rangfolge angeordnet",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Ziehen Sie die Auswahl hierher, um sie zu ordnen",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang für {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // "Cancel"
  cancel: "Abbrechen",
  // "Create \"{0}\" item..."
  createCustomItem: "\"{0}\"-Element erstellen...",
  // [Auto-translated] "Table of contents"
  toc: "Inhaltsverzeichnis",
  // [Auto-translated] "Progress bar"
  progressbar: "Fortschrittsbalken",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Seite {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Leer",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Nicht leer",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Gleich",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Gleich nicht gleich",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Enthält",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Enthält nicht",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Irgendeines von",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Keine von",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Alles von",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Größer als",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Weniger als",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Größer als oder gleich",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Weniger als oder gleich",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Alle Filter",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Alle Filter: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filter",
  // [Auto-translated] "Search"
  filterSearchLabel: "Suchen",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Suche nach {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} oder {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} oder {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Mehr anzeigen",
  // [Auto-translated] "Show Less"
  filterShowLess: "Weniger anzeigen",
  // [Auto-translated] "Clear All"
  filterClearAll: "Alles löschen",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clear {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filtervoreinstellungen",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Speichern als...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Speichern",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Füge \"{0}\" hinzu...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filtervoreinstellungen",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0} Elemente anzeigen",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "1 Element anzeigen",
  // [Auto-translated] "Show results"
  filterShowResults: "Ergebnisse zeigen",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Neue Filtervoreinstellung",
  // [Auto-translated] "Preset name"
  filterPresetName: "Voreinstellungsname",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Felder, nach denen gefiltert werden soll",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filterausdruck",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Geben Sie einen voreingestellten Namen ein.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Ein Preset mit diesem Namen existiert bereits.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Wählen Sie mindestens ein Feld zum Filtern aus.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Wählen Sie mindestens einen Wert für jedes ausgewählte Feld aus.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Geben Sie einen Ausdruck ein.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Der Ausdruck ist nicht gültig.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Einen Ausdruck verwenden",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Felder auswählen",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Geben Sie hier einen Ausdruck ein...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Filtervoreinstellung bearbeiten",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Löschen",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Neue hinzufügen...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Ausgewählte Bearbeitung bearbeiten...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Ausdruck",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Suche in Filtern und Voreinstellungen",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nichts gefunden, probier verschiedene Schlüsselwörter aus",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Einen Filter mit KI generieren",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Preset mit KI bearbeiten",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Beschreiben Sie den Filter, den Sie möchten...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Filter erzeugen",
  // [Auto-translated] "Edit"
  filterAiEdit: "Bearbeiten",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generieren...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Bearbeitung...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Die KI konnte keinen Filter herstellen. Versuch es erneut.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "KI konnte keinen Filter dieser Beschreibung herstellen.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "T",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "M",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "J",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "h",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "H",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "m",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "v",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "V",
  // "to select"
  keyboardHintSelectText: "zum Auswählen",
  // "to toggle"
  keyboardHintToggleText: "zum Umschalten",
  // "to navigate"
  keyboardHintNavigateText: "zum Navigieren",
  // "to continue"
  keyboardHintContinueText: "zum Fortfahren",
  // "to submit"
  keyboardHintSubmitText: "zum Absenden",
  // "or"
  keyboardHintOrText: "oder",
  // "for a new line"
  keyboardHintNewLineText: "für eine neue Zeile",
  // "to next option"
  keyboardHintNextItemText: "zur nächsten Option",
  // "to move"
  keyboardHintMoveText: "zum Verschieben",
  // "to open"
  keyboardHintOpenText: "zum Öffnen",
  // "to close"
  keyboardHintCloseText: "zum Schließen",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "für fett",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "für kursiv",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "zum Unterstreichen",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatierung",
  // [Auto-translated] "Bold"
  richTextBold: "Kühn",
  // [Auto-translated] "Italic"
  richTextItalic: "Kursiv",
  // [Auto-translated] "Underline"
  richTextUnderline: "Unterstreichen",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Durchstreich",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Aufzählungsliste",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Nummerierte Liste",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Klare Formatierung",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Linktitel",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Link entfernen",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Link kopieren",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Link bearbeiten",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// oder Mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Geben Sie einen Link ein, der mit http://, https:// oder mailto beginnt:"
};

setupLocale({ localeCode: "de", strings: germanSurveyStrings, nativeName: "deutsch", englishName: "German" });