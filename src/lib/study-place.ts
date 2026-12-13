import { FILTERS, posGroup, type FilterId } from "@/lib/vocab";

export const STUDY_PLACE_KEY = "kotoba-notes.place.v1";

const FILTER_IDS = new Set<string>(FILTERS.map((item) => item.id));

export type StudyView = "card" | "list";

export type CardIdentity = {
  id: string;
  word: string;
  reading: string;
  type: string;
  meaning: string;
};

export type StudyPlace = {
  /** Id at save time. Appended packs can renumber positional ids, so this is only a tiebreaker. */
  cardId: string;
  word: string;
  reading: string;
  type: string;
  meaning: string;
  /** Index in the unshuffled filtered deck. Used only when that card is gone. */
  index: number;
  view: StudyView;
  flipped: boolean;
  filter: FilterId;
  listScroll: number;
};

export type ResolvedPlace = {
  index: number;
  flippedId: string | null;
};

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function isFilterId(value: string): value is FilterId {
  return FILTER_IDS.has(value);
}

export function cardSignature(card: Pick<CardIdentity, "word" | "reading" | "type" | "meaning">): string {
  return `${card.word}\u001f${card.reading}\u001f${card.type}\u001f${card.meaning}`;
}

export function cardsMatchingFilter<T extends { type: string }>(cards: readonly T[], filter: FilterId): T[] {
  if (filter === "all") return [...cards];
  return cards.filter((card) => posGroup(card.type) === filter);
}

function readNumber(value: unknown, fallback: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(0, Math.round(value)));
}

export function parseStudyPlace(raw: string | null | undefined): StudyPlace | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const record = data as Partial<StudyPlace>;
    if (typeof record.cardId !== "string" || !record.cardId.trim()) return null;
    if (typeof record.word !== "string" || !record.word.trim()) return null;
    if (typeof record.reading !== "string" || !record.reading.trim()) return null;
    if (typeof record.type !== "string" || !record.type.trim()) return null;
    if (typeof record.meaning !== "string" || !record.meaning.trim()) return null;
    return {
      cardId: record.cardId,
      word: record.word,
      reading: record.reading,
      type: record.type,
      meaning: record.meaning,
      index: readNumber(record.index, 0, 100_000),
      view: record.view === "list" ? "list" : "card",
      flipped: record.flipped === true,
      filter: typeof record.filter === "string" && isFilterId(record.filter) ? record.filter : "all",
      listScroll: readNumber(record.listScroll, 0, 100_000),
    };
  } catch {
    return null;
  }
}

export function readStudyPlace(storage: KeyValueStore): StudyPlace | null {
  try {
    return parseStudyPlace(storage.getItem(STUDY_PLACE_KEY));
  } catch {
    return null;
  }
}

export function writeStudyPlace(storage: KeyValueStore, place: StudyPlace): boolean {
  try {
    storage.setItem(STUDY_PLACE_KEY, JSON.stringify(place));
    return true;
  } catch {
    return false;
  }
}

export function readBrowserStudyPlace(): StudyPlace | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return readStudyPlace(localStorage);
  } catch {
    return null;
  }
}

export function writeBrowserStudyPlace(place: StudyPlace): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    return writeStudyPlace(localStorage, place);
  } catch {
    return false;
  }
}

function nearestIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  const floored = Math.floor(index);
  if (floored < 0) return 0;
  if (floored >= length) return length - 1;
  return floored;
}

/**
 * Find the saved card in the current visible deck.
 * The word itself (word, reading, type, meaning) wins over the numeric index,
 * so a pack appended or inserted later still opens the same card.
 * If that card is gone, use the saved index clamped to the cards that remain.
 * The answer face is restored only when the same card is still there.
 */
export function resolveStudyPlace(cards: readonly CardIdentity[], place: StudyPlace | null): ResolvedPlace {
  if (!place || cards.length === 0) return { index: 0, flippedId: null };
  const signature = cardSignature(place);
  const matches: number[] = [];
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (card && cardSignature(card) === signature) matches.push(index);
  }
  if (matches.length > 0) {
    const preferred = matches.find((index) => cards[index]?.id === place.cardId) ?? matches[0];
    const card = preferred == null ? undefined : cards[preferred];
    if (preferred == null || !card) return { index: 0, flippedId: null };
    return { index: preferred, flippedId: place.flipped ? card.id : null };
  }
  return { index: nearestIndex(place.index, cards.length), flippedId: null };
}
