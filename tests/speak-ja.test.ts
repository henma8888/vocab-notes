import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LessonPanel } from "../src/components/lesson-panel";
import { JapaneseSpeechProvider } from "../src/components/speak-button";
import { StudyDeck } from "../src/components/study-deck";
import { LESSONS } from "../src/data/lessons";
import { deckShortcutAction } from "../src/lib/deck-keys";
import {
  createJapanesePlayer,
  createSpeechPort,
  isJapaneseLang,
  JA_LANG,
  lessonLineToSpeak,
  lessonSectionToSpeak,
  preferredJapaneseVoice,
  releaseJapanesePlayer,
  SPEAK_UNAVAILABLE_NOTE,
  speakAriaLabel,
  speechSupport,
  spokenJapanese,
  vocabWordToSpeak,
  type JapaneseVoice,
  type SpeechPort,
  type UtteranceLike,
} from "../src/lib/speak-ja";

const KYOKO: JapaneseVoice = { lang: "ja-JP", name: "Kyoko", localService: true, default: true, voiceURI: "kyoko" };

function render(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

describe("Japanese voice choice", () => {
  it("accepts ja and ja-JP, including underscores", () => {
    assert.equal(isJapaneseLang("ja-JP"), true);
    assert.equal(isJapaneseLang("JA_jp"), true);
    assert.equal(isJapaneseLang("ja"), true);
    assert.equal(isJapaneseLang("en-US"), false);
    assert.equal(isJapaneseLang("zh-TW"), false);
    assert.equal(isJapaneseLang("jpn"), false);
  });

  it("prefers a local ja-JP voice over a generic or remote Japanese voice", () => {
    const chosen = preferredJapaneseVoice([
      { lang: "en-US", name: "Samantha", localService: true, default: true },
      { lang: "ja", name: "Japanese" },
      { lang: "ja-JP", name: "Remote", localService: false },
      { lang: "ja-JP", name: "Kyoko", localService: true },
    ]);
    assert.equal(chosen?.name, "Kyoko");
    assert.equal(preferredJapaneseVoice([{ lang: "en-US", name: "Samantha" }]), null);
  });

  it("reports ready, pending, missing voice, and no speech engine", () => {
    assert.equal(speechSupport({ supported: false, voices: [KYOKO], voicesSettled: true }), "unsupported");
    assert.equal(speechSupport({ supported: true, voices: [], voicesSettled: false }), "pending");
    assert.equal(speechSupport({ supported: true, voices: [{ lang: "en-US" }], voicesSettled: false }), "pending");
    assert.equal(speechSupport({ supported: true, voices: [], voicesSettled: true }), "no-voice");
    assert.equal(speechSupport({ supported: true, voices: [KYOKO], voicesSettled: true }), "ready");
  });
});

describe("what gets spoken", () => {
  const lesson = LESSONS[0];
  const line = lesson?.sections[0]?.lines[0];
  const section = lesson?.sections.find((item) => item.id === "devotion");

  it("speaks the Japanese word or lyric, not the kana reading", () => {
    assert.ok(line);
    assert.ok(section);
    if (!line || !section) return;
    assert.equal(lessonLineToSpeak(line), line.jp);
    assert.notEqual(lessonLineToSpeak(line), line.reading);
    assert.equal(spokenJapanese(`  ${line.jp}  `), line.jp);
    const spokenSection = lessonSectionToSpeak(section);
    assert.match(spokenSection, /^ねえあい子　愛しき娘。この愛が伝わるかしら$/);
    assert.equal(spokenSection.includes(section.lines[0]?.reading ?? "missing"), false);
    assert.equal(vocabWordToSpeak({ word: "見る" }), "見る");
    assert.equal(spokenJapanese(""), "");
    assert.equal(spokenJapanese("  \n  "), "");
    assert.equal(speakAriaLabel(line.jp, false), `讀出 ${line.jp}`);
    assert.equal(speakAriaLabel("開頭", true), "停止讀出 開頭");
  });
});

describe("playback", () => {
  function harness(voices: JapaneseVoice[] = [KYOKO]) {
    const events: string[] = [];
    const queued: Array<() => void> = [];
    let current: UtteranceLike | null = null;
    const synth = {
      speaking: false,
      pending: false,
      speak(utterance: UtteranceLike) {
        events.push(`speak:${utterance.text}:${utterance.lang}:${utterance.voice?.lang ?? ""}`);
        this.speaking = true;
        current = utterance;
      },
      cancel() {
        events.push("cancel");
        this.speaking = false;
        const utterance = current;
        current = null;
        utterance?.onerror?.({ error: "canceled" });
      },
      getVoices: () => voices,
      addEventListener() {},
      removeEventListener() {},
    };
    const port = createSpeechPort(synth, {
      createUtterance: (text) => ({ text, lang: "", voice: null, onend: null, onerror: null }),
      later: (callback) => {
        queued.push(callback);
        return () => undefined;
      },
      keepAlive: false,
    });
    const player = createJapanesePlayer(port);
    return {
      events,
      player,
      queued,
      synth,
      current: () => current,
    };
  }

  it("starts Japanese speech, replaces the current utterance, and stops on a second tap", () => {
    const { events, player, current } = harness();
    assert.equal(player.toggle("card-1", "  見る  "), "started");
    assert.equal(player.playingId(), "card-1");
    assert.deepEqual(events, [`cancel`, `speak:見る:${JA_LANG}:${JA_LANG}`]);

    assert.equal(player.toggle("card-2", "行く"), "started");
    assert.equal(player.playingId(), "card-2");
    assert.deepEqual(events.slice(2), [`cancel`, `speak:行く:${JA_LANG}:${JA_LANG}`]);

    current()?.onend?.();
    assert.equal(player.playingId(), null);

    assert.equal(player.toggle("card-2", "行く"), "started");
    assert.equal(player.toggle("card-2", "行く"), "stopped");
    assert.equal(player.playingId(), null);
    assert.equal(events.at(-1), "cancel");
    assert.equal(events.filter((event) => event.startsWith("speak:行く")).length, 2);
  });

  it("ignores an interrupted utterance after a newer one has started", () => {
    const { player, current } = harness();
    player.toggle("a", "見る");
    const first = current();
    player.toggle("b", "行く");
    first?.onerror?.({ error: "interrupted" });
    first?.onend?.();
    assert.equal(player.playingId(), "b");
  });

  it("clears the playing button when speech fails", () => {
    const { player, current } = harness();
    player.toggle("a", "見る");
    current()?.onerror?.({ error: "synthesis-failed" });
    assert.equal(player.playingId(), null);
  });

  it("still speaks ja-JP when the chosen voice cannot be assigned", () => {
    const events: string[] = [];
    const synth = {
      speaking: false,
      pending: false,
      speak(utterance: UtteranceLike) {
        events.push(`${utterance.text}:${utterance.lang}:${utterance.voice?.lang ?? ""}`);
        this.speaking = true;
      },
      cancel() {},
      getVoices: () => [KYOKO],
      addEventListener() {},
      removeEventListener() {},
    };
    const player = createJapanesePlayer(
      createSpeechPort(synth, {
        createUtterance: (text) => {
          const utterance: UtteranceLike = { text, lang: "", voice: null, onend: null, onerror: null };
          Object.defineProperty(utterance, "voice", {
            configurable: true,
            get: () => null,
            set() {
              throw new Error("bad voice");
            },
          });
          return utterance;
        },
        later: () => () => undefined,
        keepAlive: false,
      }),
    );
    assert.equal(player.toggle("a", "見る"), "started");
    assert.deepEqual(events, [`見る:${JA_LANG}:`]);
    assert.equal(player.playingId(), "a");
  });

  it("retries once when the browser drops speech right after cancel", () => {
    const events: string[] = [];
    const queued: Array<() => void> = [];
    const synth = {
      speaking: false,
      pending: false,
      speak(utterance: UtteranceLike) {
        events.push(utterance.text);
      },
      cancel() {},
      getVoices: () => [KYOKO],
      addEventListener() {},
      removeEventListener() {},
    };
    const player = createJapanesePlayer(
      createSpeechPort(synth, {
        createUtterance: (text) => ({ text, lang: "", voice: null, onend: null, onerror: null }),
        later: (callback) => {
          queued.push(callback);
          return () => undefined;
        },
        keepAlive: false,
      }),
    );
    player.toggle("a", "見る");
    assert.deepEqual(events, ["見る"]);
    queued.at(-1)?.();
    assert.deepEqual(events, ["見る", "見る"]);
    player.stop();
    queued.at(-1)?.();
    assert.deepEqual(events, ["見る", "見る"]);
  });

  it("does not speak without a Japanese voice or without text", () => {
    const silent = harness([]);
    assert.equal(silent.player.support(), "pending");
    assert.equal(silent.player.toggle("a", "見る"), "pending");
    assert.deepEqual(silent.events, []);

    const english = harness([{ lang: "en-US", name: "Samantha", default: true }]);
    assert.equal(english.player.support(), "no-voice");
    assert.equal(english.player.toggle("a", "見る"), "no-voice");
    assert.deepEqual(english.events, []);

    const settled: SpeechPort = {
      supported: true,
      getVoices: () => [{ lang: "en-US", name: "Samantha" }],
      voicesSettled: () => true,
      cancel() {},
      speak() {
        throw new Error("should not speak");
      },
      subscribeVoices: () => () => undefined,
      dispose() {},
    };
    const player = createJapanesePlayer(settled);
    assert.equal(player.support(), "no-voice");
    assert.equal(player.toggle("a", "見る"), "no-voice");
    assert.equal(player.toggle("a", "   "), "ignored");
  });
});

describe("deck shortcuts leave the listen button alone", () => {
  const button = { tagName: "BUTTON", isContentEditable: false, role: null };
  const card = { tagName: "DIV", isContentEditable: false, role: "button" };
  const page = { tagName: "DIV", isContentEditable: false, role: null };

  it("keeps arrows and space, and does not flip when the listen button is focused", () => {
    assert.equal(deckShortcutAction("ArrowRight", "card", page), "next");
    assert.equal(deckShortcutAction("ArrowLeft", "card", page), "previous");
    assert.equal(deckShortcutAction(" ", "card", page), "flip");
    assert.equal(deckShortcutAction("Enter", "card", page), "flip");
    assert.equal(deckShortcutAction(" ", "card", button), null);
    assert.equal(deckShortcutAction("Enter", "card", button), null);
    assert.equal(deckShortcutAction(" ", "card", card), null);
    assert.equal(deckShortcutAction("ArrowRight", "card", button), "next");
    assert.equal(deckShortcutAction(" ", "list", page), null);
    assert.equal(deckShortcutAction("ArrowRight", "list", page), null);
    assert.equal(deckShortcutAction(" ", "card", { tagName: "INPUT", isContentEditable: false, role: null }), null);
    assert.equal(deckShortcutAction("k", "card", page), null);
  });
});

describe("listen controls in the notebook", () => {
  const listeners = new Set<() => void>();

  afterEach(() => {
    releaseJapanesePlayer();
    listeners.clear();
  });

  function installSpeech(voices: JapaneseVoice[]) {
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
        location: { hash: "#lessons/anata-nashi", pathname: "/vocab-notes/", search: "" },
        addEventListener() {},
        removeEventListener() {},
        matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
        getSelection: () => ({ toString: () => "" }),
      },
      localStorage: { getItem: () => "", setItem() {}, removeItem() {} },
    });
    releaseJapanesePlayer();
  }

  it("places a listen button beside lesson readings and keeps copy chips", () => {
    installSpeech([KYOKO]);
    const lesson = LESSONS[0];
    assert.ok(lesson);
    if (!lesson) return;
    const html = render(
      createElement(JapaneseSpeechProvider, {
        children: createElement(LessonPanel, {
          route: { tab: "lessons", lessonId: "anata-nashi" },
          onNavigate: () => undefined,
        }),
      }),
    );
    const lineCount = lesson.sections.reduce((total, section) => total + section.lines.length, 0);
    const labels = html.match(/aria-label="讀出 /g) ?? [];
    assert.equal(labels.length, lineCount + lesson.sections.length);
    const readingAt = html.indexOf("あなた なしでは いきられない");
    const speakAt = html.indexOf('aria-label="讀出 あなたなしでは生きられない"');
    assert.ok(readingAt >= 0 && speakAt > readingAt);
    assert.ok(speakAt - readingAt < 500);
    assert.match(html, /aria-label="讀出 開頭"/);
    assert.match(html, /複製歌詞/);
    assert.match(html, /複製全部讀音/);
    assert.match(html, /aria-label="複製開頭讀音"/);
    assert.equal(html.includes(SPEAK_UNAVAILABLE_NOTE), false);
    assert.equal(/跟讀|跟住讀|朗讀|練習講|口語練習|getUserMedia|MediaRecorder/.test(html), false);
  });

  it("places a listen button beside the study-card reading and keeps copy actions", () => {
    installSpeech([KYOKO]);
    const html = render(createElement(JapaneseSpeechProvider, { children: createElement(StudyDeck, { active: true }) }));
    const readingAt = html.indexOf("おもしろい");
    const speakAt = html.indexOf('aria-label="讀出 面白い"');
    assert.ok(readingAt >= 0 && speakAt > readingAt);
    assert.match(html, /複製詞語/);
    assert.match(html, /複製讀音/);
    assert.equal(/跟讀|getUserMedia|MediaRecorder/.test(html), false);
  });

  it("hides the listen button until a Japanese voice is known", () => {
    installSpeech([]);
    const html = render(
      createElement(JapaneseSpeechProvider, {
        children: createElement(LessonPanel, {
          route: { tab: "lessons", lessonId: "anata-nashi" },
          onNavigate: () => undefined,
        }),
      }),
    );
    assert.equal(html.includes("aria-label=\"讀出 "), false);
    assert.equal(html.includes(SPEAK_UNAVAILABLE_NOTE), false);
    assert.match(html, /複製歌詞/);
  });

  it("wires the deck list, the card, and the lesson lines to the spoken Japanese", () => {
    const deck = readFileSync("src/components/study-deck.tsx", "utf8");
    const panel = readFileSync("src/components/lesson-panel.tsx", "utf8");
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    const button = readFileSync("src/components/speak-button.tsx", "utf8");
    assert.match(deck, /text=\{vocabWordToSpeak\(item\)\}/);
    assert.match(deck, /text=\{vocabWordToSpeak\(card\)\}/);
    assert.match(deck, /deckShortcutAction/);
    assert.match(deck, /isSpeakControl/);
    assert.match(panel, /text=\{lessonLineToSpeak\(line\)\}/);
    assert.match(panel, /text=\{lessonSectionToSpeak\(section\)\}/);
    assert.match(shell, /JapaneseSpeechProvider/);
    assert.match(button, /SPEAK_UNAVAILABLE_NOTE/);
    assert.match(button, /data-speak-control/);
    assert.equal(/getUserMedia|MediaRecorder|webkitSpeechRecognition|跟讀|朗讀/.test(`${deck}\n${panel}\n${button}`), false);
  });
});
