import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JsonTemplate } from "../src/components/json-template";
import { LESSON_TEMPLATE_JSON, VOCAB_TEMPLATE_JSON } from "../src/data/templates";
import { parseStoredBatches } from "../src/lib/batches";
import { parseImport, takeNewWords } from "../src/lib/import-deck";
import { embedForVideoUrl, parseLessonImport } from "../src/lib/import-lesson";
import { mergeImportedLessons, parseStoredLessons, readImportedLessons, saveImportedLessons } from "../src/lib/lesson-store";
import type { KeyValueStore } from "../src/lib/study-place";

function memoryStore(): KeyValueStore & { raw: () => string } {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    raw: () => values.get("kotoba-notes.lessons.v1") ?? "",
  };
}

const line = { jp: "これ、見る？", reading: "これ みる", gloss: "睇唔睇呢個？" };

describe("lesson JSON upload", () => {
  it("accepts the visible template and the downloadable file", () => {
    assert.equal(readFileSync("public/lesson-template.json", "utf8").trim(), LESSON_TEMPLATE_JSON.trim());
    const parsed = parseLessonImport(LESSON_TEMPLATE_JSON);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.lessons.length, 1);
    const lesson = parsed.lessons[0];
    assert.ok(lesson);
    assert.equal(lesson?.title, "見る");
    assert.equal(lesson?.gloss, "睇");
    assert.equal(lesson?.listLabel, "睇");
    assert.equal(lesson?.id.startsWith("user-"), true);
    assert.equal(lesson?.reelUrl, "https://example.com/video");
    assert.equal(lesson?.embedUrl, "");
    assert.equal(lesson?.sections.length, 1);
    assert.equal(lesson?.sections[0]?.lines[0]?.reading, "これ みる");
    assert.equal(lesson?.sections[0]?.lines[0]?.gloss, "睇唔睇呢個？");
    assert.equal(lesson?.grammar[0]?.title, "見る");
    assert.equal(lesson?.grammar[0]?.detail, "睇。辞書形。");
  });

  it("fills defaults when decorative fields are omitted", () => {
    const parsed = parseLessonImport(JSON.stringify({ title: "テスト", sections: [{ title: "開頭", lines: [line] }] }));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const lesson = parsed.lessons[0];
    assert.equal(lesson?.listLabel, "テスト");
    assert.equal(lesson?.gloss, "");
    assert.equal(lesson?.joke, "");
    assert.equal(lesson?.reelUrl, "");
    assert.equal(lesson?.profileUrl, "");
    assert.equal(lesson?.onScreenTitle.length, 0);
    assert.equal(lesson?.grammar.length, 0);
    assert.equal(lesson?.sections[0]?.chip, "開頭");
    assert.equal(lesson?.durationSec, 0);
  });

  it("keeps an Instagram reel link and derives its embed", () => {
    const reel = "https://www.instagram.com/reel/DgbonFIAVNU/";
    assert.equal(embedForVideoUrl(reel), "https://www.instagram.com/reel/DgbonFIAVNU/embed");
    assert.equal(embedForVideoUrl("https://example.com/video"), "");
    const parsed = parseLessonImport(
      JSON.stringify({
        id: "anata-nashi",
        title: "あなたなしでは",
        reelUrl: reel,
        sections: [{ title: "開頭", startSec: 7, endSec: 15, lines: [line] }],
        grammar: [{ title: "なしでは", detail: "冇咗就。" }],
      }),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.lessons[0]?.id, "user-anata-nashi");
    assert.equal(parsed.lessons[0]?.embedUrl, "https://www.instagram.com/reel/DgbonFIAVNU/embed");
    assert.equal(parsed.lessons[0]?.sections[0]?.startSec, 7);
    assert.equal(parsed.lessons[0]?.durationSec, 15);
  });

  it("rejects vocab JSON, bad links, and broken lessons", () => {
    const vocab = parseLessonImport(VOCAB_TEMPLATE_JSON);
    assert.equal(vocab.ok, false);
    if (!vocab.ok) {
      assert.equal(vocab.kind, "vocab");
      assert.match(vocab.errors[0] ?? "", /匯入/);
    }
    const script = parseLessonImport(JSON.stringify({ title: "あ", sourceUrl: "javascript:alert(1)", sections: [{ title: "a", lines: [line] }] }));
    assert.equal(script.ok, false);
    if (!script.ok) assert.match(script.errors.join(" "), /http/);
    const broken = parseLessonImport("{");
    assert.equal(broken.ok, false);
    if (!broken.ok) assert.match(broken.errors[0] ?? "", /JSON/);
    const empty = parseLessonImport(JSON.stringify({ title: "あ", sections: [] }));
    assert.equal(empty.ok, false);
    if (!empty.ok) assert.match(empty.errors.join(" "), /sections/);
  });

  it("stores uploaded lessons in the browser store and updates the same lesson", () => {
    const parsed = parseLessonImport(LESSON_TEMPLATE_JSON);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const store = memoryStore();
    const first = mergeImportedLessons([], parsed.lessons);
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.added, 1);
    assert.equal(saveImportedLessons(first.lessons, store), true);
    assert.equal(readImportedLessons(store).length, 1);
    const again = mergeImportedLessons(readImportedLessons(store), parsed.lessons);
    assert.equal(again.ok, true);
    if (!again.ok) return;
    assert.equal(again.updated, 1);
    assert.equal(again.lessons.length, 1);
    assert.equal(parseStoredLessons(store.raw())[0]?.title, "見る");
    assert.equal(parseStoredLessons("{").length, 0);
    assert.equal(parseStoredLessons(JSON.stringify([{ id: "anata-nashi", title: "x", sections: [] }])).length, 0);
  });
});

describe("vocab template", () => {
  it("matches the downloadable file and keeps optional examples", () => {
    assert.equal(readFileSync("public/vocab-template.json", "utf8").trim(), VOCAB_TEMPLATE_JSON.trim());
    const parsed = parseImport(VOCAB_TEMPLATE_JSON);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.date, "2026-12-03");
    assert.equal(parsed.theme, "便利店");
    assert.deepEqual(parsed.words[0], {
      word: "見る",
      reading: "みる",
      type: "動詞",
      meaning: "睇",
      example: "このアニメ、見る？",
      exampleMeaning: "睇唔睇呢套動畫？",
    });
  });

  it("still accepts a word without example fields", () => {
    const parsed = parseImport(JSON.stringify({ words: [{ word: "袋", reading: "ふくろ", type: "名詞", meaning: "袋", example: "" }] }));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.deepEqual(parsed.words, [{ word: "袋", reading: "ふくろ", type: "名詞", meaning: "袋" }]);
    const fresh = takeNewWords([], [{ word: "袋", reading: "ふくろ", type: "名詞", meaning: "袋", example: "袋はどこ？", exampleMeaning: "袋喺邊？" }]);
    assert.equal(fresh.fresh[0]?.example, "袋はどこ？");
    const duplicate = takeNewWords(fresh.fresh, [{ word: "袋", reading: "ふくろ", type: "名詞", meaning: "袋", example: "別の例。", exampleMeaning: "另一句。" }]);
    assert.equal(duplicate.skipped, 1);
    const stored = parseStoredBatches(
      JSON.stringify([
        {
          id: "batch",
          importedAt: "",
          words: [{ id: "batch-0", word: "袋", reading: "ふくろ", type: "名詞", meaning: "袋", example: "袋はどこ？", exampleMeaning: "袋喺邊？" }],
        },
      ]),
    );
    assert.equal(stored[0]?.words[0]?.example, "袋はどこ？");
    assert.equal(stored[0]?.words[0]?.exampleMeaning, "袋喺邊？");
  });
});

describe("json templates", () => {
  it("keeps the title and stays collapsed until opened", () => {
    const html = renderToStaticMarkup(
      createElement(JsonTemplate, {
        id: "vocab-json-template",
        title: "詞卡 JSON 模版",
        hint: "複製呢段",
        json: '{\n  "word": "見る"\n}',
        downloadHref: "vocab-template.json",
      }),
    );
    assert.match(html, /詞卡 JSON 模版/);
    assert.match(html, /打開/);
    assert.match(html, /aria-expanded="false"/);
    assert.equal(html.includes("見る"), false);
    assert.equal(html.includes("複製模版"), false);
    assert.equal(html.includes("下載"), false);
    const source = readFileSync("src/components/json-template.tsx", "utf8");
    assert.match(source, /收起/);
    assert.match(source, /useState\(false\)/);
  });
});

describe("upload surfaces", () => {
  it("leaves the card import button as a file picker and adds templates plus lesson upload", () => {
    const deck = readFileSync("src/components/study-deck.tsx", "utf8");
    const panel = readFileSync("src/components/lesson-panel.tsx", "utf8");
    assert.match(deck, /匯入/);
    assert.match(deck, /parseImport/);
    assert.match(deck, /type="file"/);
    assert.match(deck, /詞卡 JSON 模版/);
    assert.equal(deck.includes("<textarea"), false);
    assert.equal(deck.includes("parseLessonImport"), false);
    assert.equal(deck.includes("saveImportedLessons"), false);
    assert.match(panel, /上載課堂/);
    assert.match(panel, /parseLessonImport/);
    assert.match(panel, /課堂 JSON 模版/);
    assert.match(panel, /type="file"/);
    assert.equal(panel.includes("saveImportBatches"), false);
    assert.equal(/getUserMedia|MediaRecorder|跟讀|跟住讀|朗讀|練習講|口語練習/.test(`${deck}\n${panel}`), false);
  });
});
