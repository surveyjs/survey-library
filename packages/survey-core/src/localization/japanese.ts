import { setupLocale } from "survey-core";

export var japaneseSurveyStrings = {
  // "Previous"
  pagePrevText: "前へ",
  // "Next"
  pageNextText: "次へ",
  // [Auto-translated] "First"
  pageFirstText: "まず",
  // [Auto-translated] "Last"
  pageLastText: "ラスト",
  // [Auto-translated] "of {0}"
  pagerTotalText: "{0}",
  // [Auto-translated] "Select Page"
  pagerSelectPageTitle: "セレクトページ",
  // [Auto-translated] "Sort by {0}"
  sortByColumnText: "{0}で並べ替え",
  // [Auto-translated] "High - Low"
  sortHighLowText: "ハイ - ロー",
  // [Auto-translated] "Low - High"
  sortLowHighText: "低 - 高",
  // [Auto-translated] "Alphabet, A - Z"
  sortAZText: "アルファベット、A - Z",
  // [Auto-translated] "Alphabet, Z - A"
  sortZAText: "アルファベット、Z - A",
  // [Auto-translated] "Newest first"
  sortNewestFirstText: "最新から",
  // [Auto-translated] "Oldest first"
  sortOldestFirstText: "最年長の先",
  // [Auto-translated] "Sorted by {0}"
  sortOrderText: "{0}順に並べ替え",
  // [Auto-translated] "{0} ({1})"
  sortOrderLevelText: "{0} ({1})",
  // [Auto-translated] "{0}, then by {1}"
  sortOrderNextText: "{0}、そして{1}",
  // [Auto-translated] "Sort by"
  sortByText: "並べ替え",
  // [Auto-translated] "Default"
  sortDefaultText: "デフォルト",
  // [Auto-translated] "Sort field"
  sortFieldAriaLabel: "ソートフィールド",
  // [Auto-translated] "Sort order"
  sortDirectionAriaLabel: "ソート順",
  // [Auto-translated] "Add sort level"
  sortAddLevelText: "ソートレベルを追加",
  // [Auto-translated] "Remove sort level {0}"
  sortRemoveLevelText: "ソートレベル{0}を削除してください",
  // [Auto-translated] "Sort field {0}"
  sortLevelFieldAriaLabel: "ソートフィールド{0}",
  // [Auto-translated] "Sort order {0}"
  sortLevelDirectionAriaLabel: "並べ替え順 {0}",
  // [Auto-translated] "Show all sort levels"
  sortMoreAriaLabel: "あらゆるレベルの表示",
  // [Auto-translated] "Add New"
  sortAddNewText: "新しい追加",
  // [Auto-translated] "Move sort level {0}"
  sortMoveLevelAriaLabel: "移動ソートレベル{0}",
  // "Complete"
  completeText: "完了",
  // "Preview"
  previewText: "プレビュー",
  // [Auto-translated] "Preview"
  previewNavigationTitle: "プレビュー",
  // "Edit"
  editText: "編集",
  // "Start"
  startSurveyText: "スタート",
  // [Auto-translated] "Please leave a comment"
  commentText: "コメントを残してください",
  // "Other (describe)"
  otherItemText: "その他（説明）",
  // "None"
  noneItemText: "なし",
  // [Auto-translated] "Refuse to answer"
  refuseItemText: "回答を拒否する",
  // [Auto-translated] "Don't know"
  dontKnowItemText: "わからない",
  // "Select All"
  selectAllItemText: "すべて選択",
  // [Auto-translated] "Deselect all"
  deselectAllItemText: "すべて選択解除",
  // "Page {0} of {1}"
  progressText: "ページ{0}/{1}",
  // [Auto-translated] "{0} of {1}"
  indexText: "{1}の{0}",
  // "{0} of {1}"
  panelDynamicProgressText: "{1}の{0}を記録する",
  // [Auto-translated] "Panel {panelIndex}"
  panelDynamicTabTextFormat: "Panel {panelIndex}",
  // "Answered {0}/{1} questions"
  questionsProgressText: "{0}/{1}問回答済",
  // [Auto-translated] "Question {0} of {1}"
  questionPositionProgressText: "質問 {0} / {1}",
  // "The survey doesn't contain any visible elements."
  emptySurvey: "アンケートに表示可能な要素がありません。",
  // "Thank you for completing the survey"
  completingSurvey: "アンケートにご協力いただき、ありがとうございます。",
  // "You have already completed this survey."
  completingSurveyBefore: "このアンケートはすでに回答済みです。",
  // "Loading Survey..."
  loadingSurvey: "アンケートを読み込んでいます...",
  // "Select..."
  placeholder: "選択",
  // [Auto-translated] "Select..."
  ratingOptionsCaption: "選択。。。",
  // [Auto-translated] "Select..."
  buttongroupOptionsCaption: "選ぶ。。。",
  // "value"
  value: "値",
  // "Response required."
  requiredError: "回答が必要です",
  // [Auto-translated] "You must select Yes to continue."
  requireTrueError: "続行するには「はい」を選択しなければなりません。",
  // [Auto-translated] "The value is incorrect."
  incorrectValueError: "値が誤っています。",
  // [Auto-translated] "The value contains unknown keys: {0}."
  incorrectValueUnknownKeysError: "この値には未知の鍵が含まれています:{0}。",
  // "Response required: answer at least one question."
  requiredErrorInPanel: "回答が必要です：少なくとも1つの質問に答えてください。",
  // "Response required: answer questions in all rows."
  requiredInAllRowsError: "回答が必要です：すべての行の質問に答えてください。",
  // [Auto-translated] "Each row must have a unique value."
  eachRowUniqueError: "各行に一意の値を入力してください。",
  // "The value should be numeric."
  numericError: "数字でご記入下さい",
  // [Auto-translated] "The value should not be less than {0}"
  minError: "値は {0} 以上である必要があります",
  // [Auto-translated] "Please enter a value that matches the step size of {0}."
  stepError: "{0}のステップサイズに一致する値を入力してください。",
  // [Auto-translated] "The value should not be greater than {0}"
  maxError: "値は {0} 以下である必要があります",
  // [Auto-translated] "Invalid input"
  invalidInputError: "無効な入力",
  // [Auto-translated] "Numbers are not allowed."
  textNoDigitsAllow: "数字は使用できません。",
  // [Auto-translated] "Please complete the value to match the required format."
  incompletePatternError: "必要なフォーマットに合うように値を記入してください。",
  // "Please enter at least {0} character(s)."
  textMinLength: "少なくとも {0} 文字を入力してください。",
  // "Please enter no more than {0} character(s)."
  textMaxLength: "{0} 文字以内で入力してください。",
  // "Please enter at least {0} and no more than {1} characters."
  textMinMaxLength: "{0} 文字以上 {1} 文字以内で入力してください。",
  // "Please fill in at least {0} row(s)."
  minRowCountError: "少なくとも {0} 行を入力してください。",
  // "Please select at least {0} option(s)."
  minSelectError: "少なくとも {0} 個のオプションを選択してください。",
  // "Please select no more than {0} option(s)."
  maxSelectError: "{0} 個以下の選択肢を選択してください。",
  // "The '{0}' should be at least {1} and at most {2}"
  numericMinMax: "'{0}' は {1} 以上 {2} 以下である必要があります",
  // "The '{0}' should be at least {1}"
  numericMin: "'{0}' は {1} 以上である必要があります",
  // "The '{0}' should be at most {1}"
  numericMax: "'{0}' は {1} 以下である必要があります",
  // "Please enter a valid e-mail address."
  invalidEmail: "有効なメールアドレスを入力してください。",
  // "The expression: {0} should return 'true'."
  invalidExpression: "式: {0} は 'true' を返す必要があります。",
  // "The request returned error '{0}'. {1}"
  urlRequestError: "リクエストはエラー '{0}' を返しました。{1}",
  // "The request returned empty data or the 'path' property is incorrect"
  urlGetChoicesError: "リクエストが空のデータを返したか、'path' プロパティが正しくありません。",
  // "The file size should not exceed {0}."
  exceedMaxSize: "ファイルのサイズは{0}を超えてはいけません",
  // [Auto-translated] "Bytes, KB, MB, GB, TB"
  fileSizeUnits: "バイト数、KB、MB、GB、TB",
  // [Auto-translated] "The maximum number of files you can upload is {0}."
  exceedMaxFiles: "アップロードできるファイルの最大数は{0}です。",
  // [Auto-translated] "Files cannot be uploaded. Please add a handler for the 'onUploadFiles' event."
  noUploadFilesHandler: "ファイルはアップロードできません。「onUploadFiles」イベントのハンドラーを追加してください。",
  // "Response required: enter another value."
  otherRequiredError: "回答が必要です：他の値を入力してください。",
  // [Auto-translated] "The value '{0}' is not one of the available choices."
  variableValueNotInChoices: "「{0}」という値は選択肢の一つではありません。",
  // "Your file is uploading. Please wait several seconds and try again."
  uploadingFile: "ファイルをアップロード中です。しばらくしてから再度お試し下さい",
  // "Loading..."
  loadingFile: "読み込み中",
  // "Choose file(s)..."
  chooseFile: "ファイルを選択",
  // "No file selected"
  noFileChosen: "選択されたファイルはありません",
  // [Auto-translated] "Drag and drop a file here or click the button below to select a file to upload."
  filePlaceholder: "ここにファイルをドラッグアンドドロップするか、下のボタンをクリックしてアップロードするファイルを選択します。",
  // "Are you sure you want to delete this record?"
  confirmDelete: "レコードを削除しますか？",
  // "This value should be unique."
  keyDuplicationError: "この値は一意でなければなりません。",
  // "Add Column"
  addColumn: "列の追加",
  // "Add Row"
  addRow: "追加行",
  // "Remove"
  removeRow: "削除",
  // [Auto-translated] "Move row {0}"
  moveRowAriaLabel: "{0}列を移動してください",
  // [Auto-translated] "There are no rows."
  noRowsText: "行がありません。",
  // [Auto-translated] "Row {rowIndex}"
  rowIndexTemplateTitle: "行 {rowIndex}",
  // [Auto-translated] "{rowTitle}"
  rowNameTemplateTitle: "{rowTitle}",
  // "Add new"
  addPanel: "新規追加",
  // "Remove"
  removePanel: "削除",
  // [Auto-translated] "Show Details"
  showDetails: "詳細を表示",
  // [Auto-translated] "Hide Details"
  hideDetails: "詳細を非表示",
  // "item"
  choices_Item: "項目",
  // [Auto-translated] "Choice option"
  choices_Choice: "選択オプション",
  // "Column"
  matrix_column: "列",
  // "Row"
  matrix_row: "行",
  // [Auto-translated] "text"
  multipletext_itemname: "テキスト",
  // "The results are being saved on the server..."
  savingData: "結果を保存中...。",
  // "An error occurred and we could not save the results."
  savingDataError: "エラーが発生し、結果を保存できませんでした。",
  // "The results were saved successfully!"
  savingDataSuccess: "結果が正常に保存されました",
  // "Try again"
  saveAgainButton: "もう一度試してみてください。",
  // "min"
  timerMin: "僅少",
  // "sec"
  timerSec: "セック",
  // "You have spent {0} on this page and {1} in total."
  timerSpentAll: "あなたはこのページに{0}を費やし、合計で{1}を費やしました。",
  // "You have spent {0} on this page."
  timerSpentPage: "あなたはこのページに{0}を費やしました。",
  // "You have spent {0} in total."
  timerSpentSurvey: "合計で{0}を使ったことになります。",
  // "You have spent {0} of {1} on this page and {2} of {3} in total."
  timerLimitAll: "このページに{1}のうち{0}を費やし、{3}のうち{2}を合計で費やしました。",
  // "You have spent {0} of {1} on this page."
  timerLimitPage: "このページで{1}の{0}を使ったことがあります。",
  // "You have spent {0} of {1} in total."
  timerLimitSurvey: "合計で{1}の{0}を使ったことがあります。",
  // "Clear"
  clearCaption: "空白",
  // [Auto-translated] "Select"
  selectCaption: "選ぶ",
  // [Auto-translated] "Sign here"
  signaturePlaceHolder: "ここに署名",
  // [Auto-translated] "No signature"
  signaturePlaceHolderReadOnly: "署名なし",
  // "Select File"
  chooseFileCaption: "ファイルを選択",
  // [Auto-translated] "Take Photo"
  takePhotoCaption: "写真を撮る",
  // [Auto-translated] "Click the button below to take a photo using the camera."
  photoPlaceholder: "下のボタンをクリックしてカメラで写真を撮影してください。",
  // [Auto-translated] "Drag and drop or select a file to upload or take a photo using the camera."
  fileOrPhotoPlaceholder: "ファイルをドラッグ＆ドロップまたは選択してアップロードするか、カメラで写真を撮影してください。",
  // [Auto-translated] "Replace file"
  replaceFileCaption: "ファイルを置換",
  // "Remove this file"
  removeFileCaption: "このファイルを削除",
  // "Yes"
  booleanCheckedLabel: "はい",
  // "No"
  booleanUncheckedLabel: "いいえ",
  // "Are you sure that you want to remove this file: {0}?"
  confirmRemoveFile: "このファイルを削除してもよろしいですか？{0}?",
  // "Are you sure that you want to remove all files?"
  confirmRemoveAllFiles: "すべてのファイルを削除してもよろしいですか？",
  // "Question Title"
  questionTitlePatternText: "質問のタイトル",
  // [Auto-translated] "Cancel"
  modalCancelButtonText: "キャンセル",
  // [Auto-translated] "Apply"
  modalApplyButtonText: "申し込む",
  // [Auto-translated] "Close"
  popupCloseButtonText: "閉じる",
  // [Auto-translated] "Type to search..."
  filterStringPlaceholder: "検索するタイプ...",
  // [Auto-translated] "No data to display"
  emptyMessage: "表示するデータがありません",
  // [Auto-translated] "Loading..."
  loadingPage: "積載。。。",
  // [Auto-translated] "Loading..."
  loadingData: "積載。。。",
  // [Auto-translated] "No entries yet.\nClick the button below to add a new entry."
  noEntriesText: "まだエントリーはありません。\n下のボタンをクリックして、新しいエントリを追加します。",
  // [Auto-translated] "No entries"
  noEntriesReadonlyText: "エントリなし",
  // [Auto-translated] "New Panel"
  tabTitlePlaceholder: "新しいパネル",
  // [Auto-translated] "More"
  more: "続きを見る",
  // [Auto-translated] "OK"
  tagboxDoneButtonCaption: "わかりました",
  // [Auto-translated] "All choices are selected for ranking"
  selectToRankEmptyRankedAreaText: "すべての選択肢がランキング用に選択されます",
  // [Auto-translated] "Drag choices here to rank them"
  selectToRankEmptyUnrankedAreaText: "選択肢をここにドラッグしてランク付けします",
  // [Auto-translated] "Rank for {0}"
  rankDropdownAriaLabel: "{0}のランク",
  // [Auto-translated] "OK"
  ok: "わかりました",
  // [Auto-translated] "Cancel"
  cancel: "キャンセル",
  // "Create \"{0}\" item..."
  createCustomItem: "「{0}」アイテムを作成...",
  // [Auto-translated] "Table of contents"
  toc: "目次",
  // [Auto-translated] "Progress bar"
  progressbar: "進行状況バー",
  // [Auto-translated] "Page {0}"
  progressbarPage: "ページ{0}",
  // [Auto-translated] "Empty"
  conditionOperatorEmpty: "空っぽ",
  // [Auto-translated] "Not empty"
  conditionOperatorNotempty: "空っぽじゃない",
  // [Auto-translated] "Equals"
  conditionOperatorEqual: "対等者",
  // [Auto-translated] "Does not equal"
  conditionOperatorNotequal: "等しくありません",
  // [Auto-translated] "Contains"
  conditionOperatorContains: "含まれる",
  // [Auto-translated] "Does not contain"
  conditionOperatorNotcontains: "含まれない",
  // [Auto-translated] "Any of"
  conditionOperatorAnyof: "いずれか",
  // [Auto-translated] "None of"
  conditionOperatorNoneof: "どれもありません",
  // [Auto-translated] "All of"
  conditionOperatorAllof: "すべて",
  // [Auto-translated] "Greater than"
  conditionOperatorGreater: "より大きい",
  // [Auto-translated] "Less than"
  conditionOperatorLess: "以下",
  // [Auto-translated] "Greater than or equal to"
  conditionOperatorGreaterorequal: "以下以上",
  // [Auto-translated] "Less than or equal to"
  conditionOperatorLessorequal: "以下",
  // [Auto-translated] "All Filters"
  filterAllFilters: "すべてのフィルター",
  // [Auto-translated] "All Filters: {0}"
  filterAllFiltersCount: "すべてのフィルター:{0}",
  // [Auto-translated] "Filters"
  filterDialogTitle: "フィルター",
  // [Auto-translated] "Search"
  filterSearchLabel: "検索",
  // [Auto-translated] "Search by {0}"
  filterSearchPlaceholder: "{0}で検索",
  // [Auto-translated] "{0} or {1}"
  filterSearchFieldsOr: "{0}か{1}",
  // [Auto-translated] "{0}, or {1}"
  filterSearchFieldsOrLast: "{0}、あるいは{1}",
  // [Auto-translated] "Show More"
  filterShowMore: "もっと見る",
  // [Auto-translated] "Show Less"
  filterShowLess: "表示を減らす",
  // [Auto-translated] "Clear All"
  filterClearAll: "すべてクリア",
  // [Auto-translated] "Clear {0}"
  filterClearChip: "クリア{0}",
  // [Auto-translated] "Filter Presets"
  filterPreset: "フィルタープリセット",
  // [Auto-translated] "Save as..."
  filterSaveAs: "名前を付けて保存...",
  // [Auto-translated] "Save"
  filterSaveAsSave: "保存",
  // [Auto-translated] "Add \"{0}\"..."
  filterAddCustomValue: "「{0}」を加えて...",
  // [Auto-translated] "Filter Presets"
  filterPresetsTitle: "フィルタープリセット",
  // [Auto-translated] "Show {0} items"
  filterShowResultsCount: "{0}アイテムを表示",
  // [Auto-translated] "Show 1 item"
  filterShowOneResult: "商品1件を表示",
  // [Auto-translated] "Show results"
  filterShowResults: "結果を表示",
  // [Auto-translated] "New Filter Preset"
  filterAddPresetTitle: "新しいフィルタープリセット",
  // [Auto-translated] "Preset name"
  filterPresetName: "プリセット名",
  // [Auto-translated] "Fields to filter by"
  filterPresetFieldsLabel: "フィルター対象のフィールド",
  // [Auto-translated] "Filter expression"
  filterPresetExpressionLabel: "フィルター式",
  // [Auto-translated] "Enter a preset name."
  filterPresetNameRequired: "プリセット名を入力します。",
  // [Auto-translated] "A preset with this name already exists."
  filterPresetTitleExists: "この名前のプリセットはすでに存在します。",
  // [Auto-translated] "Select at least one field to filter by."
  filterPresetNoConditions: "フィルター対象のフィールドを少なくとも1つ選択してください。",
  // [Auto-translated] "Select at least one value for each selected field."
  filterPresetNoFieldValues: "選択した各フィールドに対して少なくとも1つの値を選択してください。",
  // [Auto-translated] "Enter an expression."
  filterPresetNoExpression: "式を入力してください。",
  // [Auto-translated] "The expression is not valid."
  filterPresetInvalidExpression: "この式は有効ではありません。",
  // [Auto-translated] "Use an Expression"
  filterEditAsText: "式を使用する",
  // [Auto-translated] "Select Fields"
  filterEditAsFields: "フィールドを選択",
  // [Auto-translated] "Type an expression here..."
  filterExpressionPlaceholder: "ここに式を入力してください...",
  // [Auto-translated] "Edit Filter Preset"
  filterEditPreset: "フィルタープリセットを編集",
  // [Auto-translated] "Delete"
  filterDeletePreset: "削除",
  // [Auto-translated] "Add New..."
  filterAddPreset: "新規追加...",
  // [Auto-translated] "Edit Selected..."
  filterEditSelected: "選択済み編集...",
  // [Auto-translated] "{0} Expression"
  filterPresetExpression: "{0}表現",
  // [Auto-translated] "Edit..."
  filterEditExpression: "編集...",
  // [Auto-translated] "Search in filters and presets"
  filterSearchInFilters: "フィルターとプリセットで検索",
  // [Auto-translated] "Nothing found, try different keywords"
  filterNothingFound: "何も見つからない。別のキーワードを試してみてください。",
  // [Auto-translated] "Generate a filter with AI"
  filterAiPromptNew: "AIでフィルターを生成する",
  // [Auto-translated] "Edit preset with AI"
  filterAiPromptEdit: "AIでプリセットを編集",
  // [Auto-translated] "Describe the filter you want..."
  filterAiPromptPlaceholder: "欲しいフィルターを説明してください...",
  // [Auto-translated] "Generate Filter"
  filterAiCreate: "フィルター生成",
  // [Auto-translated] "Edit"
  filterAiEdit: "編集",
  // [Auto-translated] "Generating..."
  filterAiCreating: "生成中...",
  // [Auto-translated] "Editing..."
  filterAiEditing: "編集中...",
  // [Auto-translated] "AI could not make a filter. Try again."
  filterAiError: "AIはフィルターを作れませんでした。もう一度試してください。",
  // [Auto-translated] "AI could not make a filter of this description."
  filterAiEmpty: "AIはこの説明のフィルターを作ることができませんでした。",
  // [Auto-translated] "to select"
  keyboardHintSelectText: "選ぶために",
  // [Auto-translated] "to toggle"
  keyboardHintToggleText: "切り替える",
  // [Auto-translated] "to navigate"
  keyboardHintNavigateText: "ナビゲートするために",
  // [Auto-translated] "to continue"
  keyboardHintContinueText: "続けるために",
  // [Auto-translated] "to submit"
  keyboardHintSubmitText: "服従するために",
  // [Auto-translated] "or"
  keyboardHintOrText: "または",
  // [Auto-translated] "for a new line"
  keyboardHintNewLineText: "新線のために",
  // [Auto-translated] "to next option"
  keyboardHintNextItemText: "次の選択肢へ",
  // [Auto-translated] "to move"
  keyboardHintMoveText: "動くために",
  // [Auto-translated] "to open"
  keyboardHintOpenText: "開会",
  // [Auto-translated] "to close"
  keyboardHintCloseText: "締めくくり",
  // [Auto-translated] "for bold"
  keyboardHintBoldText: "太字の場合",
  // [Auto-translated] "for italics"
  keyboardHintItalicText: "斜体の場合",
  // [Auto-translated] "for underline"
  keyboardHintUnderlineText: "下線の場合",
  // [Auto-translated] "Formatting"
  richTextToolbar: "フォーマット",
  // [Auto-translated] "Bold"
  richTextBold: "太字",
  // [Auto-translated] "Italic"
  richTextItalic: "斜体",
  // [Auto-translated] "Underline"
  richTextUnderline: "下線",
  // [Auto-translated] "Strikethrough"
  richTextStrikethrough: "削除線",
  // [Auto-translated] "Link"
  richTextLink: "リンク",
  // [Auto-translated] "Bulleted list"
  richTextBulletedList: "箇条書きリスト",
  // [Auto-translated] "Numbered list"
  richTextNumberedList: "番号付きリスト",
  // [Auto-translated] "Clear formatting"
  richTextClearFormatting: "明確な書式設定",
  // [Auto-translated] "URL"
  richTextLinkUrl: "URL",
  // [Auto-translated] "Link title"
  richTextLinkText: "リンクタイトル",
  // [Auto-translated] "Remove link"
  richTextRemoveLink: "リンクを削除する",
  // [Auto-translated] "Copy link"
  richTextCopyLink: "リンクをコピー",
  // [Auto-translated] "Edit link"
  richTextEditLink: "編集リンク",
  // [Auto-translated] "http://, https://, or mailto:"
  richTextLinkPlaceholder: "http://、https://、またはメールト:",
  // [Auto-translated] "Enter a link that starts with http://, https://, or mailto:"
  richTextLinkInvalid: "http://、https://、または mailto で始まるリンクを入力してください:"
};

setupLocale({ localeCode: "ja", strings: japaneseSurveyStrings, nativeName: "日本語", englishName: "Japanese" });