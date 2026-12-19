import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JapaneseSpeechProvider } from "../src/components/speak-button";
import { StudyDeck } from "../src/components/study-deck";
import { BUILTIN_CARDS } from "../src/data/deck";
import { englishGloss, englishGlossCount } from "../src/data/english-gloss";
import {
  createReadAloud,
  englishGapNote,
  findCardIndex,
  formatRate,
  isCantoneseLang,
  isEnglishLang,
  isMandarinLang,
  missingVoiceNote,
  nearestReadRate,
  parseReadAloudPrefs,
  preferredCantoneseVoice,
  preferredEnglishVoice,
  preferredMandarinVoice,
  READ_ALOUD_HINT,
  READ_ALOUD_KEY,
  readReadAloudPrefs,
  resolveReadCursor,
  resumeNote,
  stepReadRate,
  translationLine,
  writeReadAloudPrefs,
  type ReadCursor,
  type TranslationLang,
} from "../src/lib/read-aloud";
import {
  createJapanesePlayer,
  createSpeechPort,
  JA_LANG,
  releaseJapanesePlayer,
  type JapaneseVoice,
  type UtteranceLike,
} from "../src/lib/speak-ja";
import { STUDY_PLACE_KEY, type CardIdentity, type KeyValueStore } from "../src/lib/study-place";

const KYOKO: JapaneseVoice = { lang: "ja-JP", name: "Kyoko", localService: true, default: true, voiceURI: "kyoko" };
const SINJI: JapaneseVoice = { lang: "zh-HK", name: "Sinji", localService: true, voiceURI: "sinji" };
const TING: JapaneseVoice = { lang: "zh-CN", name: "Ting-Ting", localService: true, voiceURI: "ting" };
const MEIJIA: JapaneseVoice = { lang: "zh-TW", name: "Mei-Jia", localService: true, voiceURI: "meijia" };
const SAMANTHA: JapaneseVoice = { lang: "en-US", name: "Samantha", localService: true, default: true, voiceURI: "samantha" };

const miru: CardIdentity = { id: "b29", word: "見る", reading: "みる", type: "動詞", meaning: "睇" };
const iku: CardIdentity = { id: "b30", word: "行く", reading: "いく", type: "動詞", meaning: "去" };
const omoshiroi: CardIdentity = { id: "b01", word: "面白い", reading: "おもしろい", type: "い形容詞", meaning: "有趣" };

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { raw: (key: string) => string | null } {
  const values = { ...initial };
  return {
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => {
      values[key] = value;
    },
    raw: (key) => values[key] ?? null,
  };
}

function cursor(card: CardIdentity, index: number): ReadCursor {
  return {
    cardId: card.id,
    word: card.word,
    reading: card.reading,
    type: card.type,
    meaning: card.meaning,
    index,
  };
}

function render(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

describe("translation voices", () => {
  it("treats zh-HK and yue as Cantonese, and keeps Mandarin and English apart", () => {
    assert.equal(isCantoneseLang("zh-HK"), true);
    assert.equal(isCantoneseLang("zh_HK"), true);
    assert.equal(isCantoneseLang("yue-Hant-HK"), true);
    assert.equal(isCantoneseLang("zh-TW"), false);
    assert.equal(isCantoneseLang("zh-CN"), false);
    assert.equal(isMandarinLang("zh-TW"), true);
    assert.equal(isMandarinLang("zh-CN"), true);
    assert.equal(isMandarinLang("zh-HK"), false);
    assert.equal(isMandarinLang("cmn-Hans-CN"), true);
    assert.equal(isEnglishLang("en-US"), true);
    assert.equal(isEnglishLang("ja-JP"), false);
  });

  it("prefers a local Cantonese voice, then a named one, and never a Mandarin voice", () => {
    assert.equal(preferredCantoneseVoice([TING, SAMANTHA, SINJI])?.name, "Sinji");
    assert.equal(
      preferredCantoneseVoice([{ lang: "zh", name: "Cantonese", localService: true }, TING])?.name,
      "Cantonese",
    );
    assert.equal(preferredCantoneseVoice([TING, MEIJIA, SAMANTHA]), null);
  });

  it("prefers Traditional Mandarin, then Simplified, and does not use zh-HK", () => {
    assert.equal(preferredMandarinVoice([TING, SINJI, MEIJIA])?.name, "Mei-Jia");
    assert.equal(preferredMandarinVoice([SINJI, SAMANTHA]), null);
    assert.equal(preferredMandarinVoice([TING])?.lang, "zh-CN");
  });

  it("prefers an American English voice", () => {
    assert.equal(
      preferredEnglishVoice([
        { lang: "en-GB", name: "Daniel", localService: true },
        SAMANTHA,
        KYOKO,
      ])?.name,
      "Samantha",
    );
    assert.equal(preferredEnglishVoice([KYOKO, SINJI]), null);
  });
});

describe("english glosses", () => {
  it("covers every built-in card with speakable English and does not invent a gloss for other cards", () => {
    assert.equal(englishGlossCount(), BUILTIN_CARDS.length);
    for (const card of BUILTIN_CARDS) {
      const gloss = englishGloss(card);
      assert.ok(gloss, card.word);
      assert.match(gloss ?? "", /^[A-Za-z0-9][A-Za-z0-9 ,'.?-]*$/);
      assert.equal(/\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(gloss ?? ""), false);
      assert.ok((gloss ?? "").length <= 80, gloss);
    }
    assert.equal(englishGloss(miru), "look, or watch");
    assert.equal(englishGloss({ word: "見る", reading: "みる", type: "動詞", meaning: "着" }), null);
  });
});

describe("resume point", () => {
  const full = [omoshiroi, miru, iku];

  it("keeps the same card when later packs shift the index", () => {
    const shifted: CardIdentity[] = [
      { id: "b00", word: "新しい", reading: "あたらしい", type: "い形容詞", meaning: "新" },
      omoshiroi,
      { ...miru, id: "b99" },
      iku,
    ];
    const saved = cursor(miru, 0);
    const resolved = resolveReadCursor(shifted, saved, shifted);
    assert.equal(resolved.reason, "same");
    assert.equal(resolved.index, 2);
    assert.equal(shifted[resolved.index]?.word, "見る");
  });

  it("continues from the next visible card when the saved card is filtered out", () => {
    const verbs = [miru, iku];
    const saved = cursor(omoshiroi, 0);
    const resolved = resolveReadCursor(verbs, saved, full);
    assert.equal(resolved.reason, "next-visible");
    assert.equal(verbs[resolved.index]?.word, "見る");
    assert.equal(resumeNote(resolved.reason), "這個篩選未有上次的詞，由下一個可見詞開始。");
  });

  it("uses the nearest remaining card when the saved card was removed", () => {
    const saved = cursor({ id: "gone", word: "ない", reading: "ない", type: "名詞", meaning: "冇" }, 5);
    const resolved = resolveReadCursor([omoshiroi, miru], saved, [omoshiroi, miru]);
    assert.equal(resolved.reason, "nearest");
    assert.equal(resolved.index, 1);
    assert.equal(resumeNote("nearest"), "上次的詞已不在，由最接近的詞開始。");
    assert.equal(resumeNote("same"), null);
    assert.equal(findCardIndex([omoshiroi, miru], saved), null);
  });

  it("remembers language, speed, and cursor, and ignores a broken save", () => {
    const saved = {
      lang: "en" as const,
      rate: nearestReadRate(1.25),
      cursor: cursor(miru, 4),
    };
    const store = memoryStore();
    assert.equal(writeReadAloudPrefs(store, saved), true);
    assert.deepEqual(readReadAloudPrefs(store), saved);
    assert.equal(formatRate(1), "1×");
    assert.equal(formatRate(0.85), "0.85×");
    assert.equal(stepReadRate(1, 1), 1.2);
    assert.equal(stepReadRate(1.6, 1), 1.6);
    assert.equal(stepReadRate(0.7, -1), 0.7);
    assert.deepEqual(parseReadAloudPrefs(""), { lang: "yue", rate: 1, cursor: null });
    assert.equal(parseReadAloudPrefs("{").lang, "yue");
    const coerced = parseReadAloudPrefs(JSON.stringify({ lang: "fr", rate: 9, cursor: { cardId: "x" } }));
    assert.equal(coerced.lang, "yue");
    assert.equal(coerced.rate, 1.6);
    assert.equal(coerced.cursor, null);
  });
});

describe("sequential playback", () => {
  function harness(voices: JapaneseVoice[]) {
    const events: string[] = [];
    let current: UtteranceLike | null = null;
    const synth = {
      speaking: false,
      pending: false,
      speak(utterance: UtteranceLike) {
        events.push(`${utterance.text}:${utterance.lang}:${utterance.rate ?? ""}:${utterance.voice?.lang ?? ""}`);
        this.speaking = true;
        current = utterance;
      },
      cancel() {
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
      later: () => () => undefined,
      keepAlive: false,
    });
    return {
      events,
      port,
      end() {
        const utterance = current;
        current = null;
        synth.speaking = false;
        utterance?.onend?.();
      },
    };
  }

  function play(voices: JapaneseVoice[], lang: TranslationLang, cards: CardIdentity[], rate = 1, startIndex = 0) {
    const { events, port, end } = harness(voices);
    const seen: string[] = [];
    let done = 0;
    let interrupted = 0;
    const player = createReadAloud(port, {
      onCard: (cursor) => seen.push(cursor.word),
      onDone: () => {
        done += 1;
      },
      onInterrupt: () => {
        interrupted += 1;
      },
    });
    player.start({ cards, index: startIndex, lang, rate, gloss: englishGloss });
    return { events, player, end, seen, done: () => done, interrupted: () => interrupted };
  }

  it("speaks Japanese, then the Cantonese meaning, at the chosen speed", () => {
    const { events, end, seen, done } = play([KYOKO, SINJI, TING], "yue", [miru, iku], 1.4);
    assert.deepEqual(seen, ["見る"]);
    assert.deepEqual(events, [`見る:${JA_LANG}:1.4:${JA_LANG}`]);
    end();
    assert.deepEqual(events, [`見る:${JA_LANG}:1.4:${JA_LANG}`, `睇:zh-HK:1.4:zh-HK`]);
    end();
    assert.deepEqual(seen, ["見る", "行く"]);
    assert.equal(events.at(-1), `行く:${JA_LANG}:1.4:${JA_LANG}`);
    end();
    assert.equal(events.at(-1), `去:zh-HK:1.4:zh-HK`);
    end();
    assert.equal(done(), 1);
    assert.equal(translationLine({ meaning: "睇", lang: "yue", english: "look, or watch" }), "睇");
  });

  it("starts sequentially from a chosen card index", () => {
    const { events, end, seen, done } = play([KYOKO, SINJI], "yue", [omoshiroi, miru, iku], 1, 1);
    assert.deepEqual(seen, ["見る"]);
    assert.deepEqual(events, [`見る:${JA_LANG}:1:${JA_LANG}`]);
    end();
    assert.equal(events.at(-1), `睇:zh-HK:1:zh-HK`);
    end();
    assert.deepEqual(seen, ["見る", "行く"]);
    assert.equal(events.at(-1), `行く:${JA_LANG}:1:${JA_LANG}`);
    end();
    assert.equal(events.at(-1), `去:zh-HK:1:zh-HK`);
    end();
    assert.equal(done(), 1);
  });

  it("uses Mandarin for the same Chinese meaning when that option is selected", () => {
    const { events, end } = play([KYOKO, SINJI, MEIJIA], "cmn", [miru]);
    end();
    assert.equal(events[1], `睇:zh-TW:1:zh-TW`);
  });

  it("speaks the English gloss, not the Chinese meaning", () => {
    const { events, end } = play([KYOKO, SAMANTHA, SINJI], "en", [miru]);
    end();
    assert.equal(events[1], "look, or watch:en-US:1:en-US");
    assert.equal(events.some((event) => event.startsWith("睇:")), false);
  });

  it("keeps going through Japanese when the translation voice or English gloss is missing", () => {
    const cantonese = play([KYOKO], "yue", [miru, iku]);
    cantonese.end();
    assert.deepEqual(cantonese.events, [`見る:${JA_LANG}:1:${JA_LANG}`, `行く:${JA_LANG}:1:${JA_LANG}`]);
    cantonese.end();
    assert.equal(cantonese.done(), 1);
    assert.equal(missingVoiceNote("yue"), "這個瀏覽器未有廣東話語音，連讀只讀日文。");

    const imported: CardIdentity = { id: "custom", word: "袋", reading: "ふくろ", type: "名詞", meaning: "袋" };
    const english = play([KYOKO, SAMANTHA], "en", [miru, imported]);
    english.end();
    assert.equal(english.events[1], "look, or watch:en-US:1:en-US");
    english.end();
    assert.equal(english.events.at(-1), `袋:${JA_LANG}:1:${JA_LANG}`);
    english.end();
    assert.equal(english.done(), 1);
    assert.equal(englishGapNote([imported], englishGloss), "這些詞未有英文，連讀只讀日文。");
    assert.equal(englishGapNote([miru, imported], englishGloss), "部分詞未有英文，那些只讀日文。");
  });

  it("stops on the current card and continues there, from the Japanese, the next time", () => {
    const { events, player, end } = play([KYOKO, SINJI], "yue", [miru, iku]);
    end();
    assert.equal(events.at(-1)?.startsWith("睇:"), true);
    const stopped = player.stop();
    assert.equal(stopped?.word, "見る");
    assert.equal(player.playing(), false);
    end();
    assert.equal(events.filter((event) => event.startsWith("行く:")).length, 0);

    player.start({ cards: [miru, iku], index: stopped?.index ?? 0, lang: "yue", rate: 0.7, gloss: englishGloss });
    assert.equal(events.at(-1), `見る:${JA_LANG}:0.7:${JA_LANG}`);
    player.setRate(1.6);
    assert.equal(events.at(-1), `見る:${JA_LANG}:1.6:${JA_LANG}`);
    end();
    assert.equal(events.at(-1), `睇:zh-HK:1.6:zh-HK`);
  });

  it("restarts the current card in the newly chosen language", () => {
    const { events, player, end } = play([KYOKO, SINJI, SAMANTHA], "yue", [miru]);
    end();
    player.setLang("en");
    assert.equal(events.at(-1), `見る:${JA_LANG}:1:${JA_LANG}`);
    end();
    assert.equal(events.at(-1), "look, or watch:en-US:1:en-US");
  });

  it("stops the sequence when a single-card listen takes the speaker", () => {
    const { port, events, end } = harness([KYOKO, SINJI]);
    let interrupted = 0;
    const sequence = createReadAloud(port, {
      onInterrupt: () => {
        interrupted += 1;
      },
    });
    sequence.start({ cards: [miru, iku], index: 0, lang: "yue", rate: 1, gloss: englishGloss });
    const single = createJapanesePlayer(port);
    assert.equal(single.toggle("card", "行く"), "started");
    assert.equal(interrupted, 1);
    assert.equal(sequence.playing(), false);
    end();
    assert.equal(events.some((event) => event.startsWith("睇:")), false);
    assert.equal(events.at(-1)?.startsWith("行く:"), true);
  });
});

describe("list controls", () => {
  afterEach(() => {
    releaseJapanesePlayer();
  });

  function install(voices: JapaneseVoice[], storage: Record<string, string> = {}) {
    const values = { ...storage };
    Object.assign(globalThis, {
      window: {
        speechSynthesis: {
          speaking: false,
          pending: false,
          paused: false,
          speak() {},
          cancel() {},
          pause() {},
          resume() {},
          getVoices: () => voices,
          addEventListener() {},
          removeEventListener() {},
        },
        location: { hash: "", pathname: "/vocab-notes/", search: "" },
        addEventListener() {},
        removeEventListener() {},
        matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
        getSelection: () => ({ toString: () => "" }),
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      },
      localStorage: {
        getItem: (key: string) => values[key] ?? null,
        setItem: (key: string, value: string) => {
          values[key] = value;
        },
        removeItem(key: string) {
          delete values[key];
        },
      },
    });
    releaseJapanesePlayer();
  }

  const listPlace = JSON.stringify({
    cardId: "b01",
    word: "面白い",
    reading: "おもしろい",
    type: "い形容詞",
    meaning: "有趣",
    index: 0,
    view: "list",
    flipped: false,
    filter: "all",
    listScroll: 0,
  });

  it("shows sequential listen, speed, and translation choices on the list", () => {
    install([KYOKO, SINJI], { [STUDY_PLACE_KEY]: listPlace });
    const html = render(createElement(JapaneseSpeechProvider, { children: createElement(StudyDeck, { active: true }) }));
    assert.match(html, /aria-label="由列表順序連讀"/);
    assert.match(html, />連讀</);
    assert.match(html, /aria-label="由 面白い 開始連讀"/);
    assert.match(html, />由此</);
    assert.equal(html.includes('aria-label="從頭開始連讀"'), false);
    assert.match(html, /aria-label="較慢"/);
    assert.match(html, /aria-label="較快"/);
    assert.match(html, /語速 1×/);
    assert.match(html, /aria-label="翻譯語言"/);
    assert.match(html, /aria-pressed="true"[^>]*>廣東話/);
    assert.match(html, />普通話</);
    assert.match(html, />英文</);
    assert.match(html, new RegExp(READ_ALOUD_HINT));
    assert.match(html, /aria-label="讀出 面白い"/);
    assert.match(html, /複製詞語/);
    assert.match(html, /匯入/);
    assert.equal(/跟讀|跟住讀|getUserMedia|MediaRecorder|webkitSpeechRecognition/.test(html), false);
    assert.equal(html.includes(missingVoiceNote("yue")), false);
  });

  it("offers continue and restart when a card was already saved, and explains a missing Cantonese voice", () => {
    install([KYOKO], {
      [STUDY_PLACE_KEY]: listPlace,
      [READ_ALOUD_KEY]: JSON.stringify({ lang: "yue", rate: 1, cursor: cursor(miru, 3) }),
    });
    const html = render(createElement(JapaneseSpeechProvider, { children: createElement(StudyDeck, { active: true }) }));
    assert.match(html, /aria-label="由上次的詞繼續連讀"/);
    assert.match(html, />繼續</);
    assert.match(html, /aria-label="從頭開始連讀"/);
    assert.match(html, />從頭</);
    assert.match(html, new RegExp(missingVoiceNote("yue")));
  });

  it("hides row start-from-here buttons when no Japanese voice is ready", () => {
    install([], { [STUDY_PLACE_KEY]: listPlace });
    const html = render(createElement(JapaneseSpeechProvider, { children: createElement(StudyDeck, { active: true }) }));
    assert.equal(html.includes("開始連讀"), false);
  });

  it("keeps the single-card listen button and does not add recording", () => {
    const deck = readFileSync("src/components/study-deck.tsx", "utf8");
    const bar = readFileSync("src/components/read-aloud-bar.tsx", "utf8");
    const speech = readFileSync("src/lib/read-aloud.ts", "utf8");
    assert.match(deck, /text=\{vocabWordToSpeak\(item\)\}/);
    assert.match(deck, /ListReadAloud/);
    assert.match(bar, /較慢/);
    assert.match(bar, /較快/);
    assert.equal(/getUserMedia|MediaRecorder|webkitSpeechRecognition|跟讀/.test(`${deck}\n${bar}\n${speech}`), false);
  });
});
