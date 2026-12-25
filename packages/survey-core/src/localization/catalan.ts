import { setupLocale } from "survey-core";

export var catalanSurveyStrings = {
  // "Previous"
  pagePrevText: "Anterior",
  // "Next"
  pageNextText: "Següent",
  // [Auto-translated] "First"
  pageFirstText: "Primer",
  // [Auto-translated] "Last"
  pageLastText: "Últim",
  // [Auto-translated] "of {0}"
  pagerTotalText: "de {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Selecciona pàgina",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ordena per {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Alt - Baix",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Baix - Alt",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabet, de la A a la Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Les novetats primeres",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "El més antic primer",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Ordenat per {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, després per {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ordenar per",
  // [Auto-translated] "Default"
  sortDefaultText: "Valor per defecte",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Camp d'ordenació",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ordre d'ordenació",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Afegeix nivell d'ordenació",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Elimina el nivell d'ordenació {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Camp d'ordenació {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ordre d'ordenació {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Mostra tots els nivells de tipus",
  // [Auto-translated] "Add New"
  sortAddNewText: "Afegeix nou",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Nivell d'ordenació de moviment {0}",
  // "Complete"
  completeText: "Complet",
  // [Auto-translated] "Preview"
  previewText: "Preestrena",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Vista prèvia",
  // [Auto-translated] "Edit"
  editText: "Editar",
  // [Auto-translated] "Start"
  startSurveyText: "Començar",
  // [Auto-translated] "Please leave a comment"
  commentText: "Si us plau, deixa un comentari",
  // "Other (describe)"
  otherItemText: "Un altre (descrigui)",
  // [Auto-translated] "None"
  noneItemText: "Cap",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Negar-se a respondre",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "No sé",
  // [Auto-translated] "Select All"
  selectAllItemText: "Selecciona-ho tot",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Desselecciona-ho tot",
  // "Page {0} of {1}"
  progressText: "Pàgina {0} de {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} de {1}",
  // [Auto-translated] "{0} of {1}"
  panelDynamicProgressText: "{0} de {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panell {panelIndex}",
  // [Auto-translated] "Answered {0}/{1} questions"
  questionsProgressText: "Respostes {0}/{1} preguntes",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Pregunta {0} de {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "No hi ha cap pàgina visible o pregunta a l'enquesta.",
  // "Thank you for completing the survey"
  completingSurvey: "Gràcies per completar l'enquesta!",
  // [Auto-translated] "You have already completed this survey."
  completingSurveyBefore: "Ja heu completat aquesta enquesta.",
  // "Loading Survey..."
  loadingSurvey: "L'enquesta s'està carregant ...",
  // "Select..."
  placeholder: "Selecciona ...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Seleccionar...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Seleccionar...",
  // [Auto-translated] "value"
  value: "valor",
  // "Response required."
  requiredError: "Si us plau contesti la pregunta.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Has de seleccionar Sí per continuar.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "El valor és incorrecte.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "El valor conté claus desconegudes: {0}.",
  // [Auto-translated] "Response required: answer at least one question."
  requiredErrorInPanel: "Resposta necessària: respondre almenys una pregunta.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Si us plau contesti les preguntes de cada filera.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Cada fila ha de tenir un valor únic.",
  // "The value should be numeric."
  numericError: "L'estimació ha de ser numèrica.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "El valor no ha de ser inferior a {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Introduïu un valor que coincideixi amb la mida del pas de {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "El valor no ha de ser superior a {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Entrada invàlida",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "No es permeten números.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Si us plau, completeu el valor per ajustar-lo al format requerit.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Si us plau entre almenys {0} símbols.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Si us plau entre menys de {0} símbols.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Si us plau entre més de {0} i menys de {1} símbols.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Si us plau ompli almenys {0} fileres.",
  // "Please select at least {0} option(s)."
  minSelectError: "Si us plau seleccioni almenys {0} variants.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Si us plau seleccioni no més de {0} variants.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "El '{0}' deu ser igual o més de {1} i igual o menys de {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "El '{0}' ha de ser igual o més de {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "El '{0}' ha de ser igual o menys de {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Si us plau afegiu un correu electrònic vàlid.",
  // [Auto-translated] "The expression: {0} should return 'true'."
  invalidExpression: "L'expressió: {0} ha de tornar 'veritable'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "La sol·licitud va tornar error '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "La sol·licitud va tornar buida de dates o la propietat 'trajectòria' no és correcta",
  // "The file size should not exceed {0}."
  exceedMaxSize: "La mida de l'arxiu no pot excedir {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "El nombre màxim d'arxius que pots pujar és {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "No es poden carregar fitxers. Afegiu un controlador per a l'esdeveniment 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Si us plau afegiu l'altra estimació.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "El valor '{0}' no és una de les opcions disponibles.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "El seu arxiu s'està pujant. Si us plau esperi uns segons i intenteu-ho de nou.",
  // [Auto-translated] "Loading..."
  loadingFile: "Càrrega...",
  // [Auto-translated] "Choose file(s)..."
  chooseFile: "Trieu fitxer(s)...",
  // [Auto-translated] "No file selected"
  noFileChosen: "Cap fitxer seleccionat",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Arrossegueu i deixeu anar un fitxer aquí o feu clic al botó següent per seleccionar un fitxer per penjar.",
  // [Auto-translated] "Are you sure you want to delete this record?"
  confirmDelete: "Esteu segur que voleu suprimir aquest registre?",
  // [Auto-translated] "This value should be unique."
  keyDuplicationError: "Aquest valor ha de ser únic.",
  // [Auto-translated] "Add Column"
  addColumn: "Afegeix una columna",
  // "Add Row"
  addRow: "Afegiu una filera",
  // "Remove"
  removeRow: "Eliminar una filera",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mou la fila {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "No hi ha files.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Fila {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // [Auto-translated] "Add new"
  addPanel: "Afegeix un nou",
  // [Auto-translated] "Remove"
  removePanel: "Treure",
  // [Auto-translated] "Show Details"
  showDetails: "Mostra els detalls",
  // [Auto-translated] "Hide Details"
  hideDetails: "Amaga els detalls",
  // [Auto-translated] "item"
  choices_Item: "ítem",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opció d'elecció",
  // "Column"
  matrix_column: "Columna",
  // "Row"
  matrix_row: "Filera",
  // [Auto-translated] "text"
  multipletext_itemname: "SMS",
  // [Auto-translated] "The results are being saved on the server..."
  savingData: "Els resultats s'estan guardant al servidor...",
  // [Auto-translated] "An error occurred and we could not save the results."
  savingDataError: "S'ha produït un error i no hem pogut guardar els resultats.",
  // [Auto-translated] "The results were saved successfully!"
  savingDataSuccess: "Els resultats es van salvar amb èxit!",
  // [Auto-translated] "Try again"
  saveAgainButton: "Prova una altra vegada",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "Seg",
  // [Auto-translated] "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Heu passat {0} en aquesta pàgina i {1} en total.",
  // [Auto-translated] "You have spent {0} on this page."
  timerSpentPage: "Has passat {0} en aquesta pàgina.",
  // [Auto-translated] "You have spent {0} in total."
  timerSpentSurvey: "Has gastat {0} en total.",
  // [Auto-translated] "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Heu passat {0} de {1} en aquesta pàgina i {2} de {3} en total.",
  // [Auto-translated] "You have spent {0} of {1} on this page."
  timerLimitPage: "Has passat {0} de {1} en aquesta pàgina.",
  // [Auto-translated] "You have spent {0} of {1} in total."
  timerLimitSurvey: "Has gastat {0} d'{1} en total.",
  // [Auto-translated] "Clear"
  clearCaption: "Clar",
  // [Auto-translated] "Select"
  selectCaption: "Seleccionar",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Inscriu-te aquí",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Sense signatura",
  // [Auto-translated] "Select File"
  chooseFileCaption: "Seleccioneu Fitxer",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Fer foto",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Feu clic al botó següent per fer una foto amb la càmera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arrossegueu i deixeu anar o seleccioneu un fitxer per penjar-lo o fer-ne una foto amb la càmera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Substitueix el fitxer",
  // [Auto-translated] "Remove this file"
  removeFileCaption: "Suprimeix aquest fitxer",
  // [Auto-translated] "Yes"
  booleanCheckedLabel: "Sí",
  // [Auto-translated] "No"
  booleanUncheckedLabel: "No",
  // [Auto-translated] "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Esteu segur que voleu eliminar aquest fitxer: {0}?",
  // [Auto-translated] "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Esteu segur que voleu eliminar tots els fitxers?",
  // [Auto-translated] "Question Title"
  questionTitlePatternText: "Títol de la pregunta",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Cancel·lar",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Aplicar",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Tancar",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Escriviu per cercar...",
  // [Auto-translated] "No data to display"
  emptyMessage: "No hi ha dades per mostrar",
  // [Auto-translated] "Loading..."
  loadingPage: "Càrrega...",
  // [Auto-translated] "Loading..."
  loadingData: "Càrrega...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Encara no hi ha entrades.\nFeu clic al botó següent per afegir una nova entrada.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "No hi ha entrades",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nou Panell",
  // [Auto-translated] "More"
  more: "Més",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "D'ACORD",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Totes les opcions estan seleccionades per a la classificació",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Arrossega les opcions aquí per classificar-les",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rang per {0}",
  // [Auto-translated] "OK"
  ok: "D'ACORD",
  // [Auto-translated] "Cancel"
  cancel: "Cancel·lar",
  // "Create \"{0}\" item..."
  createCustomItem: "Crea un element \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Taula de continguts",
  // [Auto-translated] "Progress bar"
  progressbar: "Barra de progrés",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Pàgina {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Buit",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "No està buit",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Iguals",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "No és igual",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Conté",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "No conté",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Qualsevol de",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Cap d'aquests",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Tot el",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Més que",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Menys que",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Superior o igual a",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Inferior o igual a",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Tots els filtres",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Tots els filtres: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtres",
  // [Auto-translated] "Search"
  filterSearchLabel: "Cerca",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Cerca per {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} o {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, o {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Mostra més",
  // [Auto-translated] "Show Less"
  filterShowLess: "Mostra menys",
  // [Auto-translated] "Clear All"
  filterClearAll: "Esborrar-ho tot",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clar {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Presets de filtre",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Guarda com...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Guarda",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Afegeix \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Presets de filtre",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Mostra {0} elements",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Mostra 1 article",
  // [Auto-translated] "Show results"
  filterShowResults: "Mostra els resultats",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nou predefinit de filtre",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nom predefinit",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Camps per filtrar",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Expressió del filtre",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Introduïu un nom predefinit.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Ja existeix un predefinit amb aquest nom.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Seleccioneu almenys un camp per filtrar.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Selecciona almenys un valor per a cada camp seleccionat.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Introdueix una expressió.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "L'expressió no és vàlida.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Utilitza una expressió",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Selecciona camps",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Escriu una expressió aquí...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Edita el predefinit del filtre",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Suprimir",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Afegeix nou...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Edita seleccionat...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Expressió",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edito...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Cerca en filtres i presets",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "No s'ha trobat res, prova amb diferents paraules clau",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Genera un filtre amb IA",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Edita el preset amb IA",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Descriu el filtre que vols...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generar filtre",
  // [Auto-translated] "Edit"
  filterAiEdit: "Edita",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generant...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Editant...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "La IA no ha pogut crear cap filtre. Torna-ho a intentar.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "La IA no podia fer un filtre d'aquesta descripció.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "per seleccionar",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "per canviar",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "per navegar",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Continuar",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "per presentar",
  // [Auto-translated] "or"
  keyboardHintOrText: "o",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "per una nova línia",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "a l'opció següent",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "Moure's",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "per obrir",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "per tancar",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "per a la negrita",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "per a cursiva",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "per subratllar",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Format",
  // [Auto-translated] "Bold"
  richTextBold: "Valent",
  // [Auto-translated] "Italic"
  richTextItalic: "Cursiva",
  // [Auto-translated] "Underline"
  richTextUnderline: "Subratllar",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Enllaç",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Llista amb viñetes",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Llista numerada",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Format clar",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Títol de l'enllaç",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Elimina l'enllaç",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copiar enllaç",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Edita l'enllaç",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// o mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Introduïu un enllaç que comenci per http://, https:// o mailto:"
};

setupLocale({ localeCode: "ca", strings: catalanSurveyStrings, nativeName: "català", englishName: "Catalan" });