export const ALLOWED_TYPES = [
  "い形容詞",
  "な形容詞",
  "動詞",
  "名詞",
  "副詞",
  "口語",
  "副詞／口語",
] as const;

const ALLOWED = new Set<string>(ALLOWED_TYPES);
const MAX_TEXT = 400_000;
const MAX_WORDS = 400;
const MAX_WORD = 40;
const MAX_READING = 60;
const MAX_MEANING = 120;
const MAX_EXAMPLE = 120;
const MAX_THEME = 40;

export type ImportedWord = {
  word: string;
  reading: string;
  type: string;
  meaning: string;
  /** Optional. Omitted when the file does not include it. */
  example?: string;
  /** Optional Traditional Chinese gloss of `example`. */
  exampleMeaning?: string;
};

export type ImportSuccess = {
  ok: true;
  date?: string;
  theme?: string;
  words: ImportedWord[];
};

export type ImportFailure = {
  ok: false;
  errors: string[];
};

export type ImportResult = ImportSuccess | ImportFailure;

const TYPE_LIST = ALLOWED_TYPES.join("、");

function fail(errors: string[]): ImportFailure {
  return { ok: false, errors };
}

function normalizeType(value: string): string {
  if (value === "副詞/口語") return "副詞／口語";
  return value;
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function readField(
  entry: Record<string, unknown>,
  key: "word" | "reading" | "meaning",
  label: string,
  index: number,
  max: number,
  errors: string[],
): string | null {
  const value = entry[key];
  if (typeof value !== "string") {
    errors.push(`第 ${index} 個詞的 ${label} 必須是文字。`);
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    errors.push(`第 ${index} 個詞的 ${label} 是空白。`);
    return null;
  }
  if ([...trimmed].length > max) {
    errors.push(`第 ${index} 個詞的 ${label} 最長 ${max} 字。`);
    return null;
  }
  return trimmed;
}

function readOptionalField(
  entry: Record<string, unknown>,
  key: "example" | "exampleMeaning",
  label: string,
  index: number,
  max: number,
  errors: string[],
): string | undefined | null {
  if (!(key in entry) || entry[key] == null || entry[key] === "") return undefined;
  const value = entry[key];
  if (typeof value !== "string") {
    errors.push(`第 ${index} 個詞的 ${label} 必須是文字。`);
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if ([...trimmed].length > max) {
    errors.push(`第 ${index} 個詞的 ${label} 最長 ${max} 字。`);
    return null;
  }
  return trimmed;
}

export function parseImport(text: string): ImportResult {
  if (text.length > MAX_TEXT) {
    return fail(["檔案太大（上限約 400KB）。"]);
  }

  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, "").trim());
  } catch {
    return fail(["檔案不是有效的 JSON。"]);
  }

  let date: string | undefined;
  let theme: string | undefined;
  let source: unknown;
  const headerErrors: string[] = [];

  if (Array.isArray(data)) {
    source = data;
  } else if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if ("date" in record && record.date !== undefined && record.date !== null && record.date !== "") {
      if (typeof record.date !== "string" || !isRealDate(record.date.trim())) {
        headerErrors.push("date 要是 YYYY-MM-DD，例如 2026-12-03。");
      } else {
        date = record.date.trim();
      }
    }
    if ("theme" in record && record.theme !== undefined && record.theme !== null && record.theme !== "") {
      if (typeof record.theme !== "string") {
        headerErrors.push("theme 必須是文字。");
      } else {
        const trimmed = record.theme.trim();
        if ([...trimmed].length > MAX_THEME) {
          headerErrors.push(`theme 最長 ${MAX_THEME} 字。`);
        } else if (trimmed) {
          theme = trimmed;
        }
      }
    }
    if (!("words" in record)) {
      return fail([
        ...headerErrors,
        "找不到 words 陣列。最外層要是 { \"words\": [ ... ] }，或直接是詞語陣列。",
      ]);
    }
    source = record.words;
  } else {
    return fail(["最外層要是一個物件（包含 words 陣列），或是詞語陣列。"]);
  }

  if (!Array.isArray(source)) {
    return fail(["words 必須是陣列。"]);
  }
  if (source.length === 0) {
    return fail(["words 是空的，沒有詞可以加入。"]);
  }
  if (source.length > MAX_WORDS) {
    return fail([`一次最多匯入 ${MAX_WORDS} 個詞。`]);
  }

  const errors: string[] = [];
  const words: ImportedWord[] = [];

  for (let index = 0; index < source.length; index += 1) {
    if (errors.length >= 12) {
      errors.push("還有其他錯誤，請先修正以上項目。");
      break;
    }
    const entry = source[index];
    const position = index + 1;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`第 ${position} 個詞要是物件，包含 word、reading、type、meaning。`);
      continue;
    }
    const record = entry as Record<string, unknown>;
    const word = readField(record, "word", "word", position, MAX_WORD, errors);
    const reading = readField(record, "reading", "reading", position, MAX_READING, errors);
    const meaning = readField(record, "meaning", "meaning", position, MAX_MEANING, errors);
    const example = readOptionalField(record, "example", "example", position, MAX_EXAMPLE, errors);
    const exampleMeaning = readOptionalField(record, "exampleMeaning", "exampleMeaning", position, MAX_EXAMPLE, errors);

    let type: string | null = null;
    if (typeof record.type !== "string") {
      errors.push(`第 ${position} 個詞的 type 必須是文字。`);
    } else {
      const normalized = normalizeType(record.type.trim());
      if (!ALLOWED.has(normalized)) {
        errors.push(`第 ${position} 個詞的 type「${record.type.trim()}」不接受。可用：${TYPE_LIST}。`);
      } else {
        type = normalized;
      }
    }

    if (word && reading && type && meaning && example !== null && exampleMeaning !== null) {
      words.push({
        word,
        reading,
        type,
        meaning,
        ...(example ? { example } : {}),
        ...(exampleMeaning ? { exampleMeaning } : {}),
      });
    }
  }

  if (headerErrors.length > 0 || errors.length > 0) return fail([...headerErrors, ...errors]);
  return { ok: true, date, theme, words };
}

export function cardKey(card: Pick<ImportedWord, "word" | "reading" | "type" | "meaning">): string {
  return `${card.word}\u0000${card.reading}\u0000${card.type}\u0000${card.meaning}`;
}

export function takeNewWords<T extends ImportedWord>(existing: T[], incoming: T[]): { fresh: T[]; skipped: number } {
  const seen = new Set(existing.map(cardKey));
  const fresh: T[] = [];
  let skipped = 0;
  for (const word of incoming) {
    const key = cardKey(word);
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    fresh.push(word);
  }
  return { fresh, skipped };
}
