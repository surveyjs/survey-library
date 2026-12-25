import { setupLocale } from "survey-core";

export var italianSurveyStrings = {
  // "Previous"
  pagePrevText: "Precedente",
  // "Next"
  pageNextText: "Successivo",
  // [Auto-translated] "First"
  pageFirstText: "Primo",
  // [Auto-translated] "Last"
  pageLastText: "Ultimo",
  // [Auto-translated] "of {0}"
  pagerTotalText: "di {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Seleziona pagina",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ordina per {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Alto - Basso",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Basso - Alto",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabeto, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabeto, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Le novità prime",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Il più vecchio prima",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Ordinato per {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, poi per {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ordina per",
  // [Auto-translated] "Default"
  sortDefaultText: "Predefinito",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Campo di ordinamento",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ordine di ordinamento",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Aggiungi livello di ordinamento",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Rimuovi il livello di ordinamento {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Campo di ordinamento {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ordine {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Mostra tutti i livelli di sortaggio",
  // [Auto-translated] "Add New"
  sortAddNewText: "Aggiungi nuovi",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Livello di ordinamento {0}",
  // "Complete"
  completeText: "Salva",
  // "Preview"
  previewText: "Anteprima",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Anteprima",
  // "Edit"
  editText: "Modifica",
  // "Start"
  startSurveyText: "Inizio",
  // [Auto-translated] "Please leave a comment"
  commentText: "Si prega di lasciare un commento",
  // "Other (describe)"
  otherItemText: "Altro (descrivi)",
  // "None"
  noneItemText: "Nessuno",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Rifiuta di rispondere",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Non lo so",
  // "Select All"
  selectAllItemText: "Seleziona tutti",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Deseleziona tutto",
  // "Page {0} of {1}"
  progressText: "Pagina {0} di {1}",
  // "{0} of {1}"
  indexText: "{0} da {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Record di {0} di {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Pannello {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Risposte a {0}/{1} domande",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Domanda {0} di {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Non ci sono pagine o domande visibili nel questionario.",
  // "Thank you for completing the survey"
  completingSurvey: "Grazie per aver completato il questionario!",
  // "You have already completed this survey."
  completingSurveyBefore: "I nostri records mostrano che hai già completato questo questionario.",
  // "Loading Survey..."
  loadingSurvey: "Caricamento del questionario in corso...",
  // "Select..."
  placeholder: "Scegli...",
  // "Select..."
  ratingOptionsCaption: "Tocca qui per valutare...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Selezionare...",
  // "value"
  value: "valore",
  // "Response required."
  requiredError: "Campo obbligatorio",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Devi selezionare Sì per continuare.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Il valore è errato.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Il valore contiene chiavi sconosciute: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Per Favore, rispondi ad almeno una domanda.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Completare tutte le righe",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Ogni riga deve avere un valore univoco.",
  // "The value should be numeric."
  numericError: "Il valore deve essere numerico",
  // "The value should not be less than {0}"
  minError: "Il valore non deve essere inferiore a {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Inserisci un valore che corrisponda alla dimensione del passo di {0}.",
  // "The value should not be greater than {0}"
  maxError: "Il valore non deve essere maggiore di {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Input invalido",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "I numeri non sono ammessi.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Si prega di completare il valore per adattarlo al formato richiesto.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Inserire almeno {0} caratteri",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Lunghezza massima consentita {0} caratteri",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Inserire una stringa con minimo {0} e massimo {1} caratteri",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Completare almeno {0} righe.",
  // "Please select at least {0} option(s)."
  minSelectError: "Selezionare almeno {0} varianti.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Selezionare massimo {0} varianti.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' deve essere uguale o superiore a {1} e uguale o inferiore a {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' deve essere uguale o superiore a {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' deve essere uguale o inferiore a {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Inserire indirizzo mail valido",
  // "The expression: {0} should return 'true'."
  invalidExpression: "L'espressione: {0} dovrebbe tornare 'vero'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "La richiesta ha risposto con un errore '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "La richiesta ha risposto null oppure il percorso non è corretto",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Il file non può eccedere {0}",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Il numero massimo di file che puoi caricare è {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "I file non possono essere caricati. Aggiungere un gestore per l'evento 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Inserire il valore 'altro'",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "Il valore '{0}' non è una delle opzioni disponibili.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "File in caricamento. Attendi alcuni secondi e riprova",
  // "Loading..."
  loadingFile: "Caricamento...",
  // "Choose file(s)..."
  chooseFile: "Selezionare file(s)...",
  // "No file selected"
  noFileChosen: "Nessun file selezionato",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Trascina un file qui o fai clic sul pulsante in basso per caricare il file.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Sei sicuro di voler elminare il record?",
  // "This value should be unique."
  keyDuplicationError: "Questo valore deve essere univoco.",
  // "Add Column"
  addColumn: "Aggiungi colonna",
  // "Add Row"
  addRow: "Aggiungi riga",
  // "Remove"
  removeRow: "Rimuovi riga",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Sposta la fila {0}",
  // "There are no rows."
  noRowsText: "Non ci sono righe.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Riga {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Aggiungi riga",
  // "Remove"
  removePanel: "Elimina",
  // [Auto-translated] "Show Details"
  showDetails: "Mostra dettagli",
  // [Auto-translated] "Hide Details"
  hideDetails: "Nascondi dettagli",
  // "item"
  choices_Item: "Elemento",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opzione di scelta",
  // "Column"
  matrix_column: "Colonna",
  // "Row"
  matrix_row: "Riga",
  // "text"
  multipletext_itemname: "testo",
  // "The results are being saved on the server..."
  savingData: "Salvataggio dati sul server...",
  // "An error occurred and we could not save the results."
  savingDataError: "Si è verificato un errore e non è stato possibile salvare i risultati.",
  // "The results were saved successfully!"
  savingDataSuccess: "I risultati sono stati salvati con successo!",
  // "Try again"
  saveAgainButton: "Riprova",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "SEC",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Hai impiegato {0} su questa pagina e {1} in totale.",
  // "You have spent {0} on this page."
  timerSpentPage: "Hai impiegato {0} su questa pagina.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Hai impiegato {0} in totale.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Hai impiegato {0} di {1} su questa pagina e {2} di {3} in totale.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Hai impiegato {0} di {1} su questa pagina.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Hai impiegato {0} di {1} in totale.",
  // "Clear"
  clearCaption: "Cancella",
  // [Auto-translated] "Select"
  selectCaption: "Selezionare",
  // "Sign here"
  signaturePlaceHolder: "Firmare qui",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Nessuna firma",
  // "Select File"
  chooseFileCaption: "Scegliere il file",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Scatta foto",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Fai clic sul pulsante qui sotto per scattare una foto utilizzando la fotocamera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Trascina e rilascia o seleziona un file da caricare o scattare una foto utilizzando la fotocamera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Sostituisci file",
  // "Remove this file"
  removeFileCaption: "Rimuovere questo file",
  // "Yes"
  booleanCheckedLabel: "Sì",
  // [Auto-translated] "No"
  booleanUncheckedLabel: "No",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Sei sicuro di voler elminare questo file: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Sei sicuro di voler elminare tutti i files?",
  // "Question Title"
  questionTitlePatternText: "Titolo della domanda",
  // "Cancel"
  modalCancelButtonText: "Annulla",
  // "Apply"
  modalApplyButtonText: "Applicare",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Chiudi",
  // "Type to search..."
  filterStringPlaceholder: "Digita per cercare...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nessun dato da visualizzare",
  // [Auto-translated] "Loading..."
  loadingPage: "Caricamento...",
  // [Auto-translated] "Loading..."
  loadingData: "Caricamento...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Non ci sono ancora voci.\nFai clic sul pulsante qui sotto per aggiungere una nuova voce.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Nessuna voce",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nuovo pannello",
  // [Auto-translated] "More"
  more: "Più",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Tutte le scelte sono selezionate per la classificazione",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Trascina qui le scelte per classificarle",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rango per {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // [Auto-translated] "Cancel"
  cancel: "Annulla",
  // "Create \"{0}\" item..."
  createCustomItem: "Crea un articolo \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Sommario",
  // [Auto-translated] "Progress bar"
  progressbar: "Indicatore",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Pagina {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Vuoto",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Non vuoto",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Uguali",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Non è uguale",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Contiene",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Non contiene",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Qualsiasi di",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Nessuna di queste",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Tutto",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Maggiore di",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Meno di",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Maggiore o uguale a",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Inferiore o uguale a",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Tutti i filtri",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Tutti i filtri: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtri",
  // [Auto-translated] "Search"
  filterSearchLabel: "Cerca",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Cerca per {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} o {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, o {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Mostra altro",
  // [Auto-translated] "Show Less"
  filterShowLess: "Mostra meno",
  // [Auto-translated] "Clear All"
  filterClearAll: "Cancella tutto",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Chiara {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Preimpostazioni del filtro",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Salva come...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Salva",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Aggiungi \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Preimpostazioni del filtro",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Mostra {0} elementi",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Mostra 1 articolo",
  // [Auto-translated] "Show results"
  filterShowResults: "Mostra i risultati",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nuovo preset del filtro",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nome preset",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Campi da filtrare",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Espressione del filtro",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Inserisci un nome predefinito.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Un preset con questo nome esiste già.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Seleziona almeno un campo per cui filtrare.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Seleziona almeno un valore per ciascun campo selezionato.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Inserisci un'espressione.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "L'espressione non è valida.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Usa un'espressione",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Seleziona Campi",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Digita un'espressione qui...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Modifica preset filtro",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Elimina",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Aggiungi nuovo...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Modifica selezionato...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Espressione",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Modifica...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Cerca nei filtri e nei preset",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Niente trovato, prova diverse parole chiave",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Genera un filtro con l'IA",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Modifica preset con AI",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Descrivi il filtro che vuoi...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Genera filtro",
  // [Auto-translated] "Edit"
  filterAiEdit: "Modifica",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generando...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Montaggio...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "L'IA non è riuscita a creare un filtro. Riprova.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "L'IA non poteva creare un filtro di questa descrizione.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "g",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "m",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "a",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "h",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "H",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "M",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "t",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "T",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "per selezionare",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "per commutare",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "per navigare",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Continuare",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "per inviare",
  // [Auto-translated] "or"
  keyboardHintOrText: "oppure",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "per una nuova linea",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "all'opzione successiva",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "per muoversi",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "per aprire",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "A chiudere",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "per il grassetto",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "per corsivo",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "per sottolineare",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formattazione",
  // [Auto-translated] "Bold"
  richTextBold: "Audace",
  // [Auto-translated] "Italic"
  richTextItalic: "Corsivo",
  // [Auto-translated] "Underline"
  richTextUnderline: "Sottolinea",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Elenco puntato",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Elenco numerato",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Formattazione chiara",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Titolo del link",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Rimuovi link",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copia il link",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Modifica link",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// o mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Inserisci un link che inizia con http://, https:// o mailto:"
};

setupLocale({ localeCode: "it", strings: italianSurveyStrings, nativeName: "italiano", englishName: "Italian" });