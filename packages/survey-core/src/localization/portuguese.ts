import { setupLocale } from "survey-core";

export var portugueseSurveyStrings = {
  // "Previous"
  pagePrevText: "Anterior",
  // "Next"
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
  // "Complete"
  completeText: "Finalizar",
  // "Preview"
  previewText: "Pré-visualização",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Prévia",
  // "Edit"
  editText: "Editar",
  // "Start"
  startSurveyText: "Começar",
  // [Auto-translated] "Please leave a comment"
  commentText: "Por favor, deixe um comentário",
  // "Other (describe)"
  otherItemText: "Outros (descrever)",
  // "None"
  noneItemText: "Nenhum",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Recusar-se a responder",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Não sei",
  // "Select All"
  selectAllItemText: "Selecionar Todos",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Desmarcar tudo",
  // "Page {0} of {1}"
  progressText: "Página {0} de {1}",
  // "{0} of {1}"
  indexText: "{0} de {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Registo {0} de {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Painel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Respostas {0}/{1} perguntas",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Pergunta {0} de {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Não há página visível ou pergunta no questionário.",
  // "Thank you for completing the survey"
  completingSurvey: "Obrigado por finalizar o questionário!",
  // "You have already completed this survey."
  completingSurveyBefore: "Os nossos registos mostram que já finalizou o questionário.",
  // "Loading Survey..."
  loadingSurvey: "O questionário está a carregar...",
  // "Select..."
  placeholder: "Selecione...",
  // "Select..."
  ratingOptionsCaption: "Selecione aqui para avaliar...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Selecionar...",
  // "value"
  value: "valor",
  // "Response required."
  requiredError: "Por favor, responda à pergunta.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Você deve selecionar Sim para continuar.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "O valor está incorreto.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "O valor contém chaves desconhecidas: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Por favor, responda pelo menos a uma pergunta.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Por favor, responda às perguntas em todas as linhas.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Cada linha deve ter um valor exclusivo.",
  // "The value should be numeric."
  numericError: "O valor deve ser numérico.",
  // "The value should not be less than {0}"
  minError: "O valor não deverá ser menor que {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Insira um valor que corresponda ao tamanho da etapa de {0}.",
  // "The value should not be greater than {0}"
  maxError: "O valor não deverá ser maior que {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Entrada inválida",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Números não são permitidos.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Por favor, complete o valor para corresponder ao formato exigido.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Por favor, insira pelo menos {0} caracteres.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Por favor, insira menos de {0} caracteres.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Por favor, insira mais de {0} e menos de {1} caracteres.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Preencha pelo menos {0} linhas.",
  // "Please select at least {0} option(s)."
  minSelectError: "Selecione pelo menos {0} opções.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Por favor, selecione no máximo {0} opções.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "O '{0}' deve ser igual ou superior a {1} e igual ou menor que {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "O '{0}' deve ser igual ou superior a {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "O '{0}' deve ser igual ou inferior a {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Por favor, insira um e-mail válido.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "A expressão: {0} deve retornar 'verdadeiro'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "O pedido retornou o erro '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "O pedido não retornou dados ou o 'caminho' do pedido não está correto",
  // "The file size should not exceed {0}."
  exceedMaxSize: "O tamanho do arquivo não deve exceder {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Bytes, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "O número máximo de arquivos que você pode enviar é {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Os arquivos não podem ser carregados. Adicione um manipulador para o evento 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Por favor, insira o outro valor.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "O valor '{0}' não é uma das opções disponíveis.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "O seu ficheiro está a carregar. Por favor, aguarde alguns segundos e tente novamente.",
  // "Loading..."
  loadingFile: "A carregar...",
  // "Choose file(s)..."
  chooseFile: "Selecione o(s) arquivo(s)...",
  // "No file selected"
  noFileChosen: "Nenhum ficheiro escolhido",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Arraste um ficheiro aqui ou clique no botão abaixo para carregar o ficheiro.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Tem a certeza que deseja apagar?",
  // "This value should be unique."
  keyDuplicationError: "Este valor deve ser único.",
  // "Add Column"
  addColumn: "Adicionar coluna",
  // "Add Row"
  addRow: "Adicionar linha",
  // "Remove"
  removeRow: "Remover linha",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mova a fila {0}",
  // "There are no rows."
  noRowsText: "Não existem linhas.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Linha {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Adicionar novo",
  // "Remove"
  removePanel: "Remover",
  // [Auto-translated] "Show Details"
  showDetails: "Mostrar detalhes",
  // [Auto-translated] "Hide Details"
  hideDetails: "Ocultar detalhes",
  // [Auto-translated] "item"
  choices_Item: "Item",
  // [Auto-translated] "Choice option"
  choices_Choice: "Opção de escolha",
  // "Column"
  matrix_column: "Coluna",
  // "Row"
  matrix_row: "Linha",
  // "text"
  multipletext_itemname: "texto",
  // "The results are being saved on the server..."
  savingData: "Os resultados estão a ser guardados no servidor...",
  // "An error occurred and we could not save the results."
  savingDataError: "Ocorreu um erro e não foi possível guardar os resultados.",
  // "The results were saved successfully!"
  savingDataSuccess: "Os resultados foram guardados com sucesso!",
  // "Try again"
  saveAgainButton: "Tente novamente",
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
  clearCaption: "Limpar",
  // [Auto-translated] "Select"
  selectCaption: "Selecionar",
  // "Sign here"
  signaturePlaceHolder: "Assine aqui",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Sem assinatura",
  // "Select File"
  chooseFileCaption: "Escolher ficheiro",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Tirar foto",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Clique no botão abaixo para tirar uma foto usando a câmera.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arraste e solte ou selecione um arquivo para carregar ou tirar uma foto usando a câmera.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Substituir arquivo",
  // "Remove this file"
  removeFileCaption: "Remover este ficheiro",
  // "Yes"
  booleanCheckedLabel: "Sim",
  // "No"
  booleanUncheckedLabel: "Não",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Tem a certeza que deseja remover este ficheiro: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Tem a certeza que deseja remover todos os ficheiros?",
  // "Question Title"
  questionTitlePatternText: "Título da questão",
  // "Cancel"
  modalCancelButtonText: "Cancelar",
  // "Apply"
  modalApplyButtonText: "Aplicar",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Fechar",
  // "Type to search..."
  filterStringPlaceholder: "Digite para pesquisar...",
  // "No data to display"
  emptyMessage: "Não existe informação a mostrar",
  // [Auto-translated] "Loading..."
  loadingPage: "Carregamento...",
  // [Auto-translated] "Loading..."
  loadingData: "Carregamento...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Ainda não existem registos.\nClique no botão abaixo para adicionar um novo registo.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Sem entradas",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Novo Painel",
  // "More"
  more: "Mais",
  // "OK"
  tagboxDoneButtonCaption: "Terminado",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Todas as opções são selecionadas para classificação",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Arraste as opções aqui para classificá-las",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Ranking para {0}",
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

setupLocale({ localeCode: "pt", strings: portugueseSurveyStrings, nativeName: "português", englishName: "Portuguese" });