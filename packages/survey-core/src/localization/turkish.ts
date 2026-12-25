import { setupLocale } from "survey-core";

export var turkishSurveyStrings = {
  // "Previous"
  pagePrevText: "Önceki",
  // "Next"
  pageNextText: "Sonraki",
  // [Auto-translated] "First"
  pageFirstText: "İlk",
  // [Auto-translated] "Last"
  pageLastText: "Son",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "Sayfa Seç",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "Sıralayın {0}",
  // [Auto-translated] "High - Low"
  sortHighLowText: "Yüksek - Düşük",
  // [Auto-translated] "Low - High"
  sortLowHighText: "Düşük - Yüksek",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "Alfabe, A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "Alfabe, Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "En yeni ilk",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "İlk en yaşlı",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "Sıralanmış {0}",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}, sonra {1}",
  // [Auto-translated] "Sort by"
  sortByText: "Sıralayın",
  // [Auto-translated] "Default"
  sortDefaultText: "Varsayılan",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "Sıralama alanı",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "Sıralama sırası",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "Sıralama seviyesi ekleyin",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "Sıralama seviyesini kaldır {0}",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "Alanı {0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "Sıralama sırası {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "Tüm sıralama seviyelerini göster",
  // [Auto-translated] "Add New"
  sortAddNewText: "Yeni Ekle",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "Taşınma sıralaması seviyesi {0}",
  // "Complete"
  completeText: "Tamamla",
  // "Preview"
  previewText: "Önizleme",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "Önizleme",
  // "Edit"
  editText: "Düzenle",
  // "Start"
  startSurveyText: "Başlat",
  // [Auto-translated] "Please leave a comment"
  commentText: "Lütfen bir yorum bırakın",
  // "Other (describe)"
  otherItemText: "Diğer (açıklayınız)",
  // "None"
  noneItemText: "Hiçbiri",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "Cevap vermeyi reddet",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "Bilmiyorum",
  // "Select All"
  selectAllItemText: "Tümünü Seç",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "Tümünün seçimini kaldır",
  // "Page {0} of {1}"
  progressText: "Sayfa {0}/{1}",
  // "{0} of {1}"
  indexText: "{0}/{1}",
  // "{0} of {1}"
  panelDynamicProgressText: "{0}/{1}",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1} soru yanıtlandı",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "Soru {0} / {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "Ankette görüntülenecek sayfa ya da soru mevcut değil.",
  // "Thank you for completing the survey"
  completingSurvey: "Anketi tamamladığınız için teşekkür ederiz",
  // "You have already completed this survey."
  completingSurveyBefore: "Kayıtlarımız bu anketi zaten tamamladığınızı gösteriyor.",
  // "Loading Survey..."
  loadingSurvey: "Anket Yükleniyor...",
  // "Select..."
  placeholder: "Seçiniz...",
  // "Select..."
  ratingOptionsCaption: "Seçiniz...",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "Seçmek...",
  // "value"
  value: "değer",
  // "Response required."
  requiredError: "Lütfen soruya cevap verin.",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "Devam etmek için Evet'i seçmeniz gerekir.",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "Değer yanlış.",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "Değer bilinmeyen anahtarlar içerir: {0}.",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "Lütfen en az bir soruyu yanıtlayın.",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "Lütfen tüm satırlardaki soruları cevaplayın.",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "Her satırın benzersiz bir değeri olmalıdır.",
  // "The value should be numeric."
  numericError: "Değer sayısal olmalıdır.",
  // "The value should not be less than {0}"
  minError: "Değer {0}'den küçük olmamalıdır",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "Lütfen {0} adım boyutuyla eşleşen bir değer girin.",
  // "The value should not be greater than {0}"
  maxError: "Değer {0}'dan büyük olmamalıdır",
  // [Auto-translated] "Invalid input"
  invalidInputError: "Geçersiz girdi",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "Numaralara izin verilmez.",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "Lütfen gerekli formata uygun değeri tamamlayın.",
  // "Please enter at least {0} character(s)."
  textMinLength: "Lütfen en az {0} karakter girin.",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "Lütfen en fazla {0} karakter girin.",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "Lütfen {0}’den fazla ve {1}’den az karakter girin.",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "Lütfen en az {0} satırı doldurun.",
  // "Please select at least {0} option(s)."
  minSelectError: "Lütfen en az {0} seçeneği seçin.",
  // "Please select no more than {0} option(s)."
  maxSelectError: "Lütfen en fazla {0} seçeneği seçin.",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}', {1}'e eşit veya daha büyük ve {2}'ye eşit veya daha küçük olmalıdır",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' değeri {1} değerine eşit veya büyük olmalıdır",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' değeri {1} değerine eşit ya da küçük olmalıdır.",
  // "Please enter a valid e-mail address."
  invalidEmail: "Lütfen geçerli bir e-posta adresi girin.",
  // "The expression: {0} should return 'true'."
  invalidExpression: "İfade: {0} 'true' döndürmelidir.",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "İstek '{0}' hatasını döndürdü. {1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "İstek boş veri döndürdü veya 'path' özelliği yanlış",
  // "The file size should not exceed {0}."
  exceedMaxSize: "Dosya boyutu {0} değerini geçemez.",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "Baytlar, KB, MB, GB, TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "Yükleyebileceğiniz maksimum dosya sayısı {0}.",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "Dosyalar yüklenemiyor. Lütfen 'onUploadFiles' olayı için bir işleyici ekleyin.",
  // "Response required: enter another value."
  otherRequiredError: "Lütfen diğer değerleri girin.",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "'{0}' değeri mevcut seçeneklerden biri değildir.",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "Dosyanız yükleniyor. Lütfen birkaç saniye bekleyin ve tekrar deneyin.",
  // "Loading..."
  loadingFile: "Yükleniyor...",
  // "Choose file(s)..."
  chooseFile: "Dosyaları seçin...",
  // "No file selected"
  noFileChosen: "Dosya seçili değil",
  // "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "Buraya bir dosya bırakın veya dosyayı yüklemek için aşağıdaki düğmeyi tıklayın.",
  // "Are you sure you want to delete this record?"
  confirmDelete: "Kaydı silmek istiyor musunuz?",
  // "This value should be unique."
  keyDuplicationError: "Bu değer benzersiz olmalıdır.",
  // "Add Column"
  addColumn: "Sütun Ekle",
  // "Add Row"
  addRow: "Satır Ekle",
  // "Remove"
  removeRow: "Kaldır",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "Sıra {0}",
  // "There are no rows."
  noRowsText: "Satır yok.",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "Satır {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "Yeni ekle",
  // "Remove"
  removePanel: "Kaldır",
  // [Auto-translated] "Show Details"
  showDetails: "Detayları göster",
  // [Auto-translated] "Hide Details"
  hideDetails: "Detayları Gizle",
  // "item"
  choices_Item: "öğe",
  // [Auto-translated] "Choice option"
  choices_Choice: "Seçim seçeneği",
  // "Column"
  matrix_column: "Sütun",
  // "Row"
  matrix_row: "Satır",
  // "text"
  multipletext_itemname: "metin",
  // "The results are being saved on the server..."
  savingData: "Sonuçlar sunucuya kaydediliyor...",
  // "An error occurred and we could not save the results."
  savingDataError: "Bir hata oluştu ve sonuçlar kaydedilemedi.",
  // "The results were saved successfully!"
  savingDataSuccess: "Sonuçlar başarıyla kaydedildi!",
  // "Try again"
  saveAgainButton: "Tekrar deneyin",
  // "min"
  timerMin: "dakika",
  // "sec"
  timerSec: "saniye",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "Bu sayfada {0} ve toplamda {1} harcadınız.",
  // "You have spent {0} on this page."
  timerSpentPage: "Bu sayfaya {0} harcadınız.",
  // "You have spent {0} in total."
  timerSpentSurvey: "Toplamda {0} harcadınız.",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "Bu sayfaya {0}/{1} ve toplamda {2}/{3} harcadınız.",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "Bu sayfaya {0}/{1} harcadınız.",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "Toplamda {0}/{1} harcadınız.",
  // "Clear"
  clearCaption: "Temizle",
  // [Auto-translated] "Select"
  selectCaption: "Seçmek",
  // "Sign here"
  signaturePlaceHolder: "Burayı imzalayın",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "İmza yok",
  // "Select File"
  chooseFileCaption: "Dosya seçin",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "Fotoğraf Çekin",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "Kamerayı kullanarak fotoğraf çekmek için aşağıdaki düğmeyi tıklayın.",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "Kamerayı kullanarak fotoğraf yüklemek veya fotoğraf çekmek için bir dosyayı sürükleyip bırakın veya seçin.",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "Dosyayı değiştir",
  // "Remove this file"
  removeFileCaption: "Bu dosyayı kaldır",
  // "Yes"
  booleanCheckedLabel: "Evet",
  // "No"
  booleanUncheckedLabel: "Hayır",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "Bu dosyayı kaldırmak istediğinizden emin misiniz: {0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "Tüm dosyaları kaldırmak istediğinizden emin misiniz?",
  // "Question Title"
  questionTitlePatternText: "Soru Başlığı",
  // "Cancel"
  modalCancelButtonText: "İptal",
  // "Apply"
  modalApplyButtonText: "Uygula",
  // [Auto-translated] "Close"
  popupCloseButtonText: "Kapat",
  // "Type to search..."
  filterStringPlaceholder: "Aramak için yazın...",
  // "No data to display"
  emptyMessage: "Görüntülenecek veri yok",
  // [Auto-translated] "Loading..."
  loadingPage: "Yükleme...",
  // [Auto-translated] "Loading..."
  loadingData: "Yükleme...",
  // "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "Henüz giriş yok.\nYeni bir giriş eklemek için aşağıdaki düğmeyi tıklayın.",
  // "No entries"
  noEntriesReadonlyText: "Giriş yok.",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "Yeni Panel",
  // "More"
  more: "Daha fazla",
  // "OK"
  tagboxDoneButtonCaption: "TAMAM",
  // "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "Tüm seçenekler sıralanmıştır",
  // "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "Seçimleri sıralamak için buraya sürükleyip bırakın",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "{0} için rütbe",
  // [Auto-translated] "OK"
  ok: "TAMAM",
  // [Auto-translated] "Cancel"
  cancel: "İptal",
  // "Create \"{0}\" item..."
  createCustomItem: "\"{0}\" öğesi oluştur...",
  // [Auto-translated] "Table of contents"
  toc: "İçindekiler",
  // [Auto-translated] "Progress bar"
  progressbar: "İlerleme çubuğu",
  // [Auto-translated] "Page {0}"
  progressbarPage: "Sayfa {0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "Boş",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "Boş değil",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "eşit",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "Eşit değildir",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "İçeriği",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "İçerisin",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "Herhangi biri",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "Hiçbiri",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "Hepsi",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "Büyüktür",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "Altından daha az",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "Büyük veya eşit",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "Küçük veya eşit",
  // [Auto-translated] "All Filters"
  filterAllFilters: "Tüm Filtreler",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "Tüm Filtreler: {0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "Filtreler",
  // [Auto-translated] "Search"
  filterSearchLabel: "Ara",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "Ara {0}",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0} veya {1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0} ya da {1}",
  // [Auto-translated] "Show More"
  filterShowMore: "Daha Fazla Göster",
  // [Auto-translated] "Show Less"
  filterShowLess: "Daha Az Göster",
  // [Auto-translated] "Clear All"
  filterClearAll: "Tümünü Temizle",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "Temiz {0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "Filtre Ön Ayarları",
  // [Auto-translated] "Save as..."
  filterSaveAs: "Kaydet...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "Kaydet",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "\"{0}\" ekle...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "Filtre Ön Ayarları",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0} öğeleri göster",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "1 öğeyi göster",
  // [Auto-translated] "Show results"
  filterShowResults: "Sonuçları göster",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "Yeni Filtre Ön Ayarı",
  // [Auto-translated] "Preset name"
  filterPresetName: "Ön ayar adı",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "Filtrelenecek alanlar",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "Filtre ifadesi",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "Bir ön ayar adı girin.",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "Bu isimde bir ön ayar zaten mevcut.",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "Filtrelemek için en az bir alan seçin.",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "Her seçili alan için en az bir değer seçin.",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "Bir ifade girin.",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "İfade geçerli değil.",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "Bir ifade kullanın",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "Alanları Seç",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "Buraya bir ifade yazın...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "Filtre Ön Ayarını Düzenle",
  // [Auto-translated] "Delete"
  filterDeletePreset: "Sil",
  // [Auto-translated] "Add New..."
  filterAddPreset: "Yeni ekle...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "Seçilenleri düzenle...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0} İfadesi",
  // [Auto-translated] "Edit..."
  filterEditExpression: "Düzenleme...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "Filtrelerde ve ön ayarlarda arama",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "Hiçbir şey bulunamadı, farklı anahtar kelimeler deneyin",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "Yapay zeka ile filtre oluşturun",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "Yapay zeka ile ön ayarı düzenleyin",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "İstediğiniz filtreyi tanımlayın...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "Filtre Oluştur",
  // [Auto-translated] "Edit"
  filterAiEdit: "Düzenle",
  // [Auto-translated] "Generating..."
  filterAiCreating: "Üretiyor...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "Düzenleme...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "Yapay zeka filtre oluşturamadı. Tekrar dene.",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "Yapay zeka bu tanımı filtreleyemedi.",
  // "d" - a day placeholder symbol in a datetime input mask
  maskPlaceholderDay: "g",
  // "m" - a month placeholder symbol in a datetime input mask
  maskPlaceholderMonth: "a",
  // "y" - a year placeholder symbol in a datetime input mask
  maskPlaceholderYear: "y",
  // "h" - a 12-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour12: "s",
  // "H" - a 24-hour placeholder symbol in a datetime input mask
  maskPlaceholderHour24: "S",
  // "M" - a minute placeholder symbol in a datetime input mask
  maskPlaceholderMinute: "d",
  // "s" - a second placeholder symbol in a datetime input mask
  maskPlaceholderSecond: "s",
  // "t" - a lowercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerLower: "t",
  // "T" - an uppercase AM/PM marker placeholder symbol in a datetime input mask
  maskPlaceholderTimeMarkerUpper: "T",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "seçmek",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "Açmak",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "Navigasyon",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "devam etmek",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "teslim olmak",
  // [Auto-translated] "or"
  keyboardHintOrText: "veya",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "yeni bir hat için",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "Sonraki seçeneğe",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "hareket etmek",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "açmak",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "kapanmak",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "kalın için",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "italik için",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "altını çizmek için",
  // [Auto-translated] "Formatting"
  richTextToolbar: "Biçimlendirme",
  // [Auto-translated] "Bold"
  richTextBold: "Kalın",
  // [Auto-translated] "Italic"
  richTextItalic: "italik",
  // [Auto-translated] "Underline"
  richTextUnderline: "Altını çizmek",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "Üstü çizilme",
  // [Auto-translated] "Link"
  richTextLink: "Bağlantı",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "Madde işaretli liste",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "Numaralı liste",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "Biçimlendirmeyi temizle",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "Bağlantı başlığı",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "Bağlantıyı kaldır",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "Bağlantıyı kopyala",
  // [Auto-translated] "Edit link"
  richTextEditLink: "Bağlantıyı düzenle",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://, https:// veya mailto:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "http://, https:// veya mailto ile başlayan bir bağlantı girin:"
};

setupLocale({ localeCode: "tr", strings: turkishSurveyStrings, nativeName: "türkçe", englishName: "Turkish" });