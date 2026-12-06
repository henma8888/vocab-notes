export const I_ADJ = "い形容詞";
export const NA_ADJ = "な形容詞";
export const VERB = "動詞";
export const NOUN = "名詞";
export const ADVERBIAL = "副詞／口語";

export const FILTERS = [
  { id: "all", label: "全部", color: "#7f382e" },
  { id: I_ADJ, label: I_ADJ, color: "#8d4329" },
  { id: NA_ADJ, label: NA_ADJ, color: "#556332" },
  { id: VERB, label: VERB, color: "#2a4d66" },
  { id: NOUN, label: NOUN, color: "#7a4e22" },
  { id: ADVERBIAL, label: ADVERBIAL, color: "#5e4460" },
] as const;

export type FilterId = (typeof FILTERS)[number]["id"];

export type VocabCard = {
  id: string;
  word: string;
  reading: string;
  type: string;
  meaning: string;
  /** Short spoken Japanese sentence. Builtin packs always set this; imports may omit it. */
  example?: string;
  /** Traditional Chinese gloss of `example`. */
  exampleMeaning?: string;
  source: "builtin" | "import";
  batchId?: string;
  date?: string;
  theme?: string;
};

export function posGroup(type: string): string {
  if (type === "副詞" || type === "口語" || type === ADVERBIAL) return ADVERBIAL;
  return type;
}

export function posColor(type: string): string {
  const group = posGroup(type);
  return FILTERS.find((item) => item.id === group)?.color ?? "#7f382e";
}

export function shuffleIds(ids: string[]): string[] {
  const next = [...ids];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    next[index] = next[swap] ?? current;
    next[swap] = current;
  }
  return next;
}
