import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GrammarPanel } from "../src/components/grammar-panel";
import { JapaneseSpeechProvider } from "../src/components/speak-button";
import { BUILTIN_CARDS } from "../src/data/deck";
import { GRAMMAR_EXAMPLES, grammarPieceText } from "../src/data/grammar";
import {
  DECK_TAB_LABEL,
  GRAMMAR_TAB_LABEL,
  LESSONS_TAB_LABEL,
  parseHash,
  urlHashForRoute,
} from "../src/lib/app-route";
import { releaseJapanesePlayer, SPEAK_UNAVAILABLE_NOTE } from "../src/lib/speak-ja";

const KYOKO = { lang: "ja-JP", name: "Kyoko", localService: true, default: true, voiceURI: "kyoko" };

function render(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

describe("grammar tab routing", () => {
  it("names the grammar tab and keeps the existing tabs", () => {
    assert.equal(GRAMMAR_TAB_LABEL, "文法分拆");
    assert.equal(DECK_TAB_LABEL, "詞卡");
    assert.equal(LESSONS_TAB_LABEL, "段落影片教學");
    const tabs = readFileSync("src/components/site-tabs.tsx", "utf8");
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    assert.match(tabs, /GRAMMAR_TAB_LABEL/);
    assert.match(tabs, /grid-cols-3/);
    assert.match(shell, /GrammarPanel/);
    assert.match(shell, /LessonPanel/);
    assert.match(shell, /StudyDeck/);
  });

  it("parses the grammar hash and round-trips it", () => {
    assert.deepEqual(parseHash("#grammar"), { tab: "grammar" });
    assert.deepEqual(parseHash("#/grammar"), { tab: "grammar" });
    assert.deepEqual(parseHash("#grammar/"), { tab: "grammar" });
    assert.equal(urlHashForRoute({ tab: "grammar" }), "#grammar");
    assert.deepEqual(parseHash(urlHashForRoute({ tab: "grammar" })), { tab: "grammar" });
    assert.deepEqual(parseHash("#lessons"), { tab: "lessons", lessonId: null });
    assert.deepEqual(parseHash(""), { tab: "deck" });
  });
});

describe("grammar examples from the deck", () => {
  it("keeps a small set of spoken grammar points", () => {
    assert.ok(GRAMMAR_EXAMPLES.length >= 6 && GRAMMAR_EXAMPLES.length <= 8);
    assert.deepEqual(
      GRAMMAR_EXAMPLES.map((example) => example.pattern),
      ["てる", "の", "ね", "よ", "そう", "んだ", "しかない", "てた"],
    );
    assert.equal(new Set(GRAMMAR_EXAMPLES.map((example) => example.id)).size, GRAMMAR_EXAMPLES.length);
    assert.equal(new Set(GRAMMAR_EXAMPLES.map((example) => example.sentence)).size, GRAMMAR_EXAMPLES.length);
  });

  it("uses only real builtin card examples and breaks each sentence into pieces", () => {
    const byExample = new Map(BUILTIN_CARDS.map((card) => [card.example, card]));
    for (const example of GRAMMAR_EXAMPLES) {
      const card = byExample.get(example.sentence);
      assert.ok(card, `${example.sentence} is not a builtin card example`);
      assert.ok((card?.exampleMeaning ?? "").length > 0, example.sentence);
      assert.equal(grammarPieceText(example), example.sentence, example.id);
      assert.ok(example.pieces.length >= 2, example.id);
      assert.match(example.reading, /[ぁ-ん]/);
      assert.match(example.note, /[\u4e00-\u9fff]/);
      for (const piece of example.pieces) {
        assert.ok(piece.jp.length > 0, example.id);
        assert.match(piece.role, /[\u4e00-\u9fff]/);
        if (piece.reading) assert.match(piece.reading, /[ぁ-んァ-ン]/);
      }
    }
    const sentences = GRAMMAR_EXAMPLES.map((example) => example.sentence);
    assert.equal(sentences.includes("何を隠してるの？"), true);
    assert.equal(sentences.includes("なぜ言わないの？"), true);
    assert.equal(sentences.includes("この話、面白いね。"), true);
    assert.equal(sentences.includes("外、寒いよ。"), true);
    assert.equal(sentences.includes("いただきます。おいしそう。"), true);
    assert.equal(sentences.includes("これ、好きなんだ。"), true);
    assert.equal(sentences.includes("やるしかない。"), true);
    assert.equal(sentences.includes("ずっと待ってた。"), true);
  });

  it("does not rewrite deck data or add speaking drills", () => {
    const deck = readFileSync("src/data/deck.ts", "utf8");
    const panel = readFileSync("src/components/grammar-panel.tsx", "utf8");
    const study = readFileSync("src/components/study-deck.tsx", "utf8");
    assert.equal(deck.includes("GRAMMAR_EXAMPLES"), false);
    assert.match(study, /匯入/);
    assert.match(study, /data-testid="import-file"/);
    assert.match(panel, /select-text/);
    assert.match(panel, /SpeakButton/);
    assert.equal(/getUserMedia|MediaRecorder|webkitSpeechRecognition|跟讀|跟住讀|朗讀|練習講|口語練習/.test(panel), false);
  });
});

describe("grammar page markup", () => {
  const listeners = new Set<() => void>();

  afterEach(() => {
    releaseJapanesePlayer();
    listeners.clear();
  });

  function installSpeech(voices: typeof KYOKO[]) {
    const speechSynthesis = {
      speaking: false,
      pending: false,
      paused: false,
      speak() {},
      cancel() {},
      pause() {},
      resume() {},
      getVoices: () => voices,
      addEventListener(_type: string, listener: () => void) {
        listeners.add(listener);
      },
      removeEventListener(_type: string, listener: () => void) {
        listeners.delete(listener);
      },
    };
    Object.assign(globalThis, {
      window: {
        speechSynthesis,
        location: { hash: "#grammar", pathname: "/vocab-notes/", search: "" },
        addEventListener() {},
        removeEventListener() {},
        matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
        getSelection: () => ({ toString: () => "" }),
      },
      localStorage: { getItem: () => "", setItem() {}, removeItem() {} },
    });
    releaseJapanesePlayer();
  }

  it("renders breakdowns, Cantonese glosses, and listen buttons", () => {
    installSpeech([KYOKO]);
    const html = render(createElement(JapaneseSpeechProvider, { children: createElement(GrammarPanel) }));
    assert.match(html, /id="panel-grammar"/);
    assert.match(html, /用詞卡例句拆開睇文法/);
    for (const example of GRAMMAR_EXAMPLES) {
      const card = BUILTIN_CARDS.find((item) => item.example === example.sentence);
      assert.ok(card);
      assert.equal(html.includes(example.sentence), true, example.sentence);
      assert.equal(html.includes(example.reading), true, example.reading);
      assert.equal(html.includes(card?.exampleMeaning ?? "missing"), true, example.sentence);
      assert.match(html, new RegExp(`aria-label="讀出 ${example.sentence.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
      assert.match(html, new RegExp(`aria-label="複製例句 ${example.sentence.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
      for (const piece of example.pieces) {
        assert.equal(html.includes(piece.jp), true, piece.jp);
        assert.equal(html.includes(piece.role), true, piece.role);
      }
    }
    assert.equal(html.includes("select-text"), true);
    assert.equal(html.includes(SPEAK_UNAVAILABLE_NOTE), false);
    assert.equal(/跟讀|跟住讀|朗讀|練習講|口語練習|getUserMedia|MediaRecorder/.test(html), false);
  });
});
