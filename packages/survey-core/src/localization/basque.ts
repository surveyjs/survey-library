import { setupLocale } from "survey-core";

export var basqueSurveyStrings = {
  // "Previous"
  pagePrevText: "Aurrekoa",
  // "Next"
  pageNextText: "Hurrengoa",
  // [Auto-translated] "First"
  pageFirstText: "Lehenengoa",
  // [Auto-translated] "Last"
  pageLastText: "Azkena",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Hautatu Orria",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Ordenatu {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Goi - Baxua",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Baxua - Altua",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabetoa, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabetoa, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "Azken berriena lehenik eta behin",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "Zaharrena lehenik eta behin",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Ordenatuta {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, orduan {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Ordenatu arabera",
  // [Auto-translated] "Default"
  sortDefaultText: "Lehenetsia",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sailkapen eremua",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sailkapen ordena",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Gehitu sailkapen maila",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Sailkapen maila kendu {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Sailkapen eremua {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Ordena {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Mota maila guztiak erakutsi",
  // [Auto-translated] "Add New"
  sortAddNewText: "Gehitu Berria",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Mugimendu ordenatze maila {0}",
  // "Complete"
  completeText: "Bukatu",
  // "Preview"
  previewText: "Aurrebista",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Aurrebista",
  // "Edit"
  editText: "Editatu",
  // "Start"
  startSurveyText: "Hasi",
  // [Auto-translated] "Please leave a comment"
  commentText: "Mesedez, utzi iruzkin bat",
  // "Other (describe)"
  otherItemText: "Beste bat (zehaztu)",
  // "None"
  noneItemText: "Bat ere ez",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Erantzuteari uko egin",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Ez dakit",
  // "Select All"
  selectAllItemText: "Guztia hautatu",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Guztiaren aukeraketa bertan behera utzi",
  // "Page {0} of {1}"
  progressText: "{1}-(e)tik {0} orrialde",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1} {0}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0} errigistro {1}-(e)tik",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "Erantzundako galderak {0}/{1}",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Galdera {0}/{1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Ez dago orrialde bistaragarririk edo ez dago galderarik.",
  // "Thank you for completing the survey"
  completingSurvey: "Eskerrik asko galdetegia erantzuteagatik!",
  // "You have already completed this survey."
  completingSurveyBefore: "Gure datuek diote dagoeneko galdetegia erantzun duzula.",
  // "Loading Survey..."
  loadingSurvey: "Galdetegia kargatzen...",
  // "Select..."
  placeholder: "Hautatu...",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "Aukeratu...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Aukeratu...",
  // "value"
  value: "balioa",
  // "Response required."
  requiredError: "Mesedez, galdera erantzun.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Bai hautatu behar duzu jarraitzeko.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Balioa okerra da.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Balioak gako ezezagunak ditu: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Mesedez, gutxienez galdera bat erantzun.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Mesedez, errenkadako galdera guztiak erantzun.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Ilara bakoitzak balio bakarra izan behar du.",
  // "The value should be numeric."
  numericError: "Estimazioa zenbakizkoa izan behar du.",
  // "The value should not be less than {0}"
  minError: "Balioa ez da {0} baino txikiagoa izan behar",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Sartu {0} urratsaren tamainarekin bat datorren balioa.",
  // "The value should not be greater than {0}"
  maxError: "Balioa ez da {0} baino handiagoa izan behar",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Sarrera baliogabea",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Ezin da zenbakirik egin.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Bete balioa beharrezko formatuarekin bat etortzeko.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Mesedez, gutxienez {0} karaktere erabili behar dira.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Mesedez, gehienez {0} karaktere erabili behar dira.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Mesedez, gehienez {0} eta gutxienez {1} karaktere erabili behar dira.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Mesedez, gutxienez {0} errenkada bete.",
  // "Please select at least {0} option(s)."
  minSelectError: "Mesedez, gutxienez {0} aukera hautatu.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Mesedez, {0} aukera baino gehiago ez hautatu.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "El '{0}' debe de ser igual o más de {1} y igual o menos de {2}",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' {1} baino handiagoa edo berdin izan behar da",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' {1} baino txikiago edo berdin izan behar da",
  // "Please enter a valid e-mail address."
  invalidEmail: "Mesedez, baliozko emaila idatz ezazu.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "{0} adierazpenak 'egiazkoa' itzuli beharko luke.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "Eskaerak '{0}' errorea itzuli du. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "La solicitud regresó vacío de data o la propiedad 'trayectoria' no es correcta",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Fitxategiaren tamaina ez da {0} baino handiagoa izan behar.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Byteak, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Igo ditzakezun gehienezko fitxategi kopurua {0} da.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Artxiboak ezin dira kargatu. Gaineratu kontrolatzaile bat 'onUploadFiles' ekitaldirako.",
  // "Response required: enter another value."
  otherRequiredError: "Mesedez, beste estimazioa gehitu.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "'{0}' balioa ez da eskuragarri dauden aukeretako bat.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Zure fitxategia igotzen ari da. Mesedez, segundo batzuk itxaron eta saiatu berriro.",
  // "Loading..."
  loadingFile: "Kargatzen...",
  // "Choose file(s)..."
  chooseFile: "Fitxategia(k) hautatu...",
  // "No file selected"
  noFileChosen: "Ez da inolako fitxategirik hautatu",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Eraman artxibo bat hemen edo egin klik beheko botoian, kargatzeko artxibo bat aukeratzeko.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "¿Erregistroa borratu nahi al duzu?",
  // "This value should be unique."
  keyDuplicationError: "Balio hau bakarra izan behar du.",
  // "Add Column"
  addColumn: "Zutabe bat gehitu",
  // "Add Row"
  addRow: "Errenkada bat gehitu",
  // "Remove"
  removeRow: "Errenkada bat kendu",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Mugitu ilara {0}",
  // "There are no rows."
  noRowsText: "Ez dago errenkadarik.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Fila {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Berria gehitu",
  // "Remove"
  removePanel: "Kendu",
  // [Auto-translated] "Show Details"
  showDetails: "Xehetasunak erakutsi",
  // [Auto-translated] "Hide Details"
  hideDetails: "Xehetasunak ezkutatu",
  // "item"
  choices_Item: "artikulua",
  // [Auto-translated] "Choice option"
  choices_Choice: "Aukeratzeko aukera",
  // "Column"
  matrix_column: "Zutabea",
  // "Row"
  matrix_row: "Errenkada",
  // "text"
  multipletext_itemname: "testua",
  // "The results are being saved on the server..."
  savingData: "Erantzunak zerbitzarian gordetzen ari dira...",
  // "An error occurred and we could not save the results."
  savingDataError: "Erroreren bat gertatu eta erantzunak ez dira zerbitzarian gorde ahal izan.",
  // "The results were saved successfully!"
  savingDataSuccess: "Erantzunak egoki gorde dira!",
  // "Try again"
  saveAgainButton: "Berriro saiatu.",
  // [Auto-translated] "min"
  timerMin: "min",
  // "sec"
  timerSec: "seg",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "{0} erabili duzu orrialde honetan eta orotara {1}.",
  // "You have spent {0} on this page."
  timerSpentPage: "Zuk {0} erabili duzu.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Orotara {0} gastatu duzu.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "{0} gastatu duzu {1}-(e)tik orrialde honetan eta orotara {2} {3}-(e)tik.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "{0} gastatu duzu orrialde honetan {1}-(e)tik.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Zuk orotara {0} gastatu duzu {1}-(e)tik.",
  // "Clear"
  clearCaption: "Hustu",
  // [Auto-translated] "Select"
  selectCaption: "Aukeratu",
  // "Sign here"
  signaturePlaceHolder: "Sinatu hemen",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "Sinadurarik gabe",
  // "Select File"
  chooseFileCaption: "Fitxategia hautatu",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Argazkia hartu",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Egin klik beheko botoian, kamerarekin argazki bat hartzeko.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Arrastatu eta askatu artxibo bat kamerarekin argazki bat kargatzeko edo hartzeko.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Artxiboa ordeztu",
  // "Remove this file"
  removeFileCaption: "Fitxategi hau ezabatu",
  // "Yes"
  booleanCheckedLabel: "Bai",
  // "No"
  booleanUncheckedLabel: "Ez",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Ziur zaude hurrengo fitxategia ezabatu nahi duzula: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Ziur al zaude fitxategi guztiak ezabatu nahi dituzula?",
  // "Question Title"
  questionTitlePatternText: "Galderaren izenburua",
  // "Cancel"
  modalCancelButtonText: "Ezeztatu",
  // "Apply"
  modalApplyButtonText: "Ezarri",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Itxi",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "Idatzi bila...",
  // [Auto-translated] "No data to display"
  emptyMessage: "Ez daturik erakusteko",
  // [Auto-translated] "Loading..."
  loadingPage: "Karga...",
  // [Auto-translated] "Loading..."
  loadingData: "Karga...",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Oraindik ez sarrerarik.\nKlik beheko botoian klik egin sarrera berri bat eransteko.",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "Ez sarrerarik",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Panel berria",
  // [Auto-translated] "More"
  more: "Gehiago",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "Ados",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Aukera guztiak sailkapenerako aukeratzen dira",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Aukerak hemen dituzu sailkatzeko",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "Maila {0}",
  // [Auto-translated] "OK"
  ok: "Ados",
  // [Auto-translated] "Cancel"
  cancel: "Ezeztatu",
  // "Create \"{0}\" item..."
  createCustomItem: "\"{0}\" artikulua sortzea...",
  // [Auto-translated] "Table of contents"
  toc: "Edukien taula",
  // [Auto-translated] "Progress bar"
  progressbar: "Aurrerapen barra",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Orrialde {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Hutsik",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Ez da hutsik",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "Berdinak",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Ez da berdina",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "Dauka",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "Ez du barne",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Edozein",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Ez horietako bat ere",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Denak",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Handiagoa baino",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Gutxiago",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Handiagoa edo berdina",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Txikiagoa edo berdina",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Iragazki guztiak",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Iragazki guztiak: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Iragazkiak",
  // [Auto-translated] "Search"
  filterSearchLabel: "Bilatu",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Bilatu {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} edo {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}, edo {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Gehiago erakutsi",
  // [Auto-translated] "Show Less"
  filterShowLess: "Gutxiago erakutsi",
  // [Auto-translated] "Clear All"
  filterClearAll: "Denak garbitu",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Garbi {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Iragazki Aurrezarpenak",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Gorde gisa...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Gorde",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "Gehitu \"{0}\"...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Iragazki Aurrezarpenak",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "Erakutsi {0} elementuak",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "Erakutsi 1 elementu",
  // [Auto-translated] "Show results"
  filterShowResults: "Emaitzak erakutsi",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Iragazki Aurrezarpen Berria",
  // [Auto-translated] "Preset name"
  filterPresetName: "Aurrez ezarritako izena",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Iragazi beharreko eremuak",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Iragazki adierazpena",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Sartu aurrez ezarritako izen bat.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Izen horrekin aurrezarpen bat dagoeneko existitzen da.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Hautatu gutxienez iragazi nahi duzun eremu bat.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Hautatutako eremu bakoitzerako gutxienez balio bat hautatu.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Sartu adierazpen bat.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "Adierazpena ez da baliozkoa.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Erabili adierazpen bat",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Hautatu Eremuak",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Idatzi adierazpen bat hemen...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Iragazki Aurrezarpena Editatu",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Ezabatu",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Gehitu Berria...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Editatu hautatua...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} Adierazpena",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Editatu...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Bilatu iragazkietan eta aurrezarpenetan",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Ez da ezer aurkitu, saiatu gako-hitz desberdinak",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Sortu iragazki bat AI-rekin",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Editatu aurrezarpena AI-rekin",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "Deskribatu nahi duzun iragazkia...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Iragazkia sortu",
  // [Auto-translated] "Edit"
  filterAiEdit: "Editatu",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Sortzen...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Editatzen...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AI-k ezin izan zuen iragazkirik egin. Saiatu berriro.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AIk ezin izan zuen deskribapen horren iragazkirik egin.",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "hautatzeko",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "Toggle",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "nabigatzeko",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "Jarraitu",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "Aurkezteko",
  // [Auto-translated] "or"
  keyboardHintOrText: "edo",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "Lerro berri baterako",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "hurrengo aukerara",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "Mugitzeko",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "irekitzea",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "Itxiera",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "lodiz",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "etzana idazteko",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "azpimarratzeko.",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Formatua",
  // [Auto-translated] "Bold"
  richTextBold: "Ausarta",
  // [Auto-translated] "Italic"
  richTextItalic: "Etzana",
  // [Auto-translated] "Underline"
  richTextUnderline: "Azpimarratu",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Marratzea",
  // [Auto-translated] "Link"
  richTextLink: "Esteka",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Zerrenda puntuduna",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Zerrenda zenbakitua",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Formatu garbia",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Estekaren izenburua",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Esteka kendu",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Kopiatu esteka",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Esteka editatu",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// edo mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "Sartu http://, https:// edo mailto hitzekin hasten den esteka bat:"
};

setupLocale({ localeCode: "eu", strings: basqueSurveyStrings, nativeName: "euskara", englishName: "Basque" });