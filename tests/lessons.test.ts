import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  LESSONS,
  formatClock,
  formatSpan,
  lessonLyricText,
  sectionLyricText,
} from "../src/data/lessons";
import {
  DECK_TAB_LABEL,
  LESSONS_TAB_LABEL,
  parseHash,
  resolveLessonId,
  urlHashForRoute,
} from "../src/lib/app-route";

const LYRICS = [
  "あなたなしでは生きられない",
  "ねえあい子　愛しき娘",
  "この愛が伝わるかしら",
  "ねえ母さん　本当かしら？",
  "私の男　奪っといて",
  "ねえあい子　愛しき娘",
  "その節は申し訳ない",
  "ねえ母さん　反省してる？",
  "これでもう5度目になるわ",
  "愛する娘の愛す人",
  "当然私も愛したい",
  "倫理観とスカートの裾",
  "捨てたのかしら？",
  "（ユタカ）2個前の彼氏",
  "（アキラ）5個前の彼氏",
  "（ススム）3個前…",
  "でもそれは聞いてない",
  "（エイジ）こないだの彼氏",
  "（ノボル）私のマネージャー",
  "（イサム）高校の担任",
  "当然　聞いてない",
  "娘の彼氏が一番抱きやすい",
  "あなたはすべてを奪ってく",
  "恋人　友人",
  "お金　土地",
  "（家賃）私　払ってる",
  "（食費）私　払ってる",
  "（借金）私が返すわ",
  "金額は聞いてない",
  "（手続き）私がしといた",
  "（弁護士）私が雇った",
  "（慰謝料）示談にしとくわ",
  "反省はしてない",
  "娘の口座が一番抜きやすい",
];

const READINGS = [
  "あなた なしでは いきられない",
  "ねえ あいこ　いとしき むすめ",
  "この あいが つたわる かしら",
  "ねえ かあさん　ほんとう かしら",
  "わたしの おとこ　うばっといて",
  "ねえ あいこ　いとしき むすめ",
  "そのせつは もうしわけない",
  "ねえ かあさん　はんせい してる",
  "これで もう ごどめに なるわ",
  "あいする むすめの あいす ひと",
  "とうぜん わたしも あいしたい",
  "りんりかんと スカートの すそ",
  "すてたの かしら",
  "ゆたか　にこまえの かれし",
  "あきら　ごこまえの かれし",
  "すすむ　さんこまえ",
  "でも それは きいてない",
  "えいじ　こないだの かれし",
  "のぼる　わたしの マネージャー",
  "いさむ　こうこうの たんにん",
  "とうぜん　きいてない",
  "むすめの かれしが いちばん だきやすい",
  "あなたは すべてを うばってく",
  "こいびと　ゆうじん",
  "おかね　とち",
  "やちん　わたし　はらってる",
  "しょくひ　わたし　はらってる",
  "しゃっきん　わたしが かえすわ",
  "きんがくは きいてない",
  "てつづき　わたしが しといた",
  "べんごし　わたしが やとった",
  "いしゃりょう　じだんに しとくわ",
  "はんせいは してない",
  "むすめの こうざが いちばん ぬきやすい",
];

const GLOSSES = [
  "冇咗你就活唔下去。",
  "欸，愛子，我親愛嘅女兒。",
  "呢份愛，你感受唔感受到呢？",
  "欸，媽，你講真㗎？",
  "搶咗我個男人，仲好意思講。",
  "欸，愛子，我親愛嘅女兒。",
  "嗰一次真係對唔住。",
  "欸，媽，你有反省緊未？",
  "呢個已經第五次喇。",
  "我心愛女兒愛上嘅人。",
  "媽媽當然都想愛一下呀。",
  "道德觀同裙襬。",
  "係咪全部都掉咗？",
  "（豐）前前任男友。",
  "（昭）往前數第五任男友。",
  "（進）往前數第三任……",
  "等等，呢個我可冇聽過。",
  "（英二）前陣子嗰個男友。",
  "（升）我嘅經理人。",
  "（勇）高中班主任。",
  "呢個我當然都冇聽過。",
  "女兒嘅男友，最容易搞上牀。",
  "你把我所有嘢都搶走。",
  "情人、朋友。",
  "錢、地。",
  "（房租）我付緊。",
  "（伙食）我付緊。",
  "（欠債）我會還。",
  "金額我可冇聽過。",
  "（手續）我已經辦好。",
  "（律師）我請咗。",
  "（賠償金）我會講好庭外和解。",
  "反省就冇做過。",
  "女兒個戶口最好掏空。",
];

const SPANS: Array<[string, number, number]> = [
  ["開頭", 7, 15],
  ["媽媽扮深情", 15, 25],
  ["女兒拆穿", 25, 37],
  ["假道歉／第五次", 37, 52],
  ["道德觀同裙襬", 52, 74],
  ["男友名單", 74, 117],
  ["最毒嗰句", 117, 133],
  ["錢同戶口", 133, 163],
];

function filesUnder(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...filesUnder(path));
    else found.push(path);
  }
  return found;
}

describe("lesson tab routing", () => {
  it("names the new tab 段落影片教學 and keeps 詞卡", () => {
    assert.equal(LESSONS_TAB_LABEL, "段落影片教學");
    assert.equal(DECK_TAB_LABEL, "詞卡");
    const tabs = readFileSync("src/components/site-tabs.tsx", "utf8");
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    const main = readFileSync("src/main.tsx", "utf8");
    assert.match(tabs, /LESSONS_TAB_LABEL/);
    assert.match(shell, /SiteTabs/);
    assert.match(shell, /LessonPanel/);
    assert.match(shell, /StudyDeck/);
    assert.match(shell, /GrammarPanel/);
    assert.match(main, /AppShell/);
    assert.equal(main.includes("<StudyDeck"), false);
  });

  it("parses hash routes for the deck and a lesson", () => {
    assert.deepEqual(parseHash(""), { tab: "deck" });
    assert.deepEqual(parseHash("#"), { tab: "deck" });
    assert.deepEqual(parseHash("#deck"), { tab: "deck" });
    assert.deepEqual(parseHash("#cards"), { tab: "deck" });
    assert.deepEqual(parseHash("#somewhere-else"), { tab: "deck" });
    assert.deepEqual(parseHash("#lessons"), { tab: "lessons", lessonId: null });
    assert.deepEqual(parseHash("#lesson"), { tab: "lessons", lessonId: null });
    assert.deepEqual(parseHash("#/lessons/"), { tab: "lessons", lessonId: null });
    assert.deepEqual(parseHash("#lessons/anata-nashi"), { tab: "lessons", lessonId: "anata-nashi" });
    assert.deepEqual(parseHash("#lessons/anata-nashi/opening"), { tab: "lessons", lessonId: "anata-nashi" });
    assert.deepEqual(parseHash("#lessons/%E3%81%82"), { tab: "lessons", lessonId: "あ" });
    assert.deepEqual(parseHash("#%"), { tab: "deck" });
  });

  it("round-trips a route into a hash and resolves unknown lessons", () => {
    const lesson = { tab: "lessons" as const, lessonId: "anata-nashi" };
    assert.equal(urlHashForRoute(lesson), "#lessons/anata-nashi");
    assert.deepEqual(parseHash(urlHashForRoute(lesson)), lesson);
    assert.equal(urlHashForRoute({ tab: "deck" }), "");
    assert.deepEqual(parseHash(urlHashForRoute({ tab: "deck" })), { tab: "deck" });
    assert.deepEqual(parseHash(urlHashForRoute({ tab: "lessons", lessonId: null })), {
      tab: "lessons",
      lessonId: null,
    });
    assert.equal(resolveLessonId(null, LESSONS), "anata-nashi");
    assert.equal(resolveLessonId("missing", LESSONS), "anata-nashi");
    assert.equal(resolveLessonId("anata-nashi", LESSONS), "anata-nashi");
    assert.equal(resolveLessonId("x", []), null);
  });
});

describe("first video lesson", () => {
  const lesson = LESSONS[0];

  it("ships one Todaii reel lesson outside the vocab deck", () => {
    assert.ok(lesson);
    assert.equal(LESSONS.length, 1);
    assert.equal(lesson?.id, "anata-nashi");
    assert.equal(lesson?.title, "あなたなしでは生きられない");
    assert.equal(lesson?.reelUrl, "https://www.instagram.com/reel/DgbonFIAVNU/");
    assert.equal(lesson?.embedUrl, "https://www.instagram.com/reel/DgbonFIAVNU/embed");
    assert.equal(lesson?.sourceHandle, "@todaiijapanese.tw");
    assert.equal(lesson?.profileUrl, "https://www.instagram.com/todaiijapanese.tw/");
    assert.equal(lesson?.durationSec, 177);
    assert.equal(lesson?.taughtEndSec, 163);
    assert.deepEqual(lesson?.onScreenTitle, ["媽，我叫妳幫我看男友", "不是叫妳看上我男友啊"]);
    assert.match(lesson?.joke ?? "", /幫你睇住/);
    assert.match(lesson?.joke ?? "", /睇上/);
    assert.match(lesson?.cast ?? "", /粉紅衫係媽媽/);
    assert.match(lesson?.disclaimer ?? "", /Original audio/);
    assert.match(lesson?.disclaimer ?? "", /唔係 Todaii 官方教材/);
    assert.match(lesson?.disclaimer ?? "", /經典演歌/);
    assert.match(lesson?.credit ?? "", /小笠原あい子/);
    assert.match(lesson?.credit ?? "", /須能英会/);
    assert.match(lesson?.credit ?? "", /小笠原佐代子/);
    assert.deepEqual(
      lesson?.grammar.map((point) => point.title),
      ["かしら／わ", "ておいて", "愛しき／愛す", "やすい"],
    );

    const deck = readFileSync("src/data/deck.ts", "utf8");
    assert.equal(deck.includes("anata-nashi"), false);
    assert.equal(deck.includes("段落影片"), false);
    assert.match(deck, /DAILY_PACKS/);
  });

  it("keeps the eight sections, lyrics, readings, and glosses", () => {
    assert.ok(lesson);
    if (!lesson) return;
    assert.deepEqual(
      lesson.sections.map((section) => [section.title, section.startSec, section.endSec]),
      SPANS,
    );
    const lines = lesson.sections.flatMap((section) => section.lines);
    assert.deepEqual(lines.map((line) => line.jp), LYRICS);
    assert.deepEqual(lines.map((line) => line.reading), READINGS);
    assert.deepEqual(lines.map((line) => line.gloss), GLOSSES);
    assert.equal(new Set(lesson.sections.map((section) => section.id)).size, lesson.sections.length);
    for (const section of lesson.sections) {
      assert.ok(section.endSec > section.startSec, section.id);
      assert.ok(section.endSec <= lesson.taughtEndSec, section.id);
    }
    const notes = lines.map((line) => line.note ?? "").join("\n");
    for (const phrase of [
      "なしでは",
      "沒有妳，我活不下去",
      "愛しき",
      "愛しい",
      "かしら",
      "女性用語",
      "質疑",
      "奪っておいて",
      "若無其事",
      "その節は",
      "假客氣",
      "している",
      "度目",
      "女性語氣",
      "文言形",
      "短裙",
      "N個前",
      "前前任",
      "この間",
      "經理人",
      "高中班主任",
      "輕輕帶過",
      "やすい",
      "搞上牀",
      "奪っていく",
      "払っている",
      "女兒担伙食同欠債",
      "しておいた",
      "やとった",
      "しておく",
      "抽走錢",
    ]) {
      assert.equal(notes.includes(phrase), true, phrase);
    }
    assert.equal(JSON.stringify(lesson).includes("FBTW50"), false);
    assert.equal(lessonLyricText(lesson).includes(LYRICS[0] ?? ""), true);
    assert.equal(sectionLyricText(lesson.sections[0]!).split("\n").length, 1);
  });

  it("formats approximate timestamps", () => {
    assert.equal(formatClock(0), "0:00");
    assert.equal(formatClock(7), "0:07");
    assert.equal(formatClock(75), "1:15");
    assert.equal(formatSpan(7, 15), "0:07–0:15");
    assert.equal(formatSpan(133, 163), "2:13–2:43");
    assert.equal(formatSpan(-4, 5), "0:00–0:05");
  });

  it("does not bundle reel media or speaking drills", () => {
    const panel = readFileSync("src/components/lesson-panel.tsx", "utf8");
    assert.equal(panel.includes("<img"), false);
    assert.equal(panel.includes("cdninstagram"), false);
    assert.equal(/朗讀|跟住讀|練習講|口語練習/.test(panel), false);
    const srcMedia = filesUnder("src").filter((file) => /\.(png|jpe?g|gif|webp|mp4|webm|mov|m4v)$/i.test(file));
    const videos = [...filesUnder("src"), ...filesUnder("public")].filter((file) => /\.(mp4|webm|mov|m4v)$/i.test(file));
    assert.deepEqual(srcMedia, []);
    assert.deepEqual(videos, []);
  });
});
