import { setupLocale } from "survey-core";
/**
 * You don't need to translate strings that have the same value as Portuguese translation
 */
export var portugueseBrSurveyStrings = {
  // [Auto-translated] "Previous"
  pagePrevText: "Anterior",
  // [Auto-translated] "Next"
  pageNextText: "Próximo",
  // [Auto-translated] "First"
  pageFirstText: "Primeiro",
  // [Auto-translated] "Last"
  pageLastText: "Última",
  // [Auto-translated] "of {0}"
  pagerTotalText: "de {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Selecionar Página",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ordene por {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Alto - Baixo",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Baixo - Alto",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabeto, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabeto, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "O mais novo primeiro",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "O mais velho primeiro",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Organizado por {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, depois por {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ordenar por",
  // [Auto-translated] "Default"
  sortDefaultText: "Padrão",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Campo de ordenação",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ordem de ordenação",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Adicionar nível de ordenação",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Remover o nível de ordenação {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Campo de ordenação {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ordem de ordenação {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Mostrar todos os níveis de tipo",
  // [Auto-translated] "Add New"
  sortAddNewText: "Adicionar Novo",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Nível de ordenação de movimentos {0}",
  // [Auto-translated] "Complete"
  completeText: "Completar",
  // [Auto-translated] "Preview"
  previewText: "Visualizar",
  // [Auto-translated] "Edit"
  editText: "Editar",
  // [Auto-translated] "Start"
  startSurveyText: "Começar",
  // [Auto-translated] "Please leave a comment"
  commentText: "Por favor, deixe um comentário",
  // [Auto-translated] "Other (describe)"
  otherItemText: "Outros (descrever)",
  // [Auto-translated] "None"
  noneItemText: "Nenhum",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Recusar-se a responder",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Não sei",
  // [Auto-translated] "Select All"
  selectAllItemText: "Selecionar tudo",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Desmarcar tudo",
  // [Auto-translated] "Page {0} of {1}"
  progressText: "Página {0} de {1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{0} de {1}",
  // [Auto-translated] "{0} of {1}"
  panelDynamicProgressText: "{0} de {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Painel {panelIndex}",
  // [Auto-translated] "Answered {0}/{1} questions"
  questionsProgressText: "Perguntas respondidas {0}/{1}",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Pergunta {0} de {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Não há página visível ou pergunta na pesquisa.",
  // "Thank you for completing the survey"
  completingSurvey: "Obrigado por finalizar a pesquisa!",
  // "You have already completed this survey."
  completingSurveyBefore: "Nossos registros mostram que você já finalizou a pesquisa.",
  // "Loading Survey..."
  loadingSurvey: "A pesquisa está carregando...",
  // [Auto-translated] "Select..."
  placeholder: "Selecionar...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Selecionar...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Selecionar...",
  // [Auto-translated] "value"
  value: "valor",
  // "Response required."
  requiredError: "Por favor, responda a pergunta.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Você deve selecionar Sim para continuar.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "O valor está incorreto.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "O valor contém chaves desconhecidas: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Por favor, responda pelo menos uma pergunta.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Por favor, responda as perguntas em todas as linhas.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Cada linha deve ter um valor exclusivo.",
  // [Auto-translated] "The value should be numeric."
  numericError: "O valor deve ser numérico.",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "O valor não deve ser inferior a {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Insira um valor que corresponda ao tamanho da etapa de {0}.",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "O valor não deve ser maior que {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Entrada inválida",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Números não são permitidos.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Por favor, complete o valor para corresponder ao formato exigido.",
  // [Auto-translated] "Please enter at least {0} character(s)."
  textMinLength: "Introduza pelo menos {0} caractere(s).",
  // [Auto-translated] "Please enter no more than {0} character(s)."
  textMaxLength: "Introduza no máximo {0} caractere(s).",
  // [Auto-translated] "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Insira pelo menos {0} e não mais do que {1} caracteres.",
  // [Auto-translated] "Please fill in at least {0} row(s)."
  minRowCountError: "Por favor, preencha pelo menos {0} linha(s).",
  // [Auto-translated] "Please select at least {0} option(s)."
  minSelectError: "Selecione pelo menos {0} opção(ões).",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Por favor, selecione não mais do que {0} opções.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "O \"{0}\" deve ser pelo menos {1} e no máximo {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "O \"{0}\" deve ser pelo menos {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "O \"{0}\" deve ser no máximo {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Por favor, informe um e-mail válido.",
  // [Auto-translated] "The expression: {0} should return 'true'."
  invalidExpression: "A expressão: {0} deve retornar 'verdadeiro'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "A requisição retornou o erro '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "A requisição não retornou dados ou o 'caminho' da requisição não está correto",
  // [Auto-translated] "The file size should not exceed {0}."
  exceedMaxSize: "O tamanho do arquivo não deve exceder {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "O número máximo de arquivos que você pode enviar é {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Os arquivos não podem ser carregados. Adicione um manipulador para o evento 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Por favor, informe o outro valor.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "O valor '{0}' não é uma das opções disponíveis.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Seu arquivo está sendo carregado. Por favor, aguarde alguns segundos e tente novamente.",
  // "Loading..."
  loadingFile: "Carregando...",
  // [Auto-translated] "Choose file(s)..."
  chooseFile: "Escolha o(s) arquivo(s)...",
  // "No file selected"
  noFileChosen: "Nenhum arquivo escolhido",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Arraste e solte um arquivo aqui ou clique no botão abaixo para selecionar um arquivo para carregar.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Tem certeza que deseja deletar?",
  // "This value should be unique."
  keyDuplicationError: "Esse valor deve ser único.",
  // [Auto-translated] "Add Column"
  addColumn: "Adicionar coluna",
  // [Auto-translated] "Add Row"
  addRow: "Adicionar linha",
  // [Auto-translated] "Remove"
  removeRow: "Retirar",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mova a fila {0}",
  // [Auto-translated] "There are no rows."
  noRowsText: "Não há filas.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Linha {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // [Auto-translated] "Add new"
  addPanel: "Adicionar novo",
  // [Auto-translated] "Remove"
  removePanel: "Retirar",
  // [Auto-translated] "Show Details"
  showDetails: "Mostrar detalhes",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ocultar detalhes",
  // [Auto-translated] "item"
  choices_Item: "item",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opção de escolha",
  // [Auto-translated] "Column"
  matrix_column: "Coluna",
  // [Auto-translated] "Row"
  matrix_row: "Remar",
  // [Auto-translated] "text"
  multipletext_itemname: "Texto",
  // "The results are being saved on the server..."
  savingData: "Os resultados esto sendo salvos no servidor...",
  // "An error occurred and we could not save the results."
  savingDataError: "Ocorreu um erro e não foi possível salvar os resultados.",
  // "The results were saved successfully!"
  savingDataSuccess: "Os resultados foram salvos com sucesso!",
  // [Auto-translated] "Try again"
  saveAgainButton: "Tentar novamente",
  // [Auto-translated] "min"
  timerMin: "Min",
  // [Auto-translated] "sec"
  timerSec: "segundo",
  // [Auto-translated] "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Você gastou {0} nesta página e {1} no total.",
  // [Auto-translated] "You have spent {0} on this page."
  timerSpentPage: "Você passou {0} nesta página.",
  // [Auto-translated] "You have spent {0} in total."
  timerSpentSurvey: "Gastou {0} no total.",
  // [Auto-translated] "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Você gastou {0} de {1} nesta página e {2} de {3} no total.",
  // [Auto-translated] "You have spent {0} of {1} on this page."
  timerLimitPage: "Você gastou {0} de {1} nesta página.",
  // [Auto-translated] "You have spent {0} of {1} in total."
  timerLimitSurvey: "Gastou {0} de {1} no total.",
  // "Clear"
  clearCaption: "Excluir tudo",
  // [Auto-translated] "Select"
  selectCaption: "Selecionar",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "Assine aqui",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Sem assinatura",
  // "Select File"
  chooseFileCaption: "Escolher arquivo",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Tirar foto",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Clique no botão abaixo para tirar uma foto usando a câmera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arraste e solte ou selecione um arquivo para carregar ou tirar uma foto usando a câmera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Substituir arquivo",
  // "Remove this file"
  removeFileCaption: "Remover este arquivo",
  // [Auto-translated] "Yes"
  booleanCheckedLabel: "Sim",
  // [Auto-translated] "No"
  booleanUncheckedLabel: "Não",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Tem certeza que deseja remover este arquivo: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Tem certeza que deseja remover todos os arquivos?",
  // [Auto-translated] "Question Title"
  questionTitlePatternText: "Título da pergunta",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "Cancelar",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "Aplicar",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Fechar",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Digite para pesquisar...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Nenhum dado a ser exibido",
  // [Auto-translated] "Loading..."
  loadingPage: "Carregamento...",
  // [Auto-translated] "Loading..."
  loadingData: "Carregamento...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Ainda não há entradas.\nClique no botão abaixo para adicionar uma nova entrada.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Sem entradas",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Novo Painel",
  // [Auto-translated] "More"
  more: "Mais",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OKEY",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Todas as opções são selecionadas para classificação",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Arraste as opções aqui para classificá-las",
  // [Auto-translated] "OK"
  ok: "OKEY",
  // [Auto-translated] "Cancel"
  cancel: "Cancelar",
  // "Create \"{0}\" item..."
  createCustomItem: "Criar item \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Índice",
  // [Auto-translated] "Progress bar"
  progressbar: "Barra de progresso",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Página {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Vazio",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Não vazio",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Iguais",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Não é igual",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Contém",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Não contém",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Qualquer um deles",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Nenhuma delas",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Todos os",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Maior que",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Menos que",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Maior ou igual a",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Menor ou igual a",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Todos os filtros",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Todos os filtros: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtros",
  // [Auto-translated] "Search"
  filterSearchLabel: "Buscar",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Pesquisar por {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} ou {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, ou {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Mostrar mais",
  // [Auto-translated] "Show Less"
  filterShowLess: "Mostrar menos",
  // [Auto-translated] "Clear All"
  filterClearAll: "Limpar tudo",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clare {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Predefinições de Filtro",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Salve como...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Salvar",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Adicione \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Predefinições de Filtro",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Mostrar {0} itens",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Mostrar 1 item",
  // [Auto-translated] "Show results"
  filterShowResults: "Mostrar resultados",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Novo Predefinido de Filtro",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nome pré-definido",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Campos pelos quais filtrar",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Expressão de filtro",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Digite um nome predefinido.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Um preset com esse nome já existe.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Selecione pelo menos um campo pelo qual você deseja filtrar.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Selecione pelo menos um valor para cada campo selecionado.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Insira uma expressão.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "A expressão não é válida.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Usar uma expressão",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Selecionar Campos",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Digite uma expressão aqui...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Editar Predefinição de Filtro",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Excluir",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Adicionar Novo...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Editar selecionado...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Expressão",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Edit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Pesquisar em filtros e predefinições",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Nada encontrado, tente palavras-chave diferentes",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Gerar um filtro com IA",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Editar predefinição com IA",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Descreva o filtro que você quer...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Gerar filtro",
  // [Auto-translated] "Edit"
  filterAiEdit: "Editar",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Gerando...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Editando...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "A IA não conseguiu criar um filtro. Tente novamente.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "A IA não conseguiu criar um filtro dessa descrição.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "para selecionar",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "para alternar",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "para navegar",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Continuar",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "para submeter",
  // [Auto-translated] "or"
  keyboardHintOrText: "ou",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "para uma nova linha",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "para a próxima opção",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "para se mover",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "abrir",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "para fechar"
};

setupLocale({ localeCode: "pt-br", strings: portugueseBrSurveyStrings, nativeName: "português brasileiro", englishName: "Brazilian Portuguese" });
