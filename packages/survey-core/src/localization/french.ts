import { setupLocale } from "survey-core";

export var frenchSurveyStrings = {
  // "Previous"
  pagePrevText: "Précédent",
  // "Next"
  pageNextText: "Suivant",
  // [Auto-translated] "First"
  pageFirstText: "Première",
  // [Auto-translated] "Last"
  pageLastText: "Dernier",
  // [Auto-translated] "of {0}"
  pagerTotalText: "de {0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Sélectionner la page",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Triez par {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Haut - Très bas",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Grave - Haut",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alphabet, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alphabet, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Les dernières premières",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Les plus anciens d’abord",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Trié par {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, puis par {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Trier par",
  // [Auto-translated] "Default"
  sortDefaultText: "Par défaut",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Champ de tri",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Ordre de tri",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Ajouter le niveau de tri",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Supprimez le niveau de tri {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Champ de tri {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ordre de tri {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Afficher tous les niveaux de type",
  // [Auto-translated] "Add New"
  sortAddNewText: "Ajouter du nouveau",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Niveau de tri {0}",
  // "Complete"
  completeText: "Terminer",
  // "Preview"
  previewText: "Aperçu",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Aperçu",
  // "Edit"
  editText: "Modifier",
  // "Start"
  startSurveyText: "Commencer",
  // [Auto-translated] "Please leave a comment"
  commentText: "S'il vous plaît laissez un commentaire",
  // "Other (describe)"
  otherItemText: "Autre (préciser)",
  // "None"
  noneItemText: "Aucun",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Refuser de répondre",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Sais pas",
  // "Select All"
  selectAllItemText: "Tout sélectionner",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Désélectionner tout",
  // "Page {0} of {1}"
  progressText: "Page {0} sur {1}",
  // "{0} of {1}"
  indexText: "{0} sur {1}",
  // "{0} of {1}"
  panelDynamicProgressText: "Enregistrement {0} sur {1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1} question(s) répondue(s)",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Question {0} de {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Il n'y a ni page visible ni question visible dans ce questionnaire",
  // "Thank you for completing the survey"
  completingSurvey: "Merci d'avoir répondu au questionnaire !",
  // "You have already completed this survey."
  completingSurveyBefore: "Nos données indiquent que vous avez déjà rempli ce questionnaire.",
  // "Loading Survey..."
  loadingSurvey: "Le questionnaire est en cours de chargement...",
  // "Select..."
  placeholder: "Choisissez...",
  // "Select..."
  ratingOptionsCaption: "Appuyez ici pour noter...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Choisir...",
  // "value"
  value: "valeur",
  // "Response required."
  requiredError: "La réponse à cette question est obligatoire.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Vous devez sélectionner Oui pour continuer.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "La valeur est incorrecte.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "La valeur contient des clés inconnues : {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Merci de répondre au moins à une question.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Toutes les lignes sont obligatoires",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Chaque ligne doit avoir une valeur unique.",
  // "The value should be numeric."
  numericError: "La réponse doit être un nombre.",
  // "The value should not be less than {0}"
  minError: "La valeur ne doit pas être inférieure à {0}",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Entrez une valeur qui correspond à la taille du pas de {0}.",
  // "The value should not be greater than {0}"
  maxError: "La valeur ne doit pas être supérieure à {0}",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Entrée invalide",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Les numéros ne sont pas autorisés.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Veuillez compléter la valeur pour correspondre au format requis.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Merci de saisir au moins {0} caractères.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Merci de saisir moins de {0} caractères.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Merci de saisir entre {0} et {1} caractères.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Merci de compléter au moins {0} lignes.",
  // "Please select at least {0} option(s)."
  minSelectError: "Merci de sélectionner au minimum {0} réponses.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Merci de sélectionner au maximum {0} réponses.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "Votre réponse '{0}' doit être supérieure ou égale à {1} et inférieure ou égale à {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "Votre réponse '{0}' doit être supérieure ou égale à {1}",
  // "The '{0}' should be at most {1}"
  numericMax: "Votre réponse '{0}' doit être inférieure ou égale à {1}",
  // "Please enter a valid e-mail address."
  invalidEmail: "Merci d'entrer une adresse mail valide.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "L'expression: {0} doit retourner 'true'.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "La requête a renvoyé une erreur '{0}'. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "La requête a renvoyé des données vides ou la propriété 'path' est incorrecte",
  // "The file size should not exceed {0}."
  exceedMaxSize: "La taille du fichier ne doit pas excéder {0}.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Octets, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Le nombre maximal de fichiers que vous pouvez télécharger est {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Les fichiers ne peuvent pas être téléchargés. Veuillez ajouter un gestionnaire pour l'événement 'onUploadFiles'.",
  // "Response required: enter another value."
  otherRequiredError: "Merci de préciser le champ 'Autre'.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "La valeur « {0} » n’est pas l’une des options disponibles.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Votre fichier est en cours de chargement. Merci d'attendre quelques secondes et de réessayer.",
  // "Loading..."
  loadingFile: "Chargement...",
  // "Choose file(s)..."
  chooseFile: "Ajouter des fichiers...",
  // "No file selected"
  noFileChosen: "Aucun fichier ajouté",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Déposez un fichier ici ou cliquez sur le bouton ci-dessous pour charger le fichier.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Voulez-vous supprimer cet enregistrement ?",
  // "This value should be unique."
  keyDuplicationError: "Cette valeur doit être unique.",
  // "Add Column"
  addColumn: "Ajouter une colonne",
  // "Add Row"
  addRow: "Ajouter une ligne",
  // "Remove"
  removeRow: "Supprimer",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Déplacer la rangée {0}",
  // "There are no rows."
  noRowsText: "Il n'y a pas de lignes.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Ligne {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Ajouter",
  // "Remove"
  removePanel: "Supprimer",
  // [Auto-translated] "Show Details"
  showDetails: "Afficher les détails",
  // [Auto-translated] "Hide Details"
  hideDetails: "Masquer les détails",
  // [Auto-translated] "item"
  choices_Item: "Item",
  // [Auto-translated] "Choice option"
  choices_Choice: "Option au choix",
  // "Column"
  matrix_column: "Colonne",
  // "Row"
  matrix_row: "Ligne",
  // "text"
  multipletext_itemname: "texte",
  // "The results are being saved on the server..."
  savingData: "Les résultats sont en cours de sauvegarde sur le serveur...",
  // "An error occurred and we could not save the results."
  savingDataError: "Une erreur est survenue et a empêché la sauvegarde des résultats.",
  // "The results were saved successfully!"
  savingDataSuccess: "Les résultats ont bien été enregistrés !",
  // "Try again"
  saveAgainButton: "Réessayer",
  // [Auto-translated] "min"
  timerMin: "min",
  // [Auto-translated] "sec"
  timerSec: "SEC",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Vous avez passé {0} sur cette page et {1} au total.",
  // "You have spent {0} on this page."
  timerSpentPage: "Vous avez passé {0} sur cette page.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Vous avez passé {0} au total.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Vous avez passé {0} sur {1} sur cette page et {2} sur {3} au total.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Vous avez passé {0} sur {1} sur cette page.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Vous avez passé {0} sur {1} au total.",
  // "Clear"
  clearCaption: "Vider",
  // [Auto-translated] "Select"
  selectCaption: "Choisir",
  // "Sign here"
  signaturePlaceHolder: "Signez ici",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Pas de signature",
  // "Select File"
  chooseFileCaption: "Ajouter un fichier",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Prendre une photo",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Cliquez sur le bouton ci-dessous pour prendre une photo à l'aide de l'appareil photo.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Faites glisser et déposez ou sélectionnez un fichier à télécharger ou à prendre une photo à l’aide de l’appareil photo.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Remplacer le fichier",
  // "Remove this file"
  removeFileCaption: "Enlever ce fichier",
  // "Yes"
  booleanCheckedLabel: "Oui",
  // "No"
  booleanUncheckedLabel: "Non",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Êtes-vous certains de vouloir supprimer ce fichier : {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Êtes-vous certains de vouloir supprimer tous les fichiers?",
  // "Question Title"
  questionTitlePatternText: "Titre de la question",
  // "Cancel"
  modalCancelButtonText: "Annuler",
  // "Apply"
  modalApplyButtonText: "Appliquer",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Close",
  // "Type to search..."
  filterStringPlaceholder: "Tapez pour rechercher...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Aucune donnée à afficher",
  // [Auto-translated] "Loading..."
  loadingPage: "Chargement...",
  // [Auto-translated] "Loading..."
  loadingData: "Chargement...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Il n'y a pas encore d'entrées.\nCliquez sur le bouton ci-dessous pour ajouter une nouvelle entrée.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Aucune entrée",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Nouveau panneau",
  // [Auto-translated] "More"
  more: "Plus",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "D’ACCORD",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Tous les choix sont sélectionnés pour le classement",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Faites glisser les choix ici pour les classer",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Grade pour {0}",
  // [Auto-translated] "OK"
  ok: "D’ACCORD",
  // [Auto-translated] "Cancel"
  cancel: "Annuler",
  // "Create \"{0}\" item..."
  createCustomItem: "Créez un élément \"{0}\"...",
  // [Auto-translated] "Table of contents"
  toc: "Table des matières",
  // [Auto-translated] "Progress bar"
  progressbar: "Barre de progression",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Page {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Vide",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Pas vide",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Égal",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Ne signifie pas",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Contient",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Ne contient pas",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "N’importe lequel des",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Aucun de ces",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Tout de",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Plus grand que",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Moins que",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Supérieur ou égal à",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Inférieur ou égal à",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Tous les filtres",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Tous les filtres : {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtres",
  // [Auto-translated] "Search"
  filterSearchLabel: "Recherche",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Rechercher par {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} ou {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, ou {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Afficher plus",
  // [Auto-translated] "Show Less"
  filterShowLess: "Afficher moins",
  // [Auto-translated] "Clear All"
  filterClearAll: "Tout effacer",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Clair {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Préréglages de filtre",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Sauvez comme...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Enregistrer",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Ajouter « {0} »...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Préréglages de filtre",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Afficher {0} éléments",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Afficher 1 élément",
  // [Auto-translated] "Show results"
  filterShowResults: "Afficher les résultats",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Nouveau préréglage de filtre",
  // [Auto-translated] "Preset name"
  filterPresetName: "Nom prédéfini",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Champs par lesquels filtrer",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Expression du filtre",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Saisissez un nom prédéfini.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Un préréglage portant ce nom existe déjà.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Sélectionnez au moins un champ par lequel filtrer.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Sélectionnez au moins une valeur pour chaque champ sélectionné.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Entrez une expression.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "L’expression n’est pas valide.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Utiliser une expression",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Sélectionner les champs",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Tapez une expression ici...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Modifier le préréglage du filtre",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Supprimer",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Ajouter du nouveau...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Modifier sélectionné...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Expression",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Édit...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Recherche dans les filtres et les préréglages",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Rien trouvé, essayez différents mots-clés",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Générer un filtre avec l’IA",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Modifier le préréglage avec l’IA",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Décrivez le filtre que vous voulez...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Générer un filtre",
  // [Auto-translated] "Edit"
  filterAiEdit: "Modifier",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Génération...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Édition...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "L’IA n’a pas pu créer de filtre. Essayez encore.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "L’IA ne pouvait pas créer un filtre de cette description.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "j",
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
  keyboardHintSelectText: "à sélectionner",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "à basculer",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "pour naviguer",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "à continuer",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "à soumettre",
  // [Auto-translated] "or"
  keyboardHintOrText: "ou",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "pour une nouvelle ligne",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "à l’option suivante",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "pour bouger",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "pour ouvrir",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "à la fin",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "pour le gras",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "pour l’italique",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "pour souligner",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Mise en forme",
  // [Auto-translated] "Bold"
  richTextBold: "Audacieux",
  // [Auto-translated] "Italic"
  richTextItalic: "Italique",
  // [Auto-translated] "Underline"
  richTextUnderline: "Souligner",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Rayage",
  // [Auto-translated] "Link"
  richTextLink: "Lien",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Liste à puces",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Liste numérotée",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Formatage clair",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Titre du lien",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Supprimer le lien",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Copie du lien",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Modifier le lien",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// ou mailto :",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Saisissez un lien commençant par http://, https:// ou mailto :"
};

setupLocale({ localeCode: "fr", strings: frenchSurveyStrings, nativeName: "français", englishName: "French" });