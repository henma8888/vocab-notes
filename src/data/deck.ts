import {
  ADVERBIAL,
  I_ADJ,
  NA_ADJ,
  NOUN,
  VERB,
  type VocabCard,
} from "@/lib/vocab";

type Builtin = {
  word: string;
  reading: string;
  type: string;
  meaning: string;
  example: string;
  exampleMeaning: string;
};

type BuiltinPack = {
  date: string;
  theme: string;
  words: readonly Builtin[];
};

const BUILTIN_ROWS: readonly Builtin[] = [
  { type: I_ADJ, word: "面白い", reading: "おもしろい", meaning: "有趣", example: "この話、面白いね。", exampleMeaning: "呢個故事好有趣。" },
  { type: I_ADJ, word: "嬉しい", reading: "うれしい", meaning: "高興", example: "会えて嬉しい。", exampleMeaning: "見到你好高興。" },
  { type: I_ADJ, word: "忙しい", reading: "いそがしい", meaning: "忙", example: "今日は忙しい。", exampleMeaning: "今日好忙。" },
  { type: I_ADJ, word: "悪い", reading: "わるい", meaning: "壞，亦常講「對不起」", example: "悪い、遅れた。", exampleMeaning: "唔好意思，遲咗。" },
  { type: I_ADJ, word: "暑い", reading: "あつい", meaning: "熱", example: "今日、暑いね。", exampleMeaning: "今日好熱。" },
  { type: I_ADJ, word: "寒い", reading: "さむい", meaning: "凍", example: "外、寒いよ。", exampleMeaning: "出面好凍。" },
  { type: I_ADJ, word: "怖い", reading: "こわい", meaning: "可怕", example: "あの人、怖い。", exampleMeaning: "嗰個人好可怕。" },
  { type: I_ADJ, word: "欲しい", reading: "ほしい", meaning: "想要", example: "これが欲しい。", exampleMeaning: "我想要呢個。" },
  { type: I_ADJ, word: "高い", reading: "たかい", meaning: "貴／高", example: "ちょっと高いね。", exampleMeaning: "有啲貴。" },
  { type: I_ADJ, word: "安い", reading: "やすい", meaning: "平", example: "これ、安いよ。", exampleMeaning: "呢個好平。" },
  { type: I_ADJ, word: "新しい", reading: "あたらしい", meaning: "新", example: "新しい話、聞いた？", exampleMeaning: "個新故事，你聽咗未？" },
  { type: I_ADJ, word: "多い", reading: "おおい", meaning: "多", example: "人が多いね。", exampleMeaning: "人好多。" },
  { type: NA_ADJ, word: "きれい", reading: "きれい", meaning: "漂亮／乾淨", example: "今日、きれいだね。", exampleMeaning: "你今日好靚。" },
  { type: NA_ADJ, word: "好き", reading: "すき", meaning: "喜歡", example: "これ、好きなんだ。", exampleMeaning: "我鍾意呢個。" },
  { type: NA_ADJ, word: "嫌い", reading: "きらい", meaning: "討厭", example: "嘘は嫌いだ。", exampleMeaning: "我討厭大話。" },
  { type: NA_ADJ, word: "静か", reading: "しずか", meaning: "安靜", example: "ここ、静かだね。", exampleMeaning: "呢度好靜。" },
  { type: NA_ADJ, word: "便利", reading: "べんり", meaning: "方便", example: "これ、便利だね。", exampleMeaning: "呢個好方便。" },
  { type: NA_ADJ, word: "簡単", reading: "かんたん", meaning: "簡單", example: "簡単だよ。", exampleMeaning: "好簡單。" },
  { type: NA_ADJ, word: "大変", reading: "たいへん", meaning: "辛苦／不得了", example: "大変だったね。", exampleMeaning: "真係辛苦。" },
  { type: NA_ADJ, word: "元気", reading: "げんき", meaning: "精神好", example: "元気にしてた？", exampleMeaning: "你呢排精神好嗎？" },
  { type: VERB, word: "見る", reading: "みる", meaning: "睇", example: "このアニメ、見る？", exampleMeaning: "睇唔睇呢套動畫？" },
  { type: VERB, word: "行く", reading: "いく", meaning: "去", example: "一緒に行く？", exampleMeaning: "一齊去嗎？" },
  { type: VERB, word: "来る", reading: "くる", meaning: "來", example: "明日、来るよね。", exampleMeaning: "聽日你會嚟㗎？" },
  { type: VERB, word: "する", reading: "する", meaning: "做", example: "どうする？", exampleMeaning: "點算好？" },
  { type: VERB, word: "言う", reading: "いう", meaning: "講", example: "なんて言うの？", exampleMeaning: "點講呀？" },
  { type: VERB, word: "思う", reading: "おもう", meaning: "覺得", example: "そう思う。", exampleMeaning: "我都係咁覺得。" },
  { type: VERB, word: "分かる", reading: "わかる", meaning: "明白", example: "うん、分かる。", exampleMeaning: "嗯，明白。" },
  { type: VERB, word: "知る", reading: "しる", meaning: "知道", example: "それ、知りたい。", exampleMeaning: "我想知。" },
  { type: VERB, word: "待つ", reading: "まつ", meaning: "等", example: "ここで待つ。", exampleMeaning: "喺呢度等。" },
  { type: VERB, word: "聞く", reading: "きく", meaning: "聽／問", example: "ちょっと聞くけど。", exampleMeaning: "我想問你一句。" },
  { type: VERB, word: "食べる", reading: "たべる", meaning: "食", example: "一緒に食べる？", exampleMeaning: "一齊食嗎？" },
  { type: VERB, word: "飲む", reading: "のむ", meaning: "飲", example: "何か飲む？", exampleMeaning: "飲啲嘢嗎？" },
  { type: VERB, word: "帰る", reading: "かえる", meaning: "返去", example: "もう帰る。", exampleMeaning: "我返去喇。" },
  { type: VERB, word: "できる", reading: "できる", meaning: "做到", example: "一人でできる。", exampleMeaning: "我自己做得到。" },
  { type: VERB, word: "やる", reading: "やる", meaning: "搞／做（口語）", example: "やるしかない。", exampleMeaning: "唯有去做。" },
  { type: VERB, word: "なる", reading: "なる", meaning: "變成", example: "どうなるの？", exampleMeaning: "之後會點？" },
  { type: NOUN, word: "今", reading: "いま", meaning: "而家", example: "今行くよ。", exampleMeaning: "而家去喇。" },
  { type: NOUN, word: "人", reading: "ひと", meaning: "人", example: "あの人、誰？", exampleMeaning: "嗰個人係邊個？" },
  { type: NOUN, word: "時間", reading: "じかん", meaning: "時間", example: "時間ないよ。", exampleMeaning: "冇時間喇。" },
  { type: NOUN, word: "話", reading: "はなし", meaning: "說話／故事", example: "話、聞いて。", exampleMeaning: "聽我講。" },
  { type: NOUN, word: "自分", reading: "じぶん", meaning: "自己", example: "自分でやる。", exampleMeaning: "自己做。" },
  { type: NOUN, word: "気", reading: "き", meaning: "心情／意識，如 気にする", example: "気にするな。", exampleMeaning: "唔好擺喺心上。" },
  { type: NOUN, word: "こと", reading: "こと", meaning: "事", example: "そんなことないよ。", exampleMeaning: "冇嗰回事。" },
  { type: NOUN, word: "明日", reading: "あした", meaning: "聽日", example: "明日会おう。", exampleMeaning: "聽日見。" },
  { type: ADVERBIAL, word: "ちょっと", reading: "ちょっと", meaning: "有啲／等陣", example: "ちょっと待って。", exampleMeaning: "等陣。" },
  { type: ADVERBIAL, word: "もう", reading: "もう", meaning: "已經／再", example: "もういいよ。", exampleMeaning: "算喇。" },
  { type: ADVERBIAL, word: "まだ", reading: "まだ", meaning: "仲未／仍然", example: "まだ終わってない。", exampleMeaning: "仲未完。" },
  { type: ADVERBIAL, word: "別に", reading: "べつに", meaning: "都唔係特別", example: "別にいいよ。", exampleMeaning: "都冇所謂。" },
  { type: ADVERBIAL, word: "全然", reading: "ぜんぜん", meaning: "完全（常配否定）", example: "全然分からない。", exampleMeaning: "完全唔明。" },
  { type: ADVERBIAL, word: "やっぱり", reading: "やっぱり", meaning: "果然／始終都係", example: "やっぱり好きだ。", exampleMeaning: "果然係鍾意。" },
];

const DAILY_PACKS: readonly BuiltinPack[] = [
  {
    date: "2026-12-04",
    theme: "心情同反應",
    words: [
      { type: I_ADJ, word: "悲しい", reading: "かなしい", meaning: "難過／傷心", example: "なんか悲しい。", exampleMeaning: "有啲難過。" },
      { type: I_ADJ, word: "楽しい", reading: "たのしい", meaning: "開心／好玩", example: "一緒だと楽しい。", exampleMeaning: "同你一齊好開心。" },
      { type: NA_ADJ, word: "心配", reading: "しんぱい", meaning: "擔心", example: "心配しないで。", exampleMeaning: "唔使擔心。" },
      { type: NA_ADJ, word: "大丈夫", reading: "だいじょうぶ", meaning: "冇事／冇問題", example: "大丈夫だよ。", exampleMeaning: "冇事嘅。" },
      { type: VERB, word: "忘れる", reading: "わすれる", meaning: "唔記得", example: "忘れないで。", exampleMeaning: "唔好唔記得。" },
      { type: VERB, word: "笑う", reading: "わらう", meaning: "笑", example: "笑うなよ。", exampleMeaning: "唔好笑喇。" },
      { type: NOUN, word: "気持ち", reading: "きもち", meaning: "心情／感覺", example: "気持ちは分かる。", exampleMeaning: "我明白你嘅心情。" },
      { type: NOUN, word: "嘘", reading: "うそ", meaning: "謊話；口語亦常講「唔係掛」", example: "嘘でしょ。", exampleMeaning: "唔係掛。" },
      { type: ADVERBIAL, word: "実は", reading: "じつは", meaning: "其實", example: "実は、好きなんだ。", exampleMeaning: "其實我鍾意你。" },
      { type: ADVERBIAL, word: "まさか", reading: "まさか", meaning: "唔通／點會（難以置信）", example: "まさか、本当？", exampleMeaning: "唔通係真？" },
    ],
  },
  {
    date: "2026-12-04",
    theme: "海賊王・託帽",
    words: [
      { type: NOUN, word: "帽子", reading: "ぼうし", meaning: "帽", example: "その帽子、いいな。", exampleMeaning: "嗰頂帽唔錯。" },
      { type: VERB, word: "預ける", reading: "あずける", meaning: "託俾人保管", example: "これ、預ける。", exampleMeaning: "呢個託你保管。" },
      { type: ADVERBIAL, word: "お前", reading: "おまえ", meaning: "你（男對熟人，口語）", example: "お前ならできる。", exampleMeaning: "你一定得。" },
      { type: ADVERBIAL, word: "いつか", reading: "いつか", meaning: "終有一日", example: "いつか、また会おう。", exampleMeaning: "終有一日再見面。" },
      { type: ADVERBIAL, word: "きっと", reading: "きっと", meaning: "一定", example: "きっと大丈夫だ。", exampleMeaning: "一定冇事。" },
      { type: VERB, word: "返す", reading: "かえす", meaning: "還", example: "ちゃんと返す。", exampleMeaning: "我一定還你。" },
      { type: NA_ADJ, word: "立派", reading: "りっぱ", meaning: "出色／像樣", example: "立派な海賊になれ。", exampleMeaning: "要做個出色嘅海賊。" },
      { type: NOUN, word: "海賊", reading: "かいぞく", meaning: "海賊", example: "海賊になりたい。", exampleMeaning: "我想做海賊。" },
      { type: NA_ADJ, word: "そっくり", reading: "そっくり", meaning: "一模一樣", example: "顔がそっくりだ。", exampleMeaning: "塊面一模一樣。" },
      { type: NOUN, word: "出発", reading: "しゅっぱつ", meaning: "出發", example: "もう出発だ。", exampleMeaning: "出發喇。" },
    ],
  },
  {
    date: "2026-12-05",
    theme: "約定同見面",
    words: [
      { type: I_ADJ, word: "遅い", reading: "おそい", meaning: "遲", example: "遅いよ、もう。", exampleMeaning: "遲喇喂。" },
      { type: I_ADJ, word: "早い", reading: "はやい", meaning: "早；亦指快", example: "来るの早いね。", exampleMeaning: "你嚟得好早。" },
      { type: NA_ADJ, word: "無理", reading: "むり", meaning: "唔得／做唔到", example: "今日は無理だ。", exampleMeaning: "今日唔得。" },
      { type: NA_ADJ, word: "本気", reading: "ほんき", meaning: "認真", example: "本気で言ってる？", exampleMeaning: "你係認真講？" },
      { type: VERB, word: "会う", reading: "あう", meaning: "見面", example: "また会おう。", exampleMeaning: "再見面啦。" },
      { type: VERB, word: "断る", reading: "ことわる", meaning: "拒絕", example: "悪い、断る。", exampleMeaning: "唔好意思，我拒絕。" },
      { type: NOUN, word: "約束", reading: "やくそく", meaning: "約定", example: "約束だろ。", exampleMeaning: "講好咗㗎。" },
      { type: NOUN, word: "予定", reading: "よてい", meaning: "預定／行程", example: "予定あるの？", exampleMeaning: "你有行程嗎？" },
      { type: ADVERBIAL, word: "せっかく", reading: "せっかく", meaning: "難得", example: "せっかく来たのに。", exampleMeaning: "難得嚟咗。" },
      { type: ADVERBIAL, word: "とりあえず", reading: "とりあえず", meaning: "總之先／暫時先", example: "とりあえず行こう。", exampleMeaning: "總之先去。" },
    ],
  },
  {
    date: "2026-12-06",
    theme: "生氣同衝突",
    words: [
      { type: I_ADJ, word: "うるさい", reading: "うるさい", meaning: "嘈；叫人收聲時亦常用", example: "うるさい、黙れ。", exampleMeaning: "嘈，收聲。" },
      { type: I_ADJ, word: "悔しい", reading: "くやしい", meaning: "不甘心／好唔抵", example: "負けて悔しい。", exampleMeaning: "輸咗好唔抵。" },
      { type: NA_ADJ, word: "変", reading: "へん", meaning: "古怪／唔妥", example: "なんか変だよ。", exampleMeaning: "有啲唔妥。" },
      { type: NA_ADJ, word: "最悪", reading: "さいあく", meaning: "糟透了", example: "最悪だよ。", exampleMeaning: "糟透喇。" },
      { type: VERB, word: "怒る", reading: "おこる", meaning: "發脾氣", example: "そんなに怒るな。", exampleMeaning: "唔使發咁大脾氣。" },
      { type: VERB, word: "逃げる", reading: "にげる", meaning: "逃走／避開", example: "逃げるな。", exampleMeaning: "唔好走。" },
      { type: NOUN, word: "相手", reading: "あいて", meaning: "對方／對手", example: "相手は誰？", exampleMeaning: "對方係邊個？" },
      { type: NOUN, word: "理由", reading: "りゆう", meaning: "理由", example: "理由を言え。", exampleMeaning: "講理由。" },
      { type: ADVERBIAL, word: "絶対", reading: "ぜったい", meaning: "絕對", example: "絶対、許さない。", exampleMeaning: "絕對唔原諒。" },
      { type: ADVERBIAL, word: "なぜ", reading: "なぜ", meaning: "點解", example: "なぜ言わないの？", exampleMeaning: "點解唔講？" },
    ],
  },
  {
    date: "2026-12-07",
    theme: "秘密同坦白",
    words: [
      { type: I_ADJ, word: "怪しい", reading: "あやしい", meaning: "可疑", example: "あいつ、怪しいよ。", exampleMeaning: "嗰個人好可疑。" },
      { type: I_ADJ, word: "まずい", reading: "まずい", meaning: "不妙（情況）", example: "これ、まずいな。", exampleMeaning: "呢個情況不妙。" },
      { type: NA_ADJ, word: "正直", reading: "しょうじき", meaning: "誠實／坦白", example: "正直に言って。", exampleMeaning: "老實講啦。" },
      { type: NA_ADJ, word: "素直", reading: "すなお", meaning: "率直、唔拐彎抹角", example: "素直になりなよ。", exampleMeaning: "率直啲啦。" },
      { type: VERB, word: "隠す", reading: "かくす", meaning: "隱藏", example: "何を隠してるの？", exampleMeaning: "你匿緊啲咩？" },
      { type: VERB, word: "バレる", reading: "ばれる", meaning: "被揭穿／穿煲", example: "もうバレてるよ。", exampleMeaning: "已經穿煲喇。" },
      { type: NOUN, word: "秘密", reading: "ひみつ", meaning: "秘密", example: "これは秘密だ。", exampleMeaning: "呢個係秘密。" },
      { type: NOUN, word: "本当", reading: "ほんとう", meaning: "真嘅／事實；口語常講「真係？」", example: "本当なの？", exampleMeaning: "係真嘅？" },
      { type: ADVERBIAL, word: "たぶん", reading: "たぶん", meaning: "大概", example: "たぶん大丈夫。", exampleMeaning: "大概冇事。" },
      { type: ADVERBIAL, word: "どうせ", reading: "どうせ", meaning: "橫豎／反正", example: "どうせ無理だ。", exampleMeaning: "橫豎都係唔得。" },
    ],
  },
  {
    date: "2026-12-14",
    theme: "拜託同道歉",
    words: [
      { type: I_ADJ, word: "恥ずかしい", reading: "はずかしい", meaning: "尷尬／害羞", example: "恥ずかしいよ。", exampleMeaning: "好尷尬。" },
      { type: I_ADJ, word: "寂しい", reading: "さびしい", meaning: "寂寞", example: "一人だと寂しい。", exampleMeaning: "一個人好寂寞。" },
      { type: NA_ADJ, word: "迷惑", reading: "めいわく", meaning: "麻煩／打擾", example: "迷惑かけたな。", exampleMeaning: "麻煩到你喇。" },
      { type: NA_ADJ, word: "必要", reading: "ひつよう", meaning: "必要", example: "それは必要ない。", exampleMeaning: "嗰樣唔需要。" },
      { type: VERB, word: "頼む", reading: "たのむ", meaning: "拜託", example: "頼む、助けて。", exampleMeaning: "拜託，救我。" },
      { type: VERB, word: "謝る", reading: "あやまる", meaning: "道歉", example: "ちゃんと謝れ。", exampleMeaning: "好好道歉。" },
      { type: NOUN, word: "返事", reading: "へんじ", meaning: "回覆", example: "返事してよ。", exampleMeaning: "回覆我啦。" },
      { type: NOUN, word: "お願い", reading: "おねがい", meaning: "請求／拜託", example: "お願いがある。", exampleMeaning: "我有事拜託你。" },
      { type: ADVERBIAL, word: "ごめん", reading: "ごめん", meaning: "對唔住", example: "ごめん、遅れた。", exampleMeaning: "對唔住，遲咗。" },
      { type: ADVERBIAL, word: "よろしく", reading: "よろしく", meaning: "請多關照", example: "これからよろしく。", exampleMeaning: "以後請多關照。" },
    ],
  },
  {
    date: "2026-12-15",
    theme: "鼓勵同努力",
    words: [
      { type: I_ADJ, word: "すごい", reading: "すごい", meaning: "好勁／厲害", example: "すごい、できた！", exampleMeaning: "好勁，做到喇！" },
      { type: I_ADJ, word: "危ない", reading: "あぶない", meaning: "危險", example: "危ない、逃げろ！", exampleMeaning: "危險，快走！" },
      { type: NA_ADJ, word: "大事", reading: "だいじ", meaning: "重要", example: "大事な話がある。", exampleMeaning: "我有重要嘢講。" },
      { type: NA_ADJ, word: "安心", reading: "あんしん", meaning: "放心", example: "もう安心だよ。", exampleMeaning: "可以放心喇。" },
      { type: VERB, word: "頑張る", reading: "がんばる", meaning: "努力／加油", example: "一緒に頑張ろう。", exampleMeaning: "一齊努力啦。" },
      { type: VERB, word: "諦める", reading: "あきらめる", meaning: "放棄", example: "諦めるなよ。", exampleMeaning: "唔好放棄。" },
      { type: NOUN, word: "夢", reading: "ゆめ", meaning: "夢想", example: "夢を諦めない。", exampleMeaning: "唔好放棄夢想。" },
      { type: NOUN, word: "仲間", reading: "なかま", meaning: "同伴", example: "お前は仲間だ。", exampleMeaning: "你係我哋嘅同伴。" },
      { type: ADVERBIAL, word: "もちろん", reading: "もちろん", meaning: "當然", example: "もちろん行くよ。", exampleMeaning: "當然會去。" },
      { type: ADVERBIAL, word: "やっと", reading: "やっと", meaning: "終於", example: "やっと会えた。", exampleMeaning: "終於見到喇。" },
    ],
  },
  {
    date: "2026-12-16",
    theme: "相信同保護",
    words: [
      { type: I_ADJ, word: "強い", reading: "つよい", meaning: "強／厲害", example: "お前、強いな。", exampleMeaning: "你好強喎。" },
      { type: I_ADJ, word: "優しい", reading: "やさしい", meaning: "溫柔／好心", example: "優しいね。", exampleMeaning: "你好溫柔。" },
      { type: NA_ADJ, word: "幸せ", reading: "しあわせ", meaning: "幸福", example: "今、幸せだ。", exampleMeaning: "而家好幸福。" },
      { type: NA_ADJ, word: "苦手", reading: "にがて", meaning: "唔擅長／頭痛", example: "それは苦手だ。", exampleMeaning: "嗰樣我唔擅長。" },
      { type: VERB, word: "信じる", reading: "しんじる", meaning: "相信", example: "俺を信じろ。", exampleMeaning: "相信我。" },
      { type: VERB, word: "守る", reading: "まもる", meaning: "保護／遵守", example: "私が守る。", exampleMeaning: "由我嚟保護。" },
      { type: VERB, word: "助ける", reading: "たすける", meaning: "救／幫手", example: "助けてくれ。", exampleMeaning: "救我。" },
      { type: NOUN, word: "覚悟", reading: "かくご", meaning: "覺悟／心理準備", example: "覚悟しろ。", exampleMeaning: "做好心理準備。" },
      { type: ADVERBIAL, word: "さすが", reading: "さすが", meaning: "不愧係／果然厲害", example: "さすがだな。", exampleMeaning: "果然有你嘅。" },
      { type: ADVERBIAL, word: "ずっと", reading: "ずっと", meaning: "一直", example: "ずっと待ってた。", exampleMeaning: "我一直等緊你。" },
    ],
  },
  {
    date: "2026-12-17",
    theme: "驚訝同決定",
    words: [
      { type: I_ADJ, word: "難しい", reading: "むずかしい", meaning: "難", example: "これは難しい。", exampleMeaning: "呢個好難。" },
      { type: I_ADJ, word: "羨ましい", reading: "うらやましい", meaning: "羨慕", example: "羨ましいな。", exampleMeaning: "真係羨慕你。" },
      { type: NA_ADJ, word: "残念", reading: "ざんねん", meaning: "可惜／遺憾", example: "残念だね。", exampleMeaning: "可惜喇。" },
      { type: NA_ADJ, word: "不安", reading: "ふあん", meaning: "不安／唔安心", example: "ちょっと不安だ。", exampleMeaning: "有啲唔安心。" },
      { type: VERB, word: "決める", reading: "きめる", meaning: "決定", example: "俺が決める。", exampleMeaning: "由我決定。" },
      { type: VERB, word: "驚く", reading: "おどろく", meaning: "嚇親／驚訝", example: "そんなに驚くな。", exampleMeaning: "唔使咁驚訝。" },
      { type: VERB, word: "困る", reading: "こまる", meaning: "為難／頭痛", example: "困ったな。", exampleMeaning: "咁就麻煩喇。" },
      { type: NOUN, word: "後悔", reading: "こうかい", meaning: "後悔", example: "後悔するなよ。", exampleMeaning: "唔好後悔。" },
      { type: ADVERBIAL, word: "急に", reading: "きゅうに", meaning: "突然", example: "急にどうした？", exampleMeaning: "突然點解？" },
      { type: ADVERBIAL, word: "ついに", reading: "ついに", meaning: "終於", example: "ついに来た。", exampleMeaning: "終於嚟喇。" },
    ],
  },
  {
    date: "2026-12-18",
    theme: "身體狀況同追查",
    words: [
      { type: I_ADJ, word: "痛い", reading: "いたい", meaning: "痛", example: "足、痛いよ。", exampleMeaning: "隻腳好痛。" },
      { type: I_ADJ, word: "眠い", reading: "ねむい", meaning: "眼瞓", example: "もう眠いよ。", exampleMeaning: "我好眼瞓。" },
      { type: NA_ADJ, word: "平気", reading: "へいき", meaning: "冇所謂／頂得住", example: "これくらい平気だ。", exampleMeaning: "呢啲程度冇問題。" },
      { type: NA_ADJ, word: "邪魔", reading: "じゃま", meaning: "阻住／阻礙", example: "邪魔しないで。", exampleMeaning: "唔好阻住我。" },
      { type: VERB, word: "探す", reading: "さがす", meaning: "搵", example: "どこを探す？", exampleMeaning: "去邊度搵？" },
      { type: VERB, word: "見つける", reading: "みつける", meaning: "搵到", example: "やっと見つけた。", exampleMeaning: "終於搵到喇。" },
      { type: VERB, word: "確かめる", reading: "たしかめる", meaning: "確認", example: "もう一度確かめる。", exampleMeaning: "我再確認一次。" },
      { type: NOUN, word: "敵", reading: "てき", meaning: "敵人", example: "あいつは敵だ。", exampleMeaning: "嗰個傢伙係敵人。" },
      { type: ADVERBIAL, word: "すぐ", reading: "すぐ", meaning: "即刻", example: "すぐ行くよ。", exampleMeaning: "我即刻去。" },
      { type: ADVERBIAL, word: "なるほど", reading: "なるほど", meaning: "原來如此", example: "なるほど、そうか。", exampleMeaning: "原來如此，係咁。" },
    ],
  },
  {
    date: "2026-12-19",
    theme: "去向同追問",
    words: [
      { type: I_ADJ, word: "遠い", reading: "とおい", meaning: "遠", example: "駅まで遠いよ。", exampleMeaning: "去車站好遠。" },
      { type: I_ADJ, word: "近い", reading: "ちかい", meaning: "近", example: "もう近いよ。", exampleMeaning: "就快到喇。" },
      { type: NA_ADJ, word: "自由", reading: "じゆう", meaning: "自由", example: "ここは自由だ。", exampleMeaning: "呢度好自由。" },
      { type: NA_ADJ, word: "普通", reading: "ふつう", meaning: "普通", example: "普通じゃない。", exampleMeaning: "唔普通。" },
      { type: VERB, word: "向かう", reading: "むかう", meaning: "前往", example: "駅に向かう。", exampleMeaning: "我去車站。" },
      { type: VERB, word: "追う", reading: "おう", meaning: "追", example: "あいつを追え。", exampleMeaning: "追嗰個傢伙。" },
      { type: VERB, word: "止まる", reading: "とまる", meaning: "停低", example: "そこで止まれ。", exampleMeaning: "喺嗰度停低。" },
      { type: NOUN, word: "場所", reading: "ばしょ", meaning: "地方", example: "この場所、知ってる？", exampleMeaning: "你識唔識呢個地方？" },
      { type: ADVERBIAL, word: "どこ", reading: "どこ", meaning: "邊度", example: "どこに行くの？", exampleMeaning: "你去邊度？" },
      { type: ADVERBIAL, word: "どうして", reading: "どうして", meaning: "點解", example: "どうして来たの？", exampleMeaning: "你點解嚟？" },
    ],
  },
  {
    date: "2026-12-21",
    theme: "回憶同告別",
    words: [
      { type: I_ADJ, word: "懐かしい", reading: "なつかしい", meaning: "懷念", example: "懐かしいね。", exampleMeaning: "好懷念啊。" },
      { type: I_ADJ, word: "長い", reading: "ながい", meaning: "長", example: "長い旅だった。", exampleMeaning: "係一段好長嘅旅程。" },
      { type: NA_ADJ, word: "大切", reading: "たいせつ", meaning: "重要／珍惜", example: "君は大切だ。", exampleMeaning: "你對我好重要。" },
      { type: NA_ADJ, word: "素敵", reading: "すてき", meaning: "好正／好吸引", example: "素敵な人だね。", exampleMeaning: "真係一個好好嘅人。" },
      { type: VERB, word: "思い出す", reading: "おもいだす", meaning: "記起", example: "昔を思い出す。", exampleMeaning: "令我記起以前。" },
      { type: VERB, word: "見送る", reading: "みおくる", meaning: "送行", example: "駅まで見送る。", exampleMeaning: "我送你去車站。" },
      { type: VERB, word: "伝える", reading: "つたえる", meaning: "轉告／講俾人聽", example: "彼に伝えて。", exampleMeaning: "幫我話俾佢知。" },
      { type: NOUN, word: "思い出", reading: "おもいで", meaning: "回憶", example: "いい思い出だ。", exampleMeaning: "係一段美好回憶。" },
      { type: NOUN, word: "最後", reading: "さいご", meaning: "最後", example: "これが最後だ。", exampleMeaning: "呢次係最後。" },
      { type: ADVERBIAL, word: "そろそろ", reading: "そろそろ", meaning: "差唔多要", example: "そろそろ行くね。", exampleMeaning: "我差唔多要走喇。" },
    ],
  },
];

function toCards(
  words: readonly Builtin[],
  startIndex: number,
  meta?: { date?: string; theme?: string },
): VocabCard[] {
  return words.map((row, index) => ({
    id: `b${String(startIndex + index + 1).padStart(2, "0")}`,
    word: row.word,
    reading: row.reading,
    type: row.type,
    meaning: row.meaning,
    example: row.example,
    exampleMeaning: row.exampleMeaning,
    source: "builtin",
    ...(meta?.date ? { date: meta.date } : {}),
    ...(meta?.theme ? { theme: meta.theme } : {}),
  }));
}

export const BUILTIN_CARDS: readonly VocabCard[] = [
  ...toCards(BUILTIN_ROWS, 0),
  ...DAILY_PACKS.flatMap((pack, packIndex) => {
    const start =
      BUILTIN_ROWS.length +
      DAILY_PACKS.slice(0, packIndex).reduce((total, item) => total + item.words.length, 0);
    return toCards(pack.words, start, { date: pack.date, theme: pack.theme });
  }),
];
