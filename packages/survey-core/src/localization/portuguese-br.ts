import { setupLocale } from "survey-core";
/**
 * You don't need to translate strings that have the same value as Portuguese translation
 */
export var portugueseBrSurveyStrings = {
  // "Previous"
  pagePrevText: "Anterior",
  // "Next"
  pageNextText: "Próximo",
  // "First"
  pageFirstText: "Primeira",
  // "Last"
  pageLastText: "Última",
  // "of {0}"
  pagerTotalText: "de {0}",
  // "Select Page"
  pagerSelectPageTitle: "Selecionar página",
  // "Sort by {0}"
  sortByColumnText: "Ordenar por {0}",
  // "High - Low"
  sortHighLowText: "Do maior para o menor",
  // "Low - High"
  sortLowHighText: "Do menor para o maior",
  // "Alphabet, A - Z"
  sortAZText: "Ordem alfabética, A - Z",
  // "Alphabet, Z - A"
  sortZAText: "Ordem alfabética, Z - A",
  // "Newest first"
  sortNewestFirstText: "Mais recentes primeiro",
  // "Oldest first"
  sortOldestFirstText: "Mais antigos primeiro",
  // "Sorted by {0}"
  sortOrderText: "Ordenado por {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // "{0}, then by {1}"
  sortOrderNextText: "{0}, depois por {1}",
  // "Sort by"
  sortByText: "Ordenar por",
  // "Default"
  sortDefaultText: "Padrão",
  // "Sort field"
  sortFieldAriaLabel: "Campo de ordenação",
  // "Sort order"
  sortDirectionAriaLabel: "Direção da ordenação",
  // "Add sort level"
  sortAddLevelText: "Adicionar nível de ordenação",
  // "Remove sort level {0}"
  sortRemoveLevelText: "Remover o nível de ordenação {0}",
  // "Sort field {0}"
  sortLevelFieldAriaLabel: "Campo de ordenação {0}",
  // "Sort order {0}"
  sortLevelDirectionAriaLabel: "Direção da ordenação {0}",
  // "Show all sort levels"
  sortMoreAriaLabel: "Mostrar todos os níveis de ordenação",
  // "Add New"
  sortAddNewText: "Adicionar novo",
  // "Move sort level {0}"
  sortMoveLevelAriaLabel: "Mover o nível de ordenação {0}",
  // "Complete"
  completeText: "Concluir",
  // "Preview"
  previewText: "Visualizar",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Prévia",
  // "Edit"
  editText: "Editar",
  // "Start"
  startSurveyText: "Começar",
  // "Please leave a comment"
  commentText: "Por favor, deixe um comentário",
  // "Other (describe)"
  otherItemText: "Outro (descreva)",
  // "None"
  noneItemText: "Nenhum",
  // "Refuse to answer"
  refuseItemText: "Prefiro não responder",
  // "Don't know"
  dontKnowItemText: "Não sei",
  // "Select All"
  selectAllItemText: "Selecionar tudo",
  // "Deselect all"
  deselectAllItemText: "Desmarcar tudo",
  // "Page {0} of {1}"
  progressText: "Página {0} de {1}",
  // "{0} of {1}"
  indexText: "{0} de {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} de {1}",
  // "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Painel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1} perguntas respondidas",
  // "Question {0} of {1}"
  questionPositionProgressText: "Pergunta {0} de {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Não há página visível ou pergunta na pesquisa.",
  // "Thank you for completing the survey"
  completingSurvey: "Obrigado por finalizar a pesquisa!",
  // "You have already completed this survey."
  completingSurveyBefore: "Nossos registros mostram que você já finalizou a pesquisa.",
  // "Loading Survey..."
  loadingSurvey: "A pesquisa está carregando...",
  // "Select..."
  placeholder: "Selecione...",
  // "Select..."
  ratingOptionsCaption: "Selecione...",
  // "Select..."
  buttongroupOptionsCaption: "Selecione...",
  // "value"
  value: "valor",
  // "Response required."
  requiredError: "Por favor, responda a pergunta.",
  // "You must select Yes to continue."
  requireTrueError: "Você deve selecionar Sim para continuar.",
  // "The value is incorrect."
  incorrectValueError: "O valor está incorreto.",
  // "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "O valor contém chaves desconhecidas: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Por favor, responda pelo menos uma pergunta.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Por favor, responda as perguntas em todas as linhas.",
  // "Each row must have a unique value."
  eachRowUniqueError: "Cada linha deve ter um valor exclusivo.",
  // "The value should be numeric."
  numericError: "O valor deve ser numérico.",
  // "The value should not be less than {0}"
  minError: "O valor não deve ser inferior a {0}",
  // "Please enter a value that matches the step size of {0}."
  stepError: "Insira um valor compatível com o incremento de {0}.",
  // "The value should not be greater than {0}"
  maxError: "O valor não deve ser maior que {0}",
  // "Invalid input"
  invalidInputError: "Entrada inválida",
  // "Numbers are not allowed."
  textNoDigitsAllow: "Números não são permitidos.",
  // "Please complete the value to match the required format."
  incompletePatternError: "Por favor, complete o valor para corresponder ao formato exigido.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Insira pelo menos {0} caractere(s).",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Insira no máximo {0} caractere(s).",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Insira no mínimo {0} e no máximo {1} caracteres.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Por favor, preencha pelo menos {0} linha(s).",
  // "Please select at least {0} option(s)."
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
  // "The expression: {0} should return 'true'."
  invalidExpression: "A expressão: {0} deve retornar 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "A requisição retornou o erro '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "A requisição não retornou dados ou o 'caminho' da requisição não está correto",
  // "The file size should not exceed {0}."
  exceedMaxSize: "O tamanho do arquivo não deve exceder {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "O número máximo de arquivos que você pode enviar é {0}.",
  // "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Os arquivos não podem ser carregados. Adicione um manipulador para o evento 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Por favor, informe o outro valor.",
  // "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "O valor '{0}' não é uma das opções disponíveis.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Seu arquivo está sendo carregado. Por favor, aguarde alguns segundos e tente novamente.",
  // "Loading..."
  loadingFile: "Carregando...",
  // "Choose file(s)..."
  chooseFile: "Escolha o(s) arquivo(s)...",
  // "No file selected"
  noFileChosen: "Nenhum arquivo escolhido",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Arraste e solte um arquivo aqui ou clique no botão abaixo para selecionar um arquivo para carregar.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Tem certeza que deseja deletar?",
  // "This value should be unique."
  keyDuplicationError: "Esse valor deve ser único.",
  // "Add Column"
  addColumn: "Adicionar coluna",
  // "Add Row"
  addRow: "Adicionar linha",
  // "Remove"
  removeRow: "Remover",
  // "Move row {0}"
  moveRowAriaLabel: "Mover a linha {0}",
  // "There are no rows."
  noRowsText: "Não há linhas.",
  // "Row {rowIndex}"
  rowIndexTemplateTitle: "Linha {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Adicionar novo",
  // "Remove"
  removePanel: "Remover",
  // "Show Details"
  showDetails: "Mostrar detalhes",
  // "Hide Details"
  hideDetails: "Ocultar detalhes",
  // [Auto-translated] "item"
  choices_Item: "item",
  // "Choice option"
  choices_Choice: "Opção de escolha",
  // "Column"
  matrix_column: "Coluna",
  // "Row"
  matrix_row: "Linha",
  // "text"
  multipletext_itemname: "Texto",
  // "The results are being saved on the server..."
  savingData: "Os resultados estão sendo salvos no servidor...",
  // "An error occurred and we could not save the results."
  savingDataError: "Ocorreu um erro e não foi possível salvar os resultados.",
  // "The results were saved successfully!"
  savingDataSuccess: "Os resultados foram salvos com sucesso!",
  // "Try again"
  saveAgainButton: "Tentar novamente",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "seg",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Você gastou {0} nesta página e {1} no total.",
  // "You have spent {0} on this page."
  timerSpentPage: "Você gastou {0} nesta página.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Você gastou {0} no total.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Você gastou {0} de {1} nesta página e {2} de {3} no total.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Você gastou {0} de {1} nesta página.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Você gastou {0} de {1} no total.",
  // "Clear"
  clearCaption: "Excluir tudo",
  // "Select"
  selectCaption: "Selecionar",
  // "Sign here"
  signaturePlaceHolder: "Assine aqui",
  // "No signature"
  signaturePlaceHolderReadOnly: "Sem assinatura",
  // "Select File"
  chooseFileCaption: "Escolher arquivo",
  // "Take Photo"
  takePhotoCaption: "Tirar foto",
  // "Click the button below to take a photo using the camera."
  photoPlaceholder: "Clique no botão abaixo para tirar uma foto usando a câmera.",
  // "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arraste e solte ou selecione um arquivo para carregar ou tirar uma foto usando a câmera.",
  // "Replace file"
  replaceFileCaption: "Substituir arquivo",
  // "Remove this file"
  removeFileCaption: "Remover este arquivo",
  // "Yes"
  booleanCheckedLabel: "Sim",
  // "No"
  booleanUncheckedLabel: "Não",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Tem certeza que deseja remover este arquivo: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Tem certeza que deseja remover todos os arquivos?",
  // "Question Title"
  questionTitlePatternText: "Título da pergunta",
  // "Cancel"
  modalCancelButtonText: "Cancelar",
  // "Apply"
  modalApplyButtonText: "Aplicar",
  // "Close"
  popupCloseButtonText: "Fechar",
  // "Type to search..."
  filterStringPlaceholder: "Digite para pesquisar...",
  // "No data to display"
  emptyMessage: "Nenhum dado a ser exibido",
  // "Loading..."
  loadingPage: "Carregando...",
  // "Loading..."
  loadingData: "Carregando...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Ainda não há entradas.\nClique no botão abaixo para adicionar uma nova entrada.",
  // "No entries"
  noEntriesReadonlyText: "Sem entradas",
  // "New Panel"
  tabTitlePlaceholder: "Novo painel",
  // "More"
  more: "Mais",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "OK",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Todas as opções foram selecionadas para classificação",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Arraste as opções aqui para classificá-las",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ranking para {0}",
  // [Auto-translated] "OK"
  ok: "OK",
  // "Cancel"
  cancel: "Cancelar",
  // "Create \"{0}\" item..."
  createCustomItem: "Criar item \"{0}\"...",
  // "Table of contents"
  toc: "Índice",
  // "Progress bar"
  progressbar: "Barra de progresso",
  // "Page {0}"
  progressbarPage: "Página {0}",
  // "Empty"
  conditionOperatorEmpty: "Vazio",
  // "Not empty"
  conditionOperatorNotempty: "Não vazio",
  // "Equals"
  conditionOperatorEqual: "Igual a",
  // "Does not equal"
  conditionOperatorNotequal: "Diferente de",
  // "Contains"
  conditionOperatorContains: "Contém",
  // "Does not contain"
  conditionOperatorNotcontains: "Não contém",
  // "Any of"
  conditionOperatorAnyof: "Qualquer um de",
  // "None of"
  conditionOperatorNoneof: "Nenhum de",
  // "All of"
  conditionOperatorAllof: "Todos de",
  // "Greater than"
  conditionOperatorGreater: "Maior que",
  // "Less than"
  conditionOperatorLess: "Menor que",
  // "Greater than or equal to"
  conditionOperatorGreaterorequal: "Maior ou igual a",
  // "Less than or equal to"
  conditionOperatorLessorequal: "Menor ou igual a",
  // "All Filters"
  filterAllFilters: "Todos os filtros",
  // "All Filters: {0}"
  filterAllFiltersCount: "Todos os filtros: {0}",
  // "Filters"
  filterDialogTitle: "Filtros",
  // "Search"
  filterSearchLabel: "Pesquisar",
  // "Search by {0}"
  filterSearchPlaceholder: "Pesquisar por {0}",
  // "{0} or {1}"
  filterSearchFieldsOr: "{0} ou {1}",
  // "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} ou {1}",
  // "Show More"
  filterShowMore: "Mostrar mais",
  // "Show Less"
  filterShowLess: "Mostrar menos",
  // "Clear All"
  filterClearAll: "Limpar tudo",
  // "Clear {0}"
  filterClearChip: "Limpar {0}",
  // "Filter Presets"
  filterPreset: "Predefinições de filtro",
  // "Save as..."
  filterSaveAs: "Salvar como...",
  // "Save"
  filterSaveAsSave: "Salvar",
  // "Add \"{0}\"..."
  filterAddCustomValue: "Adicionar \"{0}\"...",
  // "Filter Presets"
  filterPresetsTitle: "Predefinições de filtro",
  // "Show {0} items"
  filterShowResultsCount: "Mostrar {0} itens",
  // "Show 1 item"
  filterShowOneResult: "Mostrar 1 item",
  // "Show results"
  filterShowResults: "Mostrar resultados",
  // "New Filter Preset"
  filterAddPresetTitle: "Nova predefinição de filtro",
  // "Preset name"
  filterPresetName: "Nome da predefinição",
  // "Fields to filter by"
  filterPresetFieldsLabel: "Campos para filtrar",
  // "Filter expression"
  filterPresetExpressionLabel: "Expressão de filtro",
  // "Enter a preset name."
  filterPresetNameRequired: "Insira um nome para a predefinição.",
  // "A preset with this name already exists."
  filterPresetTitleExists: "Já existe uma predefinição com esse nome.",
  // "Select at least one field to filter by."
  filterPresetNoConditions: "Selecione pelo menos um campo para filtrar.",
  // "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Selecione pelo menos um valor para cada campo selecionado.",
  // "Enter an expression."
  filterPresetNoExpression: "Insira uma expressão.",
  // "The expression is not valid."
  filterPresetInvalidExpression: "A expressão não é válida.",
  // "Use an Expression"
  filterEditAsText: "Usar uma expressão",
  // "Select Fields"
  filterEditAsFields: "Selecionar campos",
  // "Type an expression here..."
  filterExpressionPlaceholder: "Digite uma expressão aqui...",
  // "Edit Filter Preset"
  filterEditPreset: "Editar predefinição de filtro",
  // "Delete"
  filterDeletePreset: "Excluir",
  // "Add New..."
  filterAddPreset: "Adicionar nova...",
  // "Edit Selected..."
  filterEditSelected: "Editar selecionada...",
  // "{0} Expression"
  filterPresetExpression: "Expressão de {0}",
  // "Edit..."
  filterEditExpression: "Editar...",
  // "Search in filters and presets"
  filterSearchInFilters: "Pesquisar em filtros e predefinições",
  // "Nothing found, try different keywords"
  filterNothingFound: "Nada encontrado, tente palavras-chave diferentes",
  // "Generate a filter with AI"
  filterAiPromptNew: "Gerar um filtro com IA",
  // "Edit preset with AI"
  filterAiPromptEdit: "Editar predefinição com IA",
  // "Describe the filter you want..."
  filterAiPromptPlaceholder: "Descreva o filtro que você quer...",
  // "Generate Filter"
  filterAiCreate: "Gerar filtro",
  // "Edit"
  filterAiEdit: "Editar",
  // "Generating..."
  filterAiCreating: "Gerando...",
  // "Editing..."
  filterAiEditing: "Editando...",
  // "AI could not make a filter. Try again."
  filterAiError: "A IA não conseguiu criar um filtro. Tente novamente.",
  // "AI could not make a filter of this description."
  filterAiEmpty: "A IA não conseguiu criar um filtro dessa descrição.",
  // "to select"
  keyboardHintSelectText: "para selecionar",
  // "to toggle"
  keyboardHintToggleText: "para alternar",
  // "to navigate"
  keyboardHintNavigateText: "para navegar",
  // "to continue"
  keyboardHintContinueText: "para continuar",
  // "to submit"
  keyboardHintSubmitText: "para enviar",
  // "or"
  keyboardHintOrText: "ou",
  // "for a new line"
  keyboardHintNewLineText: "para uma nova linha",
  // "to next option"
  keyboardHintNextItemText: "para a próxima opção",
  // "to move"
  keyboardHintMoveText: "para mover",
  // "to open"
  keyboardHintOpenText: "para abrir",
  // "to close"
  keyboardHintCloseText: "para fechar",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "para negrito",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "para itálicos",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "para sublinhar",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatação",
  // [Auto-translated] "Bold"
  richTextBold: "Ousado",
  // [Auto-translated] "Italic"
  richTextItalic: "Itálico",
  // [Auto-translated] "Underline"
  richTextUnderline: "Sublinhar",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Strikethrough",
  // [Auto-translated] "Link"
  richTextLink: "Link",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Lista com marcadores",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Lista numerada",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Formatação clara",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Título do link",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Remover link",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copiar link",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Editar link",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// ou mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Digite um link que comece com http://, https:// ou mailto:"
};

setupLocale({ localeCode: "pt-br", strings: portugueseBrSurveyStrings, nativeName: "português brasileiro", englishName: "Brazilian Portuguese" });
