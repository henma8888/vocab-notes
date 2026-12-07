export type LessonLine = {
  jp: string;
  reading: string;
  gloss: string;
  note?: string;
};

export type LessonSection = {
  id: string;
  title: string;
  chip: string;
  startSec: number;
  endSec: number;
  lines: readonly LessonLine[];
  note?: string;
};

export type LessonPoint = {
  title: string;
  detail: string;
};

export type VideoLesson = {
  id: string;
  /** Japanese title shown on screen at the start of the reel. */
  title: string;
  gloss: string;
  /** Short label for the lesson list. More lessons can be appended later. */
  listLabel: string;
  onScreenTitle: readonly string[];
  joke: string;
  cast: string;
  onScreenCaption: string;
  credit: string;
  disclaimer: string;
  sourceName: string;
  sourceHandle: string;
  profileUrl: string;
  reelUrl: string;
  embedUrl: string;
  durationSec: number;
  /** Last taught moment. The end-card advertisement is left out. */
  taughtEndSec: number;
  sections: readonly LessonSection[];
  grammar: readonly LessonPoint[];
};

const REEL_URL = "https://www.instagram.com/reel/DgbonFIAVNU/";

export const LESSONS: readonly VideoLesson[] = [
  {
    id: "anata-nashi",
    title: "あなたなしでは生きられない",
    gloss: "冇咗你就活唔下去",
    listLabel: "幫我看男友",
    onScreenTitle: ["媽，我叫妳幫我看男友", "不是叫妳看上我男友啊"],
    joke: "叫媽「幫你睇住」男友，唔係叫佢「睇上」你男友。",
    cast: "粉紅衫係媽媽，黑衫係女兒愛子（あい子／あいこ）。",
    onScreenCaption: "旋律有多溫柔，歌詞就有多雷霆",
    credit: "片內字幕：作詞 小笠原あい子 ／ 作曲 須能英会 ／ 演唱 小笠原佐代子。",
    disclaimer:
      "呢課跟 Todaii（@todaiijapanese.tw）一條 Instagram 短片學。Instagram 只標 Original audio，無正式歌名。唔係 Todaii 官方教材，亦未核實為經典演歌。",
    sourceName: "Todaii",
    sourceHandle: "@todaiijapanese.tw",
    profileUrl: "https://www.instagram.com/todaiijapanese.tw/",
    reelUrl: REEL_URL,
    embedUrl: "https://www.instagram.com/reel/DgbonFIAVNU/embed",
    durationSec: 177,
    taughtEndSec: 163,
    sections: [
      {
        id: "opening",
        title: "開頭",
        chip: "開頭",
        startSec: 7,
        endSec: 15,
        lines: [
          {
            jp: "あなたなしでは生きられない",
            reading: "あなた なしでは いきられない",
            gloss: "冇咗你就活唔下去。",
            note: "なしでは 即「冇咗就……」。片上中文「沒有妳，我活不下去」係呢句對譯，唔係另一句無日文嘅詞。",
          },
        ],
      },
      {
        id: "devotion",
        title: "媽媽扮深情",
        chip: "深情",
        startSec: 15,
        endSec: 25,
        lines: [
          {
            jp: "ねえあい子　愛しき娘",
            reading: "ねえ あいこ　いとしき むすめ",
            gloss: "欸，愛子，我親愛嘅女兒。",
            note: "愛しき 係古文／演歌先用嘅「愛しい」。",
          },
          {
            jp: "この愛が伝わるかしら",
            reading: "この あいが つたわる かしら",
            gloss: "呢份愛，你感受唔感受到呢？",
            note: "かしら 係女性用語，等於「呢？」。",
          },
        ],
      },
      {
        id: "exposed",
        title: "女兒拆穿",
        chip: "拆穿",
        startSec: 25,
        endSec: 37,
        lines: [
          {
            jp: "ねえ母さん　本当かしら？",
            reading: "ねえ かあさん　ほんとう かしら",
            gloss: "欸，媽，你講真㗎？",
            note: "同一句 かしら，呢度變成質疑。",
          },
          {
            jp: "私の男　奪っといて",
            reading: "わたしの おとこ　うばっといて",
            gloss: "搶咗我個男人，仲好意思講。",
            note: "奪っといて＝奪っておいて，用「做完一件事仲若無其事」責備人。",
          },
        ],
      },
      {
        id: "fifth",
        title: "假道歉／第五次",
        chip: "第五次",
        startSec: 37,
        endSec: 52,
        lines: [
          {
            jp: "ねえあい子　愛しき娘",
            reading: "ねえ あいこ　いとしき むすめ",
            gloss: "欸，愛子，我親愛嘅女兒。",
            note: "愛しき 係古文／演歌先用嘅「愛しい」。",
          },
          {
            jp: "その節は申し訳ない",
            reading: "そのせつは もうしわけない",
            gloss: "嗰一次真係對唔住。",
            note: "その節は 係客套書面講法，提舊事時用，所以顯得假客氣。",
          },
          {
            jp: "ねえ母さん　反省してる？",
            reading: "ねえ かあさん　はんせい してる",
            gloss: "欸，媽，你有反省緊未？",
            note: "してる＝している。",
          },
          {
            jp: "これでもう5度目になるわ",
            reading: "これで もう ごどめに なるわ",
            gloss: "呢個已經第五次喇。",
            note: "度目 數「第幾次」；句尾 わ 係女性語氣。",
          },
        ],
      },
      {
        id: "hem",
        title: "道德觀同裙襬",
        chip: "裙襬",
        startSec: 52,
        endSec: 74,
        lines: [
          {
            jp: "愛する娘の愛す人",
            reading: "あいする むすめの あいす ひと",
            gloss: "我心愛女兒愛上嘅人。",
            note: "愛す 又係文言形。",
          },
          {
            jp: "当然私も愛したい",
            reading: "とうぜん わたしも あいしたい",
            gloss: "媽媽當然都想愛一下呀。",
          },
          {
            jp: "倫理観とスカートの裾",
            reading: "りんりかんと スカートの すそ",
            gloss: "道德觀同裙襬。",
          },
          {
            jp: "捨てたのかしら？",
            reading: "すてたの かしら",
            gloss: "係咪全部都掉咗？",
            note: "畫面媽媽着短裙，雙關：道德同裙都短咗。",
          },
        ],
      },
      {
        id: "names",
        title: "男友名單",
        chip: "名單",
        startSec: 74,
        endSec: 117,
        lines: [
          {
            jp: "（ユタカ）2個前の彼氏",
            reading: "ゆたか　にこまえの かれし",
            gloss: "（豐）前前任男友。",
            note: "N個前の彼氏 即往前數第 N 任男友。2個前＝前前任。",
          },
          {
            jp: "（アキラ）5個前の彼氏",
            reading: "あきら　ごこまえの かれし",
            gloss: "（昭）往前數第五任男友。",
          },
          {
            jp: "（ススム）3個前…",
            reading: "すすむ　さんこまえ",
            gloss: "（進）往前數第三任……",
          },
          {
            jp: "でもそれは聞いてない",
            reading: "でも それは きいてない",
            gloss: "等等，呢個我可冇聽過。",
            note: "聞いてない：呢啲我可冇聽過。",
          },
          {
            jp: "（エイジ）こないだの彼氏",
            reading: "えいじ　こないだの かれし",
            gloss: "（英二）前陣子嗰個男友。",
            note: "こないだ＝この間，口語「前陣子」。",
          },
          {
            jp: "（ノボル）私のマネージャー",
            reading: "のぼる　わたしの マネージャー",
            gloss: "（升）我嘅經理人。",
            note: "マネージャー 即經理人。",
          },
          {
            jp: "（イサム）高校の担任",
            reading: "いさむ　こうこうの たんにん",
            gloss: "（勇）高中班主任。",
            note: "高校の担任 即高中班主任。女兒而家係成人歌手，呢度輕輕帶過。",
          },
          {
            jp: "当然　聞いてない",
            reading: "とうぜん　きいてない",
            gloss: "呢個我當然都冇聽過。",
          },
        ],
      },
      {
        id: "sharp",
        title: "最毒嗰句",
        chip: "毒句",
        startSec: 117,
        endSec: 133,
        lines: [
          {
            jp: "娘の彼氏が一番抱きやすい",
            reading: "むすめの かれしが いちばん だきやすい",
            gloss: "女兒嘅男友，最容易搞上牀。",
            note: "やすい＝「好容易」；抱く 呢度按語氣係「搞上牀」。",
          },
          {
            jp: "あなたはすべてを奪ってく",
            reading: "あなたは すべてを うばってく",
            gloss: "你把我所有嘢都搶走。",
            note: "奪ってく＝奪っていく。",
          },
          {
            jp: "恋人　友人",
            reading: "こいびと　ゆうじん",
            gloss: "情人、朋友。",
          },
          {
            jp: "お金　土地",
            reading: "おかね　とち",
            gloss: "錢、地。",
          },
        ],
      },
      {
        id: "money",
        title: "錢同戶口",
        chip: "戶口",
        startSec: 133,
        endSec: 163,
        lines: [
          {
            jp: "（家賃）私　払ってる",
            reading: "やちん　わたし　はらってる",
            gloss: "（房租）我付緊。",
            note: "家賃 即房租。払ってる＝払っている。",
          },
          {
            jp: "（食費）私　払ってる",
            reading: "しょくひ　わたし　はらってる",
            gloss: "（伙食）我付緊。",
            note: "食費 即伙食。",
          },
          {
            jp: "（借金）私が返すわ",
            reading: "しゃっきん　わたしが かえすわ",
            gloss: "（欠債）我會還。",
            note: "借金 即欠債。句尾 わ 係女性語氣。",
          },
          {
            jp: "金額は聞いてない",
            reading: "きんがくは きいてない",
            gloss: "金額我可冇聽過。",
            note: "女兒担伙食同欠債，但金額佢冇聽過。",
          },
          {
            jp: "（手続き）私がしといた",
            reading: "てつづき　わたしが しといた",
            gloss: "（手續）我已經辦好。",
            note: "しといた＝しておいた。",
          },
          {
            jp: "（弁護士）私が雇った",
            reading: "べんごし　わたしが やとった",
            gloss: "（律師）我請咗。",
            note: "雇った（やとった）即請咗。",
          },
          {
            jp: "（慰謝料）示談にしとくわ",
            reading: "いしゃりょう　じだんに しとくわ",
            gloss: "（賠償金）我會講好庭外和解。",
            note: "しとく＝しておく，再加女性 わ。",
          },
          {
            jp: "反省はしてない",
            reading: "はんせいは してない",
            gloss: "反省就冇做過。",
            note: "同開頭溫柔「冇你就活唔下去」相反。",
          },
          {
            jp: "娘の口座が一番抜きやすい",
            reading: "むすめの こうざが いちばん ぬきやすい",
            gloss: "女兒個戶口最好掏空。",
            note: "對上前面「最容易搞上牀」。抜く 呢度係抽走錢。",
          },
        ],
      },
    ],
    grammar: [
      {
        title: "かしら／わ",
        detail: "女性語氣。かしら 等於「呢？」，可以係撒嬌，亦可以變成質疑。句尾 わ 亦係女性語氣。",
      },
      {
        title: "ておいて",
        detail: "奪っといて＝奪っておいて。用嚟責備：做完一件事，仲若無其事。",
      },
      {
        title: "愛しき／愛す",
        detail: "演歌同古文先常用。愛しき 係「愛しい」；愛す 係文言形。",
      },
      {
        title: "やすい",
        detail: "加喺動詞後面，表示「好容易就……」。片入面有 抱きやすい、抜きやすい。",
      },
    ],
  },
];

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatSpan(startSec: number, endSec: number): string {
  return `${formatClock(startSec)}–${formatClock(endSec)}`;
}

export function sectionLyricText(section: LessonSection): string {
  return section.lines.map((line) => line.jp).join("\n");
}

export function sectionReadingText(section: LessonSection): string {
  return section.lines.map((line) => line.reading).join("\n");
}

export function lessonLyricText(lesson: VideoLesson): string {
  return lesson.sections.map((section) => sectionLyricText(section)).join("\n\n");
}

export function lessonReadingText(lesson: VideoLesson): string {
  return lesson.sections.map((section) => sectionReadingText(section)).join("\n\n");
}
