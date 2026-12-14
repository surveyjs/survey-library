import { setupLocale } from "survey-core";

export var spanishSurveyStrings = {
  // "Previous"
  pagePrevText: "Anterior",
  // "Next"
  pageNextText: "Siguiente",
  // [Auto-translated] "First"
  pageFirstText: "Primera",
  // [Auto-translated] "Last"
  pageLastText: "Última",
  // [Auto-translated] "of {0}"
  pagerTotalText: "de {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Seleccionar página",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ordena por {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Alto - Bajo",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Bajo - Alto",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabeto, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabeto, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Lo más nuevo primero",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Primero el más antiguo",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Ordenado por {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, y luego por {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ordenar por",
  // [Auto-translated] "Default"
  sortDefaultText: "Default",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Campo de ordenación",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Orden de ordenación",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Añadir nivel de ordenación",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Elimina el nivel de ordenación {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Campo de ordenamiento {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Orden de orden{0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Mostrar todos los niveles de tipo",
  // [Auto-translated] "Add New"
  sortAddNewText: "Añadir Nuevo",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Nivel de ordenación de movimientos {0}",
  // "Complete"
  completeText: "Completar",
  // "Preview"
  previewText: "Vista previa",
  // "Edit"
  editText: "Edita",
  // "Start"
  startSurveyText: "Comienza",
  // [Auto-translated] "Please leave a comment"
  commentText: "Por favor, deja un comentario",
  // "Other (describe)"
  otherItemText: "Otro (describa)",
  // "None"
  noneItemText: "Ninguno",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Negarse a responder",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "No sé",
  // "Select All"
  selectAllItemText: "Seleccionar todo",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Anular la selección de todo",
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
  // [Auto-translated] "Question {0} of {1}"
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
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Escoger...",
  // "value"
  value: "valor",
  // "Response required."
  requiredError: "Por favor conteste la pregunta.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Debes seleccionar Sí para continuar.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "El valor es incorrecto.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "El valor contiene claves desconocidas: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Por favor, responda al menos una pregunta.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Por favor conteste las preguntas en cada hilera.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Cada fila debe tener un valor único.",
  // "The value should be numeric."
  numericError: "La estimación debe ser numérica.",
  // "The value should not be less than {0}"
  minError: "La estimación no debe ser menor que {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Introduzca un valor que coincida con el tamaño del paso de {0}.",
  // "The value should not be greater than {0}"
  maxError: "La estimación no debe ser mayor que {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Entrada inválida",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "No se permiten números.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Por favor, completa el valor para que coincida con el formato requerido.",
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
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "El número máximo de archivos que puedes subir es {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Los archivos no se pueden cargar. Agregue un controlador para el evento 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Por favor agregue la otra estimación.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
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
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mover la fila {0}",
  // "There are no rows."
  noRowsText: "No hay hileras.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Fila {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Añadir nuevo",
  // "Remove"
  removePanel: "Retire",
  // [Auto-translated] "Show Details"
  showDetails: "Mostrar detalles",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ocultar detalles",
  // "item"
  choices_Item: "artículo",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opción de elección",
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
  // [Auto-translated] "sec"
  timerSec: "SEC",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Has gastado {0} en esta página y {1} en total.",
  // "You have spent {0} on this page."
  timerSpentPage: "Usted ha pasado {0} en esta página.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Has gastado en total.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Has gastado {0} de {1} en esta página y {2} de {3} en total.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Has gastado {0} de {1} en esta página.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Usted ha gastado {0} de {1} en total.",
  // "Clear"
  clearCaption: "Borrar",
  // [Auto-translated] "Select"
  selectCaption: "Escoger",
  // "Sign here"
  signaturePlaceHolder: "Firma aqui",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Sin firma",
  // "Select File"
  chooseFileCaption: "Elija el archivo",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Tomar foto",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Haga clic en el botón de abajo para tomar una foto con la cámara.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arrastre y suelte o seleccione un archivo para cargar o tomar una foto con la cámara.",
  // [Auto-translated] "Replace file"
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
  // [Auto-translated] "Close"
  popupCloseButtonText: "Cerrar",
  // "Type to search..."
  filterStringPlaceholder: "Escribe para buscar...",
  // [Auto-translated] "No data to display"
  emptyMessage: "No hay datos para mostrar",
  // [Auto-translated] "Loading..."
  loadingPage: "Carga...",
  // [Auto-translated] "Loading..."
  loadingData: "Carga...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Aún no hay entradas.\nHaga clic en el botón de abajo para agregar una nueva entrada.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "No hay entradas",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nuevo panel",
  // [Auto-translated] "More"
  more: "Más",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "De acuerdo",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Todas las opciones se seleccionan para la clasificación",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Arrastre las opciones aquí para clasificarlas",
  // [Auto-translated] "OK"
  ok: "De acuerdo",
  // [Auto-translated] "Cancel"
  cancel: "Cancelar",
  // "Create \"{0}\" item..."
  createCustomItem: "Crear artículo \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Tabla de contenidos",
  // [Auto-translated] "Progress bar"
  progressbar: "Barra de progreso",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Página {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Vacío",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "No está vacío",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Iguales",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "No es igual",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Contiene",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "No contiene",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Cualquiera de",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ninguno de ellos",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Todo el",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Mayor que",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Menos que",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Mayor o igual a",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Menor o igual a",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Todos los filtros",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Todos los filtros: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtros",
  // [Auto-translated] "Search"
  filterSearchLabel: "Buscar",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Buscar por {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} o {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, o {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Mostrar más",
  // [Auto-translated] "Show Less"
  filterShowLess: "Mostrar menos",
  // [Auto-translated] "Clear All"
  filterClearAll: "Borrar todo",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Claro {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Preajustes de filtro",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Salva como...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Guardar",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Añade \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Preajustes de filtro",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Mostrar {0} elementos",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Mostrar 1 artículo",
  // [Auto-translated] "Show results"
  filterShowResults: "Mostrar resultados",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nuevo ajuste preestablecido de filtro",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nombre predefinido",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Campos por los que filtrar",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Expresión del filtro",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Introduzca un nombre predefinido.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Ya existe un ajuste preestablecido con este nombre.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Seleccione al menos un campo por el que filtrar.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Seleccione al menos un valor para cada campo seleccionado.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Introduce una expresión.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "La expresión no es válida.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Usar una expresión",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Seleccionar campos",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Escribe una expresión aquí...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Editar preajuste de filtro",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Eliminar",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Añadir nuevo...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Edición seleccionada...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Expresión",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edito...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Buscar en filtros y ajustes preestablecidos",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "No se ha encontrado nada, prueba con diferentes palabras clave",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Genera un filtro con IA",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Editar preajuste con IA",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Describe el filtro que quieres...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Generar filtro",
  // [Auto-translated] "Edit"
  filterAiEdit: "Editar",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Generando...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Edición...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "La IA no pudo crear un filtro. Inténtalo de nuevo.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "La IA no podría crear un filtro de esta descripción.",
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
  // [Auto-translated] "to select"
  keyboardHintSelectText: "para seleccionar",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "para alternar",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "para orientarse",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Continuar",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "para enviar",
  // [Auto-translated] "or"
  keyboardHintOrText: "o",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "para una nueva línea",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "a la siguiente opción",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "moverse",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "para abrir",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Hasta cerrar"
};

setupLocale({ localeCode: "es", strings: spanishSurveyStrings, nativeName: "español", englishName: "Spanish" });