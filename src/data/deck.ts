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
};

type BuiltinPack = {
  date: string;
  theme: string;
  words: readonly Builtin[];
};

const BUILTIN_ROWS: readonly Builtin[] = [
  { type: I_ADJ, word: "面白い", reading: "おもしろい", meaning: "有趣" },
  { type: I_ADJ, word: "嬉しい", reading: "うれしい", meaning: "高興" },
  { type: I_ADJ, word: "忙しい", reading: "いそがしい", meaning: "忙" },
  { type: I_ADJ, word: "悪い", reading: "わるい", meaning: "壞，亦常講「對不起」" },
  { type: I_ADJ, word: "暑い", reading: "あつい", meaning: "熱" },
  { type: I_ADJ, word: "寒い", reading: "さむい", meaning: "凍" },
  { type: I_ADJ, word: "怖い", reading: "こわい", meaning: "可怕" },
  { type: I_ADJ, word: "欲しい", reading: "ほしい", meaning: "想要" },
  { type: I_ADJ, word: "高い", reading: "たかい", meaning: "貴／高" },
  { type: I_ADJ, word: "安い", reading: "やすい", meaning: "平" },
  { type: I_ADJ, word: "新しい", reading: "あたらしい", meaning: "新" },
  { type: I_ADJ, word: "多い", reading: "おおい", meaning: "多" },
  { type: NA_ADJ, word: "きれい", reading: "きれい", meaning: "漂亮／乾淨" },
  { type: NA_ADJ, word: "好き", reading: "すき", meaning: "喜歡" },
  { type: NA_ADJ, word: "嫌い", reading: "きらい", meaning: "討厭" },
  { type: NA_ADJ, word: "静か", reading: "しずか", meaning: "安靜" },
  { type: NA_ADJ, word: "便利", reading: "べんり", meaning: "方便" },
  { type: NA_ADJ, word: "簡単", reading: "かんたん", meaning: "簡單" },
  { type: NA_ADJ, word: "大変", reading: "たいへん", meaning: "辛苦／不得了" },
  { type: NA_ADJ, word: "元気", reading: "げんき", meaning: "精神好" },
  { type: VERB, word: "見る", reading: "みる", meaning: "睇" },
  { type: VERB, word: "行く", reading: "いく", meaning: "去" },
  { type: VERB, word: "来る", reading: "くる", meaning: "來" },
  { type: VERB, word: "する", reading: "する", meaning: "做" },
  { type: VERB, word: "言う", reading: "いう", meaning: "講" },
  { type: VERB, word: "思う", reading: "おもう", meaning: "覺得" },
  { type: VERB, word: "分かる", reading: "わかる", meaning: "明白" },
  { type: VERB, word: "知る", reading: "しる", meaning: "知道" },
  { type: VERB, word: "待つ", reading: "まつ", meaning: "等" },
  { type: VERB, word: "聞く", reading: "きく", meaning: "聽／問" },
  { type: VERB, word: "食べる", reading: "たべる", meaning: "食" },
  { type: VERB, word: "飲む", reading: "のむ", meaning: "飲" },
  { type: VERB, word: "帰る", reading: "かえる", meaning: "返去" },
  { type: VERB, word: "できる", reading: "できる", meaning: "做到" },
  { type: VERB, word: "やる", reading: "やる", meaning: "搞／做（口語）" },
  { type: VERB, word: "なる", reading: "なる", meaning: "變成" },
  { type: NOUN, word: "今", reading: "いま", meaning: "而家" },
  { type: NOUN, word: "人", reading: "ひと", meaning: "人" },
  { type: NOUN, word: "時間", reading: "じかん", meaning: "時間" },
  { type: NOUN, word: "話", reading: "はなし", meaning: "說話／故事" },
  { type: NOUN, word: "自分", reading: "じぶん", meaning: "自己" },
  { type: NOUN, word: "気", reading: "き", meaning: "心情／意識，如 気にする" },
  { type: NOUN, word: "こと", reading: "こと", meaning: "事" },
  { type: NOUN, word: "明日", reading: "あした", meaning: "聽日" },
  { type: ADVERBIAL, word: "ちょっと", reading: "ちょっと", meaning: "有啲／等陣" },
  { type: ADVERBIAL, word: "もう", reading: "もう", meaning: "已經／再" },
  { type: ADVERBIAL, word: "まだ", reading: "まだ", meaning: "仲未／仍然" },
  { type: ADVERBIAL, word: "別に", reading: "べつに", meaning: "都唔係特別" },
  { type: ADVERBIAL, word: "全然", reading: "ぜんぜん", meaning: "完全（常配否定）" },
  { type: ADVERBIAL, word: "やっぱり", reading: "やっぱり", meaning: "果然／始終都係" },
];

const DAILY_PACKS: readonly BuiltinPack[] = [
  {
    date: "2026-12-04",
    theme: "心情同反應",
    words: [
      { type: I_ADJ, word: "悲しい", reading: "かなしい", meaning: "難過／傷心" },
      { type: I_ADJ, word: "楽しい", reading: "たのしい", meaning: "開心／好玩" },
      { type: NA_ADJ, word: "心配", reading: "しんぱい", meaning: "擔心" },
      { type: NA_ADJ, word: "大丈夫", reading: "だいじょうぶ", meaning: "冇事／冇問題" },
      { type: VERB, word: "忘れる", reading: "わすれる", meaning: "唔記得" },
      { type: VERB, word: "笑う", reading: "わらう", meaning: "笑" },
      { type: NOUN, word: "気持ち", reading: "きもち", meaning: "心情／感覺" },
      { type: NOUN, word: "嘘", reading: "うそ", meaning: "謊話；口語亦常講「唔係掛」" },
      { type: ADVERBIAL, word: "実は", reading: "じつは", meaning: "其實" },
      { type: ADVERBIAL, word: "まさか", reading: "まさか", meaning: "唔通／點會（難以置信）" },
    ],
  },
  {
    date: "2026-12-04",
    theme: "海賊王・託帽",
    words: [
      { type: NOUN, word: "帽子", reading: "ぼうし", meaning: "帽" },
      { type: VERB, word: "預ける", reading: "あずける", meaning: "託俾人保管" },
      { type: ADVERBIAL, word: "お前", reading: "おまえ", meaning: "你（男對熟人，口語）" },
      { type: ADVERBIAL, word: "いつか", reading: "いつか", meaning: "終有一日" },
      { type: ADVERBIAL, word: "きっと", reading: "きっと", meaning: "一定" },
      { type: VERB, word: "返す", reading: "かえす", meaning: "還" },
      { type: NA_ADJ, word: "立派", reading: "りっぱ", meaning: "出色／像樣" },
      { type: NOUN, word: "海賊", reading: "かいぞく", meaning: "海賊" },
      { type: NA_ADJ, word: "そっくり", reading: "そっくり", meaning: "一模一樣" },
      { type: NOUN, word: "出発", reading: "しゅっぱつ", meaning: "出發" },
    ],
  },
  {
    date: "2026-12-05",
    theme: "約定同見面",
    words: [
      { type: I_ADJ, word: "遅い", reading: "おそい", meaning: "遲" },
      { type: I_ADJ, word: "早い", reading: "はやい", meaning: "早；亦指快" },
      { type: NA_ADJ, word: "無理", reading: "むり", meaning: "唔得／做唔到" },
      { type: NA_ADJ, word: "本気", reading: "ほんき", meaning: "認真" },
      { type: VERB, word: "会う", reading: "あう", meaning: "見面" },
      { type: VERB, word: "断る", reading: "ことわる", meaning: "拒絕" },
      { type: NOUN, word: "約束", reading: "やくそく", meaning: "約定" },
      { type: NOUN, word: "予定", reading: "よてい", meaning: "預定／行程" },
      { type: ADVERBIAL, word: "せっかく", reading: "せっかく", meaning: "難得" },
      { type: ADVERBIAL, word: "とりあえず", reading: "とりあえず", meaning: "總之先／暫時先" },
    ],
  },
  {
    date: "2026-12-06",
    theme: "生氣同衝突",
    words: [
      { type: I_ADJ, word: "うるさい", reading: "うるさい", meaning: "嘈；叫人收聲時亦常用" },
      { type: I_ADJ, word: "悔しい", reading: "くやしい", meaning: "不甘心／好唔抵" },
      { type: NA_ADJ, word: "変", reading: "へん", meaning: "古怪／唔妥" },
      { type: NA_ADJ, word: "最悪", reading: "さいあく", meaning: "糟透了" },
      { type: VERB, word: "怒る", reading: "おこる", meaning: "發脾氣" },
      { type: VERB, word: "逃げる", reading: "にげる", meaning: "逃走／避開" },
      { type: NOUN, word: "相手", reading: "あいて", meaning: "對方／對手" },
      { type: NOUN, word: "理由", reading: "りゆう", meaning: "理由" },
      { type: ADVERBIAL, word: "絶対", reading: "ぜったい", meaning: "絕對" },
      { type: ADVERBIAL, word: "なぜ", reading: "なぜ", meaning: "點解" },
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
