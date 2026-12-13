import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseHash, urlHashForRoute } from "../src/lib/app-route";
import {
  cardSignature,
  cardsMatchingFilter,
  parseStudyPlace,
  readStudyPlace,
  resolveStudyPlace,
  writeStudyPlace,
  type CardIdentity,
  type KeyValueStore,
  type StudyPlace,
} from "../src/lib/study-place";

function memoryStore(initial = ""): KeyValueStore & { raw: () => string } {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key, next) => {
      value = next;
    },
    raw: () => value,
  };
}

const miru: CardIdentity = { id: "b29", word: "見る", reading: "みる", type: "動詞", meaning: "睇" };
const omoshiroi: CardIdentity = { id: "b01", word: "面白い", reading: "おもしろい", type: "い形容詞", meaning: "有趣" };

function place(overrides: Partial<StudyPlace> = {}): StudyPlace {
  return {
    cardId: miru.id,
    word: miru.word,
    reading: miru.reading,
    type: miru.type,
    meaning: miru.meaning,
    index: 1,
    view: "card",
    flipped: false,
    filter: "all",
    listScroll: 0,
    ...overrides,
  };
}

describe("study place", () => {
  it("remembers the card by identity when later packs shift the index", () => {
    const saved = place({ cardId: "b02", index: 1, flipped: true });
    const shifted: CardIdentity[] = [
      { id: "b01", word: "新しい", reading: "あたらしい", type: "い形容詞", meaning: "新" },
      { id: "b02", word: "面白い", reading: "おもしろい", type: "い形容詞", meaning: "有趣" },
      { id: "b03", word: "見る", reading: "みる", type: "動詞", meaning: "睇" },
    ];
    const resolved = resolveStudyPlace(shifted, saved);
    assert.equal(resolved.index, 2);
    assert.equal(shifted[resolved.index]?.word, "見る");
    assert.equal(resolved.flippedId, "b03");
    assert.notEqual(cardSignature(shifted[1]!), cardSignature(saved));
  });

  it("keeps the same word when a pack is appended after it", () => {
    const deck = [omoshiroi, miru];
    const appended: CardIdentity[] = [
      ...deck,
      { id: "b99", word: "秘密", reading: "ひみつ", type: "名詞", meaning: "秘密" },
    ];
    const resolved = resolveStudyPlace(appended, place());
    assert.equal(resolved.index, 1);
    assert.equal(appended[resolved.index]?.word, "見る");
  });

  it("prefers the saved id when two cards share the same wording", () => {
    const cards: CardIdentity[] = [
      { ...miru, id: "a" },
      { ...miru, id: "b" },
    ];
    assert.equal(resolveStudyPlace(cards, place({ cardId: "b" })).index, 1);
    assert.equal(resolveStudyPlace(cards, place({ cardId: "missing" })).index, 0);
  });

  it("falls back to the nearest remaining card and does not open its answer", () => {
    const cards = [omoshiroi, miru];
    const gone = resolveStudyPlace(cards, place({ word: "ない", reading: "ない", type: "名詞", meaning: "冇", index: 5, flipped: true }));
    assert.equal(gone.index, 1);
    assert.equal(gone.flippedId, null);
    const start = resolveStudyPlace(cards, place({ word: "ない", reading: "ない", type: "名詞", meaning: "冇", index: 0, flipped: true }));
    assert.equal(start.index, 0);
    assert.equal(start.flippedId, null);
    assert.deepEqual(resolveStudyPlace([], place({ flipped: true })), { index: 0, flippedId: null });
    assert.deepEqual(resolveStudyPlace(cards, null), { index: 0, flippedId: null });
  });

  it("round-trips view, filter, and list scroll, and ignores a broken save", () => {
    const saved = place({ view: "list", filter: "動詞", listScroll: 480, flipped: true, index: 3 });
    const store = memoryStore();
    assert.equal(writeStudyPlace(store, saved), true);
    assert.deepEqual(readStudyPlace(store), saved);
    const parsed = parseStudyPlace(store.raw());
    assert.equal(parsed?.view, "list");
    assert.equal(parsed?.filter, "動詞");
    assert.equal(parsed?.listScroll, 480);
    const verbs = cardsMatchingFilter([omoshiroi, miru], "動詞");
    assert.deepEqual(verbs.map((card) => card.word), ["見る"]);
    assert.equal(resolveStudyPlace(verbs, saved).flippedId, miru.id);

    assert.equal(parseStudyPlace(""), null);
    assert.equal(parseStudyPlace("{"), null);
    assert.equal(parseStudyPlace("[]"), null);
    assert.equal(parseStudyPlace(JSON.stringify({ cardId: "b01" })), null);
    const coerced = parseStudyPlace(JSON.stringify({ ...saved, filter: "nope", view: "grid", listScroll: -4, flipped: "yes" }));
    assert.equal(coerced?.filter, "all");
    assert.equal(coerced?.view, "card");
    assert.equal(coerced?.listScroll, 0);
    assert.equal(coerced?.flipped, false);
  });

  it("does not put the card position in the hash", () => {
    assert.equal(urlHashForRoute({ tab: "deck" }), "");
    assert.deepEqual(parseHash("#lessons/anata-nashi"), { tab: "lessons", lessonId: "anata-nashi" });
    assert.deepEqual(parseHash(""), { tab: "deck" });
  });
});
