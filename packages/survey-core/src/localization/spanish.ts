import { setupLocale } from "survey-core";

export var spanishSurveyStrings = {
  // "Previous"
  pagePrevText: "Anterior",
  // "Next"
  pageNextText: "Siguiente",
  // "First"
  pageFirstText: "Primera",
  // "Last"
  pageLastText: "Última",
  // "of {0}"
  pagerTotalText: "de {0}",
  // "Select Page"
  pagerSelectPageTitle: "Seleccionar página",
  // "Sort by {0}"
  sortByColumnText: "Ordenar por {0}",
  // "High - Low"
  sortHighLowText: "De mayor a menor",
  // "Low - High"
  sortLowHighText: "De menor a mayor",
  // "Alphabet, A - Z"
  sortAZText: "Alfabético, A - Z",
  // "Alphabet, Z - A"
  sortZAText: "Alfabético, Z - A",
  // "Newest first"
  sortNewestFirstText: "Más recientes primero",
  // "Oldest first"
  sortOldestFirstText: "Más antiguos primero",
  // "Sorted by {0}"
  sortOrderText: "Ordenado por {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // "{0}, then by {1}"
  sortOrderNextText: "{0}, luego por {1}",
  // "Sort by"
  sortByText: "Ordenar por",
  // "Default"
  sortDefaultText: "Predeterminado",
  // "Sort field"
  sortFieldAriaLabel: "Campo de ordenación",
  // "Sort order"
  sortDirectionAriaLabel: "Sentido de la ordenación",
  // "Add sort level"
  sortAddLevelText: "Añadir nivel de ordenación",
  // "Remove sort level {0}"
  sortRemoveLevelText: "Eliminar el nivel de ordenación {0}",
  // "Sort field {0}"
  sortLevelFieldAriaLabel: "Campo de ordenación {0}",
  // "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sentido de la ordenación {0}",
  // "Show all sort levels"
  sortMoreAriaLabel: "Mostrar todos los niveles de ordenación",
  // "Add New"
  sortAddNewText: "Añadir nuevo",
  // "Move sort level {0}"
  sortMoveLevelAriaLabel: "Mover el nivel de ordenación {0}",
  // "Complete"
  completeText: "Completar",
  // "Preview"
  previewText: "Vista previa",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Vista previa",
  // "Edit"
  editText: "Edita",
  // "Start"
  startSurveyText: "Comienza",
  // "Please leave a comment"
  commentText: "Por favor, deje un comentario",
  // "Other (describe)"
  otherItemText: "Otro (describa)",
  // "None"
  noneItemText: "Ninguno",
  // "Refuse to answer"
  refuseItemText: "Prefiero no responder",
  // "Don't know"
  dontKnowItemText: "No sé",
  // "Select All"
  selectAllItemText: "Seleccionar todo",
  // "Deselect all"
  deselectAllItemText: "Deseleccionar todo",
  // "Page {0} of {1}"
  progressText: "Página {0} de {1}",
  // "{0} of {1}"
  indexText: "{0} de {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Registro {0} de {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Respondió a {0}/{1} preguntas",
  // "Question {0} of {1}"
  questionPositionProgressText: "Pregunta {0} de {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "No hay página visible o pregunta en la encuesta.",
  // "Thank you for completing the survey"
  completingSurvey: "¡Gracias por completar la encuesta!",
  // "You have already completed this survey."
  completingSurveyBefore: "Nuestros registros muestran que ya ha completado esta encuesta.",
  // "Loading Survey..."
  loadingSurvey: "La encuesta está cargando...",
  // "Select..."
  placeholder: "Seleccione...",
  // "Select..."
  ratingOptionsCaption: "Toca aquí para calificar...",
  // "Select..."
  buttongroupOptionsCaption: "Seleccione...",
  // "value"
  value: "valor",
  // "Response required."
  requiredError: "Por favor conteste la pregunta.",
  // "You must select Yes to continue."
  requireTrueError: "Debe seleccionar Sí para continuar.",
  // "The value is incorrect."
  incorrectValueError: "El valor es incorrecto.",
  // "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "El valor contiene claves desconocidas: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Por favor, responda al menos una pregunta.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Por favor conteste las preguntas en cada hilera.",
  // "Each row must have a unique value."
  eachRowUniqueError: "Cada fila debe tener un valor único.",
  // "The value should be numeric."
  numericError: "La estimación debe ser numérica.",
  // "The value should not be less than {0}"
  minError: "La estimación no debe ser menor que {0}",
  // "Please enter a value that matches the step size of {0}."
  stepError: "Introduzca un valor que coincida con el incremento de {0}.",
  // "The value should not be greater than {0}"
  maxError: "La estimación no debe ser mayor que {0}",
  // "Invalid input"
  invalidInputError: "Entrada no válida",
  // "Numbers are not allowed."
  textNoDigitsAllow: "No se permiten números.",
  // "Please complete the value to match the required format."
  incompletePatternError: "Complete el valor para que coincida con el formato requerido.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Por favor entre por lo menos {0} símbolos.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Por favor entre menos de {0} símbolos.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Por favor entre más de {0} y menos de {1} símbolos.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Por favor llene por lo menos {0} hileras.",
  // "Please select at least {0} option(s)."
  minSelectError: "Por favor seleccione por lo menos {0} variantes.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Por favor seleccione no más de {0} variantes.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "El '{0}' debe de ser igual o más de {1} y igual o menos de {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "El '{0}' debe ser igual o más de {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "El '{0}' debe ser igual o menos de {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Por favor agregue un correo electrónico válido.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "La expresión: {0} debería devolver 'verdadero'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "La solicitud regresó error '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "La solicitud regresó vacío de data o la propiedad 'trayectoria' no es correcta",
  // "The file size should not exceed {0}."
  exceedMaxSize: "El tamaño del archivo no debe de exceder {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "El número máximo de archivos que puede subir es {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Los archivos no se pueden subir. Agregue un controlador para el evento 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Por favor agregue la otra estimación.",
  // "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "El valor '{0}' no es una de las opciones disponibles.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Su archivo se está subiendo. Por favor espere unos segundos e intente de nuevo.",
  // "Loading..."
  loadingFile: "Cargando...",
  // "Choose file(s)..."
  chooseFile: "Elija archivo(s)...",
  // "No file selected"
  noFileChosen: "No se ha elegido ningún archivo",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Suelte un archivo aquí o haga clic en el botón de abajo para cargar el archivo",
  // "Are you sure you want to delete this record?"
  confirmDelete: "¿Quieres borrar el registro?",
  // "This value should be unique."
  keyDuplicationError: "Este valor debe ser único.",
  // "Add Column"
  addColumn: "Añadir columna",
  // "Add Row"
  addRow: "Agregue una hilera",
  // "Remove"
  removeRow: "Eliminar una hilera",
  // "Move row {0}"
  moveRowAriaLabel: "Mover la fila {0}",
  // "There are no rows."
  noRowsText: "No hay hileras.",
  // "Row {rowIndex}"
  rowIndexTemplateTitle: "Fila {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Añadir nuevo",
  // "Remove"
  removePanel: "Retire",
  // "Show Details"
  showDetails: "Mostrar detalles",
  // "Hide Details"
  hideDetails: "Ocultar detalles",
  // "item"
  choices_Item: "artículo",
  // "Choice option"
  choices_Choice: "Opción",
  // "Column"
  matrix_column: "Columna",
  // "Row"
  matrix_row: "Hilera",
  // "text"
  multipletext_itemname: "texto",
  // "The results are being saved on the server..."
  savingData: "Los resultados se están guardando en el servidor...",
  // "An error occurred and we could not save the results."
  savingDataError: "Los resultados se están guardando en el servidor...",
  // "The results were saved successfully!"
  savingDataSuccess: "¡Los resultados se guardaron con éxito!",
  // "Try again"
  saveAgainButton: "Inténtalo de nuevo.",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "s",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Has gastado {0} en esta página y {1} en total.",
  // "You have spent {0} on this page."
  timerSpentPage: "Usted ha pasado {0} en esta página.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Has gastado {0} en total.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Has gastado {0} de {1} en esta página y {2} de {3} en total.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Has gastado {0} de {1} en esta página.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Usted ha gastado {0} de {1} en total.",
  // "Clear"
  clearCaption: "Borrar",
  // "Select"
  selectCaption: "Seleccionar",
  // "Sign here"
  signaturePlaceHolder: "Firma aqui",
  // "No signature"
  signaturePlaceHolderReadOnly: "Sin firma",
  // "Select File"
  chooseFileCaption: "Elija el archivo",
  // "Take Photo"
  takePhotoCaption: "Tomar foto",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "Haga clic en el botón de abajo para tomar una foto con la cámara.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arrastre y suelte o seleccione un archivo para subir, o tome una foto con la cámara.",
  // "Replace file"
  replaceFileCaption: "Reemplazar archivo",
  // "Remove this file"
  removeFileCaption: "Elimina este archivo",
  // "Yes"
  booleanCheckedLabel: "Sí",
  // [Auto-translated] "No"
  booleanUncheckedLabel: "No",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "¿Estás seguro de que quieres eliminar este archivo: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "¿Estás seguro de que quieres eliminar todos los archivos?",
  // "Question Title"
  questionTitlePatternText: "Título de la pregunta",
  // "Cancel"
  modalCancelButtonText: "Anular",
  // "Apply"
  modalApplyButtonText: "Aplicar",
  // "Close"
  popupCloseButtonText: "Cerrar",
  // "Type to search..."
  filterStringPlaceholder: "Escribe para buscar...",
  // "No data to display"
  emptyMessage: "No hay datos para mostrar",
  // "Loading..."
  loadingPage: "Cargando...",
  // "Loading..."
  loadingData: "Cargando...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Aún no hay entradas.\nHaga clic en el botón de abajo para agregar una nueva entrada.",
  // "No entries"
  noEntriesReadonlyText: "No hay entradas",
  // "New Panel"
  tabTitlePlaceholder: "Nuevo panel",
  // "More"
  more: "Más",
  // "OK"
  tagboxDoneButtonCaption: "Aceptar",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Todas las opciones están seleccionadas para la clasificación",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Arrastre las opciones aquí para clasificarlas",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Rango para {0}",
  // "OK"
  ok: "Aceptar",
  // "Cancel"
  cancel: "Cancelar",
  // "Create \"{0}\" item..."
  createCustomItem: "Crear artículo \"{0}\"...",
  // "Table of contents"
  toc: "Tabla de contenido",
  // "Progress bar"
  progressbar: "Barra de progreso",
  // "Page {0}"
  progressbarPage: "Página {0}",
  // "Empty"
  conditionOperatorEmpty: "Vacío",
  // "Not empty"
  conditionOperatorNotempty: "No está vacío",
  // "Equals"
  conditionOperatorEqual: "Es igual a",
  // "Does not equal"
  conditionOperatorNotequal: "No es igual",
  // "Contains"
  conditionOperatorContains: "Contiene",
  // "Does not contain"
  conditionOperatorNotcontains: "No contiene",
  // "Any of"
  conditionOperatorAnyof: "Cualquiera de",
  // "None of"
  conditionOperatorNoneof: "Ninguno de",
  // "All of"
  conditionOperatorAllof: "Todos de",
  // "Greater than"
  conditionOperatorGreater: "Mayor que",
  // "Less than"
  conditionOperatorLess: "Menor que",
  // "Greater than or equal to"
  conditionOperatorGreaterorequal: "Mayor o igual a",
  // "Less than or equal to"
  conditionOperatorLessorequal: "Menor o igual a",
  // "All Filters"
  filterAllFilters: "Todos los filtros",
  // "All Filters: {0}"
  filterAllFiltersCount: "Todos los filtros: {0}",
  // "Filters"
  filterDialogTitle: "Filtros",
  // "Search"
  filterSearchLabel: "Buscar",
  // "Search by {0}"
  filterSearchPlaceholder: "Buscar por {0}",
  // "{0} or {1}"
  filterSearchFieldsOr: "{0} o {1}",
  // "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, o {1}",
  // "Show More"
  filterShowMore: "Mostrar más",
  // "Show Less"
  filterShowLess: "Mostrar menos",
  // "Clear All"
  filterClearAll: "Borrar todo",
  // "Clear {0}"
  filterClearChip: "Borrar {0}",
  // "Filter Presets"
  filterPreset: "Preajustes de filtro",
  // "Save as..."
  filterSaveAs: "Guardar como...",
  // "Save"
  filterSaveAsSave: "Guardar",
  // "Add \"{0}\"..."
  filterAddCustomValue: "Añadir \"{0}\"...",
  // "Filter Presets"
  filterPresetsTitle: "Preajustes de filtro",
  // "Show {0} items"
  filterShowResultsCount: "Mostrar {0} elementos",
  // "Show 1 item"
  filterShowOneResult: "Mostrar 1 elemento",
  // "Show results"
  filterShowResults: "Mostrar resultados",
  // "New Filter Preset"
  filterAddPresetTitle: "Nuevo preajuste de filtro",
  // "Preset name"
  filterPresetName: "Nombre del preajuste",
  // "Fields to filter by"
  filterPresetFieldsLabel: "Campos por los que filtrar",
  // "Filter expression"
  filterPresetExpressionLabel: "Expresión del filtro",
  // "Enter a preset name."
  filterPresetNameRequired: "Introduzca un nombre para el preajuste.",
  // "A preset with this name already exists."
  filterPresetTitleExists: "Ya existe un preajuste con este nombre.",
  // "Select at least one field to filter by."
  filterPresetNoConditions: "Seleccione al menos un campo por el que filtrar.",
  // "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Seleccione al menos un valor para cada campo seleccionado.",
  // "Enter an expression."
  filterPresetNoExpression: "Introduzca una expresión.",
  // "The expression is not valid."
  filterPresetInvalidExpression: "La expresión no es válida.",
  // "Use an Expression"
  filterEditAsText: "Usar una expresión",
  // "Select Fields"
  filterEditAsFields: "Seleccionar campos",
  // "Type an expression here..."
  filterExpressionPlaceholder: "Escriba una expresión aquí...",
  // "Edit Filter Preset"
  filterEditPreset: "Editar preajuste de filtro",
  // "Delete"
  filterDeletePreset: "Eliminar",
  // "Add New..."
  filterAddPreset: "Añadir nuevo...",
  // "Edit Selected..."
  filterEditSelected: "Editar seleccionado...",
  // "{0} Expression"
  filterPresetExpression: "Expresión de {0}",
  // "Edit..."
  filterEditExpression: "Editar...",
  // "Search in filters and presets"
  filterSearchInFilters: "Buscar en filtros y preajustes",
  // "Nothing found, try different keywords"
  filterNothingFound: "No se encontró nada; pruebe con otras palabras clave",
  // "Generate a filter with AI"
  filterAiPromptNew: "Generar un filtro con IA",
  // "Edit preset with AI"
  filterAiPromptEdit: "Editar preajuste con IA",
  // "Describe the filter you want..."
  filterAiPromptPlaceholder: "Describa el filtro que quiere...",
  // "Generate Filter"
  filterAiCreate: "Generar filtro",
  // "Edit"
  filterAiEdit: "Editar",
  // "Generating..."
  filterAiCreating: "Generando...",
  // "Editing..."
  filterAiEditing: "Editando...",
  // "AI could not make a filter. Try again."
  filterAiError: "La IA no pudo crear un filtro. Inténtelo de nuevo.",
  // "AI could not make a filter of this description."
  filterAiEmpty: "La IA no pudo crear un filtro con esta descripción.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "d",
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
  // "to select"
  keyboardHintSelectText: "para seleccionar",
  // "to toggle"
  keyboardHintToggleText: "para alternar",
  // "to navigate"
  keyboardHintNavigateText: "para navegar",
  // "to continue"
  keyboardHintContinueText: "para continuar",
  // "to submit"
  keyboardHintSubmitText: "para enviar",
  // "or"
  keyboardHintOrText: "o",
  // "for a new line"
  keyboardHintNewLineText: "para una nueva línea",
  // "to next option"
  keyboardHintNextItemText: "para ir a la siguiente opción",
  // "to move"
  keyboardHintMoveText: "para mover",
  // "to open"
  keyboardHintOpenText: "para abrir",
  // "to close"
  keyboardHintCloseText: "para cerrar",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "para negrita",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "para cursivas",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "para subrayar",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formato",
  // [Auto-translated] "Bold"
  richTextBold: "Audaz",
  // [Auto-translated] "Italic"
  richTextItalic: "cursiva",
  // [Auto-translated] "Underline"
  richTextUnderline: "Subrayar",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Tachado",
  // [Auto-translated] "Link"
  richTextLink: "Enlace",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Lista con viñetas",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Lista numerada",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Formato claro",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Título del enlace",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Eliminar enlace",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copiar enlace",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Editar enlace",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// o mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Introduzca un enlace que empiece con http://, https:// o mailto:"
};

setupLocale({ localeCode: "es", strings: spanishSurveyStrings, nativeName: "español", englishName: "Spanish" });