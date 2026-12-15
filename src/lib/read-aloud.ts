import { englishGloss } from "@/data/english-gloss";
import {
  JA_LANG,
  spokenJapanese,
  type JapaneseVoice,
  type SpeechPort,
} from "@/lib/speak-ja";
import { cardSignature, type CardIdentity, type KeyValueStore } from "@/lib/study-place";

export const READ_ALOUD_KEY = "kotoba-notes.read-aloud.v1";
export const READ_ALOUD_HINT = "先讀日文，再讀翻譯。停止後由該詞繼續。";

export const READ_RATE_STEPS = [0.7, 0.85, 1, 1.2, 1.4, 1.6] as const;
export type ReadRate = (typeof READ_RATE_STEPS)[number];

export const TRANSLATION_OPTIONS = [
  { id: "yue", label: "廣東話" },
  { id: "cmn", label: "普通話" },
  { id: "en", label: "英文" },
] as const;

export type TranslationLang = (typeof TRANSLATION_OPTIONS)[number]["id"];

export type ReadCursor = {
  cardId: string;
  word: string;
  reading: string;
  type: string;
  meaning: string;
  /** Index in the visible list at save time. Used only when that card is gone. */
  index: number;
};

export type ReadAloudPrefs = {
  lang: TranslationLang;
  rate: ReadRate;
  cursor: ReadCursor | null;
};

export type ResumeReason = "start" | "same" | "next-visible" | "nearest";

export type GlossCard = Pick<CardIdentity, "word" | "reading" | "type" | "meaning">;

const CANTONESE_NAME = /cantonese|粵語|粤语|廣東話|广东话|\byue\b|\bsinji\b/i;

export function isTranslationLang(value: string): value is TranslationLang {
  return TRANSLATION_OPTIONS.some((option) => option.id === value);
}

export function defaultReadAloudPrefs(): ReadAloudPrefs {
  return { lang: "yue", rate: 1, cursor: null };
}

export function nearestReadRate(rate: number): ReadRate {
  if (!Number.isFinite(rate)) return 1;
  let best: ReadRate = 1;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const step of READ_RATE_STEPS) {
    const distance = Math.abs(step - rate);
    if (distance < bestDistance) {
      best = step;
      bestDistance = distance;
    }
  }
  return best;
}

export function stepReadRate(rate: number, direction: -1 | 1): ReadRate {
  const current = nearestReadRate(rate);
  const index = READ_RATE_STEPS.indexOf(current);
  const next = index + direction;
  if (next < 0 || next >= READ_RATE_STEPS.length) return current;
  return READ_RATE_STEPS[next] ?? current;
}

export function formatRate(rate: number): string {
  const snapped = nearestReadRate(rate);
  return `${Number(snapped.toFixed(2))}×`;
}

function normalizeLang(lang: string): string {
  return lang.trim().toLowerCase().replaceAll("_", "-");
}

function voiceLabel(voice: JapaneseVoice): string {
  return `${voice.name ?? ""} ${voice.voiceURI ?? ""}`;
}

export function isCantoneseLang(lang: string): boolean {
  const normalized = normalizeLang(lang);
  return (
    normalized === "yue" ||
    normalized.startsWith("yue-") ||
    normalized === "zh-hk" ||
    normalized.startsWith("zh-hk-") ||
    normalized.includes("yue")
  );
}

export function isMandarinLang(lang: string): boolean {
  const normalized = normalizeLang(lang);
  if (!normalized || isCantoneseLang(normalized)) return false;
  return normalized === "zh" || normalized.startsWith("zh-") || normalized === "cmn" || normalized.startsWith("cmn-");
}

export function isEnglishLang(lang: string): boolean {
  const normalized = normalizeLang(lang);
  return normalized === "en" || normalized.startsWith("en-");
}

function preferLocal<T extends JapaneseVoice>(pool: readonly T[]): T | null {
  if (pool.length === 0) return null;
  return (
    pool.find((voice) => voice.localService && voice.default) ??
    pool.find((voice) => voice.localService) ??
    pool.find((voice) => voice.default) ??
    pool[0] ??
    null
  );
}

function namedCantonese(voice: JapaneseVoice): boolean {
  if (isMandarinLang(voice.lang) && !isCantoneseLang(voice.lang)) {
    const normalized = normalizeLang(voice.lang);
    if (normalized.startsWith("zh-cn") || normalized.startsWith("zh-tw") || normalized.startsWith("zh-sg") || normalized.includes("hans") || normalized.includes("hant")) {
      return false;
    }
  }
  return CANTONESE_NAME.test(voiceLabel(voice));
}

export function preferredCantoneseVoice<T extends JapaneseVoice>(voices: readonly T[]): T | null {
  const byLang = voices.filter((voice) => isCantoneseLang(voice.lang));
  if (byLang.length > 0) return preferLocal(byLang);
  return preferLocal(voices.filter((voice) => namedCantonese(voice)));
}

function mandarinRank(lang: string): number {
  const normalized = normalizeLang(lang);
  if (normalized.startsWith("zh-tw") || normalized.includes("hant")) return 0;
  if (normalized.startsWith("zh-cn") || normalized.startsWith("zh-sg") || normalized.includes("hans")) return 1;
  if (normalized === "cmn" || normalized.startsWith("cmn-")) return 2;
  return 3;
}

export function preferredMandarinVoice<T extends JapaneseVoice>(voices: readonly T[]): T | null {
  const pool = voices.filter((voice) => isMandarinLang(voice.lang) && !namedCantonese(voice));
  let bestRank = Number.POSITIVE_INFINITY;
  const ranked: T[] = [];
  for (const voice of pool) {
    const rank = mandarinRank(voice.lang);
    if (rank < bestRank) {
      bestRank = rank;
      ranked.length = 0;
      ranked.push(voice);
    } else if (rank === bestRank) {
      ranked.push(voice);
    }
  }
  return preferLocal(ranked);
}

export function preferredEnglishVoice<T extends JapaneseVoice>(voices: readonly T[]): T | null {
  const pool = voices.filter((voice) => isEnglishLang(voice.lang));
  const american = pool.filter((voice) => normalizeLang(voice.lang).startsWith("en-us"));
  const british = pool.filter((voice) => normalizeLang(voice.lang).startsWith("en-gb"));
  return preferLocal(american) ?? preferLocal(british) ?? preferLocal(pool);
}

export function preferredTranslationVoice<T extends JapaneseVoice>(voices: readonly T[], lang: TranslationLang): T | null {
  if (lang === "yue") return preferredCantoneseVoice(voices);
  if (lang === "cmn") return preferredMandarinVoice(voices);
  return preferredEnglishVoice(voices);
}

export function utteranceLang(lang: TranslationLang, voice: JapaneseVoice): string {
  const raw = voice.lang.trim().replaceAll("_", "-");
  if (raw) return raw;
  if (lang === "yue") return "zh-HK";
  if (lang === "en") return "en-US";
  return "zh-TW";
}

export function translationLine(args: { meaning: string; lang: TranslationLang; english: string | null }): string {
  if (args.lang === "en") return (args.english ?? "").replace(/\s+/g, " ").trim();
  return args.meaning.replace(/\s+/g, " ").trim();
}

export function missingVoiceNote(lang: TranslationLang): string {
  if (lang === "yue") return "這個瀏覽器未有廣東話語音，連讀只讀日文。";
  if (lang === "cmn") return "這個瀏覽器未有普通話語音，連讀只讀日文。";
  return "這個瀏覽器未有英文語音，連讀只讀日文。";
}

export function englishGapNote(cards: readonly GlossCard[], gloss: (card: GlossCard) => string | null): string | null {
  if (cards.length === 0) return null;
  let missing = 0;
  for (const card of cards) {
    if (!gloss(card)) missing += 1;
  }
  if (missing === 0) return null;
  if (missing === cards.length) return "這些詞未有英文，連讀只讀日文。";
  return "部分詞未有英文，那些只讀日文。";
}

export function translationStatusNote(args: {
  lang: TranslationLang;
  voices: readonly JapaneseVoice[];
  cards: readonly GlossCard[];
  gloss?: (card: GlossCard) => string | null;
}): string | null {
  if (!preferredTranslationVoice(args.voices, args.lang)) return missingVoiceNote(args.lang);
  if (args.lang === "en") return englishGapNote(args.cards, args.gloss ?? englishGloss);
  return null;
}

export function resumeNote(reason: ResumeReason): string | null {
  if (reason === "next-visible") return "這個篩選未有上次的詞，由下一個可見詞開始。";
  if (reason === "nearest") return "上次的詞已不在，由最接近的詞開始。";
  return null;
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  const floored = Math.floor(index);
  if (floored < 0) return 0;
  if (floored >= length) return length - 1;
  return floored;
}

function readIndex(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(100_000, Math.max(0, Math.round(value)));
}

export function findCardIndex(cards: readonly CardIdentity[], saved: Pick<ReadCursor, "cardId" | "word" | "reading" | "type" | "meaning">): number | null {
  const signature = cardSignature(saved);
  const matches: number[] = [];
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (card && cardSignature(card) === signature) matches.push(index);
  }
  if (matches.length === 0) return null;
  return matches.find((index) => cards[index]?.id === saved.cardId) ?? matches[0] ?? null;
}

function visibleIndex(visible: readonly CardIdentity[], card: CardIdentity): number | null {
  const byId = visible.findIndex((item) => item.id === card.id);
  if (byId >= 0) return byId;
  return findCardIndex(visible, {
    cardId: card.id,
    word: card.word,
    reading: card.reading,
    type: card.type,
    meaning: card.meaning,
  });
}

/**
 * Resume in the list currently on screen.
 * The same word, reading, type, and meaning win over the saved index.
 * If that card is only hidden by the current filter, start at the next visible card
 * in the full deck order. If the card was removed, use the nearest remaining index.
 */
export function resolveReadCursor(
  visible: readonly CardIdentity[],
  saved: ReadCursor | null,
  fullDeck: readonly CardIdentity[],
): { index: number; reason: ResumeReason } {
  if (visible.length === 0 || !saved) return { index: 0, reason: "start" };
  const inVisible = findCardIndex(visible, saved);
  if (inVisible != null) return { index: inVisible, reason: "same" };
  const inFull = findCardIndex(fullDeck, saved);
  if (inFull != null) {
    for (let index = inFull + 1; index < fullDeck.length; index += 1) {
      const card = fullDeck[index];
      if (!card) continue;
      const found = visibleIndex(visible, card);
      if (found != null) return { index: found, reason: "next-visible" };
    }
    return { index: 0, reason: "next-visible" };
  }
  return { index: clampIndex(saved.index, visible.length), reason: "nearest" };
}

function parseCursor(value: unknown): ReadCursor | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Partial<ReadCursor>;
  if (typeof record.cardId !== "string" || !record.cardId.trim()) return null;
  if (typeof record.word !== "string" || !record.word.trim()) return null;
  if (typeof record.reading !== "string" || !record.reading.trim()) return null;
  if (typeof record.type !== "string" || !record.type.trim()) return null;
  if (typeof record.meaning !== "string" || !record.meaning.trim()) return null;
  const index = readIndex(record.index);
  if (index == null) return null;
  return {
    cardId: record.cardId,
    word: record.word,
    reading: record.reading,
    type: record.type,
    meaning: record.meaning,
    index,
  };
}

export function parseReadAloudPrefs(raw: string | null | undefined): ReadAloudPrefs {
  const fallback = defaultReadAloudPrefs();
  if (!raw) return fallback;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return fallback;
    const record = data as Partial<ReadAloudPrefs>;
    return {
      lang: typeof record.lang === "string" && isTranslationLang(record.lang) ? record.lang : fallback.lang,
      rate: typeof record.rate === "number" ? nearestReadRate(record.rate) : fallback.rate,
      cursor: parseCursor(record.cursor),
    };
  } catch {
    return fallback;
  }
}

export function readReadAloudPrefs(storage: KeyValueStore): ReadAloudPrefs {
  try {
    return parseReadAloudPrefs(storage.getItem(READ_ALOUD_KEY));
  } catch {
    return defaultReadAloudPrefs();
  }
}

export function writeReadAloudPrefs(storage: KeyValueStore, prefs: ReadAloudPrefs): boolean {
  try {
    storage.setItem(READ_ALOUD_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function readBrowserReadAloudPrefs(): ReadAloudPrefs {
  try {
    if (typeof localStorage === "undefined") return defaultReadAloudPrefs();
    return readReadAloudPrefs(localStorage);
  } catch {
    return defaultReadAloudPrefs();
  }
}

export function writeBrowserReadAloudPrefs(prefs: ReadAloudPrefs): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    return writeReadAloudPrefs(localStorage, prefs);
  } catch {
    return false;
  }
}

export type ReadAloudStart = {
  cards: readonly CardIdentity[];
  index: number;
  lang: TranslationLang;
  rate: number;
  gloss: (card: GlossCard) => string | null;
};

export type ReadAloudHooks = {
  onCard?: (cursor: ReadCursor) => void;
  onDone?: () => void;
  onInterrupt?: () => void;
};

export type ReadAloudPlayer = {
  playing: () => boolean;
  cardId: () => string | null;
  start: (request: ReadAloudStart) => void;
  stop: () => ReadCursor | null;
  setRate: (rate: number) => void;
  setLang: (lang: TranslationLang) => void;
  dispose: () => void;
};

type Segment = {
  text: string;
  lang: string;
  rate: number;
  voice?: JapaneseVoice | null;
};

export function createReadAloud(port: SpeechPort, hooks: ReadAloudHooks = {}): ReadAloudPlayer {
  let cards: CardIdentity[] = [];
  let index = 0;
  let phase: "ja" | "translation" = "ja";
  let lang: TranslationLang = "yue";
  let rate: ReadRate = 1;
  let gloss: (card: GlossCard) => string | null = () => null;
  let running = false;
  let session = 0;

  function cursor(): ReadCursor | null {
    const card = cards[index];
    if (!card) return null;
    return {
      cardId: card.id,
      word: card.word,
      reading: card.reading,
      type: card.type,
      meaning: card.meaning,
      index,
    };
  }

  function finish() {
    if (!running) return;
    running = false;
    session += 1;
    hooks.onDone?.();
  }

  function goNextCard(): boolean {
    if (index + 1 >= cards.length) return false;
    index += 1;
    phase = "ja";
    const next = cursor();
    if (next) hooks.onCard?.(next);
    return true;
  }

  function translationSegment(card: CardIdentity): Segment | null {
    const voice = preferredTranslationVoice(port.getVoices(), lang);
    if (!voice) return null;
    const text = translationLine({
      meaning: card.meaning,
      lang,
      english: lang === "en" ? gloss(card) : null,
    });
    if (!text) return null;
    return { text, lang: utteranceLang(lang, voice), rate, voice };
  }

  function speakSegment(segment: Segment) {
    session += 1;
    const mine = session;
    port.speak({
      text: segment.text,
      lang: segment.lang,
      rate: segment.rate,
      ...(segment.voice === undefined ? {} : { voice: segment.voice }),
      onend: () => {
        if (mine !== session || !running) return;
        if (phase === "ja") {
          phase = "translation";
          pump();
          return;
        }
        if (!goNextCard()) {
          finish();
          return;
        }
        pump();
      },
      onerror: () => {
        if (mine !== session || !running) return;
        running = false;
        session += 1;
        hooks.onInterrupt?.();
      },
    });
  }

  function pump() {
    let guard = 0;
    while (running && guard < 10_000) {
      guard += 1;
      const card = cards[index];
      if (!card) {
        finish();
        return;
      }
      if (phase === "ja") {
        const text = spokenJapanese(card.word);
        if (text) {
          speakSegment({ text, lang: JA_LANG, rate });
          return;
        }
        phase = "translation";
      }
      if (phase === "translation") {
        const segment = translationSegment(card);
        if (segment) {
          speakSegment(segment);
          return;
        }
        if (!goNextCard()) {
          finish();
          return;
        }
      }
    }
  }

  return {
    playing: () => running,
    cardId: () => (running ? cards[index]?.id ?? null : null),
    start(request) {
      cards = [...request.cards];
      if (cards.length === 0) return;
      index = clampIndex(request.index, cards.length);
      lang = request.lang;
      rate = nearestReadRate(request.rate);
      gloss = request.gloss;
      phase = "ja";
      running = true;
      session += 1;
      const current = cursor();
      if (current) hooks.onCard?.(current);
      pump();
    },
    stop() {
      if (!running) return null;
      const current = cursor();
      running = false;
      session += 1;
      try {
        port.cancel();
      } catch {
        // Already idle.
      }
      return current;
    },
    setRate(next) {
      rate = nearestReadRate(next);
      if (!running) return;
      pump();
    },
    setLang(next) {
      if (!isTranslationLang(next)) return;
      lang = next;
      if (!running) return;
      phase = "ja";
      pump();
    },
    dispose() {
      running = false;
      session += 1;
      try {
        port.cancel();
      } catch {
        // Already idle.
      }
    },
  };
}
