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

export const BUILTIN_CARDS: readonly VocabCard[] = BUILTIN_ROWS.map((row, index) => ({
  id: `b${String(index + 1).padStart(2, "0")}`,
  word: row.word,
  reading: row.reading,
  type: row.type,
  meaning: row.meaning,
  source: "builtin",
}));
