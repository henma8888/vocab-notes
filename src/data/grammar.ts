export type GrammarPiece = {
  jp: string;
  reading?: string;
  role: string;
};

export type GrammarExample = {
  id: string;
  pattern: string;
  title: string;
  sentence: string;
  reading: string;
  pieces: readonly GrammarPiece[];
  note: string;
};

export const GRAMMAR_EXAMPLES: readonly GrammarExample[] = [
  {
    id: "teru",
    pattern: "てる",
    title: "進行緊",
    sentence: "何を隠してるの？",
    reading: "なにを かくしてるの？",
    pieces: [
      { jp: "何を", reading: "なにを", role: "「咩」加上賓語標記 を，問緊對象係咩。" },
      { jp: "隠してる", reading: "かくしてる", role: "隠している 的口語縮略。てる 表示動作進行緊，即係「匿緊」。" },
      { jp: "の？", reading: "の", role: "句尾 の 加問號，追問對方，想聽解釋。" },
    ],
    note: "漫畫同日劇對白好常省略 い，所以 している 會聽成、睇成 してる。",
  },
  {
    id: "no",
    pattern: "の",
    title: "句尾追問",
    sentence: "なぜ言わないの？",
    reading: "なぜ いわないの？",
    pieces: [
      { jp: "なぜ", reading: "なぜ", role: "點解。比 どうして 稍為硬啲，漫畫對白都常見。" },
      { jp: "言わない", reading: "いわない", role: "言う 的否定形，即係「唔講」。" },
      { jp: "の？", reading: "の", role: "句尾 の 令問句帶追問語氣，唔止係普通問句。" },
    ],
    note: "句尾 の 常用嚟追問原因、情況，或者想對方講清楚。",
  },
  {
    id: "ne",
    pattern: "ね",
    title: "尋求認同",
    sentence: "この話、面白いね。",
    reading: "このはなし、おもしろいね。",
    pieces: [
      { jp: "この話、", reading: "このはなし", role: "この 係「呢個」，話 係故事。頓號表示輕輕一頓。" },
      { jp: "面白い", reading: "おもしろい", role: "い形容詞，意思係有趣。" },
      { jp: "ね。", reading: "ね", role: "句尾 ね，拉對方一齊認同，好似廣東話「係咪／喎」。" },
    ],
    note: "ね 唔係新資訊，而係假設對方都感受到，想一齊確認。",
  },
  {
    id: "yo",
    pattern: "よ",
    title: "提醒對方",
    sentence: "外、寒いよ。",
    reading: "そと、さむいよ。",
    pieces: [
      { jp: "外、", reading: "そと", role: "出面。口語常省略助詞，直接擺喺句首。" },
      { jp: "寒い", reading: "さむい", role: "い形容詞，意思係凍。" },
      { jp: "よ。", reading: "よ", role: "句尾 よ，將資訊講俾對方知，帶提醒語氣。" },
    ],
    note: "よ 常用嚟告知對方未知或者容易忽略嘅事。ね 就係拉對方認同。",
  },
  {
    id: "sou",
    pattern: "そう",
    title: "睇落係咁",
    sentence: "いただきます。おいしそう。",
    reading: "いただきます。おいしそう。",
    pieces: [
      { jp: "いただきます。", reading: "いただきます", role: "開餐前講，即係「我要開動喇」。" },
      { jp: "おいしそう。", reading: "おいしそう", role: "おいしい 去掉 い 再加 そう。形容詞後面嘅 そう 表示睇落、感覺係咁。" },
    ],
    note: "呢度係樣態嘅 そう，唔係轉述別人說話嘅 そうだ。",
  },
  {
    id: "nda",
    pattern: "んだ",
    title: "解釋感受",
    sentence: "これ、好きなんだ。",
    reading: "これ、すきなんだ。",
    pieces: [
      { jp: "これ、", reading: "これ", role: "呢個。口語常省略助詞。" },
      { jp: "好き", reading: "すき", role: "な形容詞，意思係鍾意。" },
      { jp: "なんだ。", reading: "なんだ", role: "な形容詞後面用 なんだ，即係 なのだ 的口語。用嚟解釋、強調自己嘅感受。" },
    ],
    note: "んだ／なんだ 常見於坦白、補充原因，漫畫告白場面好常出現。",
  },
  {
    id: "shikanai",
    pattern: "しかない",
    title: "唯有咁做",
    sentence: "やるしかない。",
    reading: "やるしかない。",
    pieces: [
      { jp: "やる", reading: "やる", role: "口語動詞，意思係做、搞。" },
      { jp: "しかない。", reading: "しかない", role: "しか 係「只有」，ない 係「冇」。動詞辭書形加 しかない，即係除咗咁做冇其他選擇。" },
    ],
    note: "漫畫角色下定決心時好常用，語氣係冇退路。",
  },
  {
    id: "teta",
    pattern: "てた",
    title: "一直進行緊",
    sentence: "ずっと待ってた。",
    reading: "ずっと まってた。",
    pieces: [
      { jp: "ずっと", reading: "ずっと", role: "一直，強調時間拉得好長。" },
      { jp: "待ってた。", reading: "まってた", role: "待っていた 的口語。てた 即係 ていた，表示過去一直進行緊，等到而家。" },
    ],
    note: "てた 同 てる 一樣會省略 い。對白入面 待ってた 遠比 待っていた 常見。",
  },
];

export function grammarPieceText(example: GrammarExample): string {
  return example.pieces.map((piece) => piece.jp).join("");
}
