import type { LessonLine, LessonPoint, LessonSection, VideoLesson } from "@/data/lessons";

const MAX_TEXT = 400_000;
const MAX_LESSONS = 20;
const MAX_SECTIONS = 30;
const MAX_LINES = 40;
const MAX_GRAMMAR = 20;
const MAX_TITLE = 80;
const MAX_LABEL = 40;
const MAX_LINE = 200;
const MAX_NOTE = 300;
const MAX_DETAIL = 300;

export type LessonImportSuccess = {
  ok: true;
  lessons: VideoLesson[];
};

export type LessonImportFailure = {
  ok: false;
  kind: "vocab" | "invalid";
  errors: string[];
};

export type LessonImportResult = LessonImportSuccess | LessonImportFailure;

function fail(kind: LessonImportFailure["kind"], errors: string[]): LessonImportFailure {
  return { ok: false, kind, errors };
}

function pushError(errors: string[], message: string): boolean {
  if (errors.length >= 12) return false;
  errors.push(message);
  if (errors.length >= 12) errors.push("還有其他錯誤，請先修正以上項目。");
  return errors.length < 12;
}

function httpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return "";
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  return url.toString();
}

export function isInstagramUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
    return host === "instagram.com";
  } catch {
    return false;
  }
}

export function embedForVideoUrl(url: string): string {
  if (!isInstagramUrl(url)) return "";
  try {
    const parsed = new URL(url);
    if (/\/embed\/?$/.test(parsed.pathname)) return parsed.toString();
    const match = parsed.pathname.match(/\/(reel|p|tv)\/([^/]+)/);
    if (!match) return "";
    return `https://www.instagram.com/${match[1]}/${match[2]}/embed`;
  } catch {
    return "";
  }
}

function readRequiredText(
  value: unknown,
  label: string,
  max: number,
  errors: string[],
): string | null {
  if (typeof value !== "string") {
    pushError(errors, `${label} 必須是文字。`);
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    pushError(errors, `${label} 是空白。`);
    return null;
  }
  if ([...trimmed].length > max) {
    pushError(errors, `${label} 最長 ${max} 字。`);
    return null;
  }
  return trimmed;
}

function readOptionalText(value: unknown, label: string, max: number, errors: string[]): string | null {
  if (value == null || value === "") return "";
  if (typeof value !== "string") {
    pushError(errors, `${label} 必須是文字。`);
    return null;
  }
  const trimmed = value.trim();
  if ([...trimmed].length > max) {
    pushError(errors, `${label} 最長 ${max} 字。`);
    return null;
  }
  return trimmed;
}

function readSeconds(value: unknown, label: string, errors: string[], fallback: number): number | null {
  if (value == null || value === "") return fallback;
  const numeric = typeof value === "number" ? value : typeof value === "string" && /^\d+(\.\d+)?$/.test(value.trim()) ? Number(value.trim()) : Number.NaN;
  if (!Number.isFinite(numeric) || numeric < 0) {
    pushError(errors, `${label} 要是 0 或以上的秒數。`);
    return null;
  }
  return Math.round(numeric);
}

function lessonId(title: string, requested: unknown): string {
  const raw = typeof requested === "string" && requested.trim() ? requested.trim() : title;
  const body = raw.startsWith("user-") ? raw.slice("user-".length) : raw;
  const slug = [...body].filter((char) => /[\w\u3040-\u30ff\u3400-\u9fff-]/u.test(char)).join("").slice(0, 48);
  return `user-${slug || "lesson"}`;
}

function uniqueId(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  const next = `${base}-${suffix}`;
  used.add(next);
  return next;
}

function domId(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .replace(/[^\w\u3040-\u30ff\u3400-\u9fff-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || fallback;
}

function isWordLike(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.word === "string" && typeof record.reading === "string" && !Array.isArray(record.sections);
}

function looksLikeVocab(data: unknown): boolean {
  if (Array.isArray(data)) {
    return data.some((item) => isWordLike(item)) && !data.some((item) => isLessonRecord(item));
  }
  if (!data || typeof data !== "object") return false;
  const record = data as Record<string, unknown>;
  if (Array.isArray(record.sections) || Array.isArray(record.lessons)) return false;
  if (typeof record.title === "string" && !Array.isArray(record.words)) return false;
  return Array.isArray(record.words) || isWordLike(record);
}

function isLessonRecord(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Array.isArray(record.sections) || (typeof record.title === "string" && !Array.isArray(record.words));
}

function readStringList(value: unknown, label: string, errors: string[]): string[] | null {
  if (value == null || value === "") return [];
  if (typeof value === "string") {
    const text = readOptionalText(value, label, MAX_LINE, errors);
    if (text == null) return null;
    return text ? [text] : [];
  }
  if (!Array.isArray(value)) {
    pushError(errors, `${label} 必須是文字陣列。`);
    return null;
  }
  const lines: string[] = [];
  for (const entry of value) {
    const text = readOptionalText(entry, label, MAX_LINE, errors);
    if (text == null) return null;
    if (text) lines.push(text);
  }
  return lines;
}

function pickUrl(record: Record<string, unknown>, keys: string[], label: string, errors: string[]): string | null {
  for (const key of keys) {
    if (!(key in record) || record[key] == null || record[key] === "") continue;
    const url = httpUrl(record[key]);
    if (url == null) {
      pushError(errors, `${label} 要是 http 或 https 連結。`);
      return null;
    }
    if (url) return url;
  }
  return "";
}

function parseLine(value: unknown, label: string, errors: string[]): LessonLine | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    pushError(errors, `${label} 要是物件，包含 jp、reading、gloss。`);
    return null;
  }
  const record = value as Record<string, unknown>;
  const jp = readRequiredText(record.jp, `${label}的 jp`, MAX_LINE, errors);
  const reading = readRequiredText(record.reading, `${label}的 reading`, MAX_LINE, errors);
  const gloss = readRequiredText(record.gloss, `${label}的 gloss`, MAX_LINE, errors);
  const note = readOptionalText(record.note, `${label}的 note`, MAX_NOTE, errors);
  if (!jp || !reading || !gloss || note == null) return null;
  return note ? { jp, reading, gloss, note } : { jp, reading, gloss };
}

function parseSection(value: unknown, index: number, lessonLabel: string, usedIds: Set<string>, errors: string[]): LessonSection | null {
  const label = `${lessonLabel}第 ${index} 段`;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    pushError(errors, `${label} 要是物件，包含 title 同 lines。`);
    return null;
  }
  const record = value as Record<string, unknown>;
  const title = readRequiredText(record.title, `${label}的 title`, MAX_LABEL, errors);
  const chipText = readOptionalText(record.chip, `${label}的 chip`, MAX_LABEL, errors);
  const note = readOptionalText(record.note, `${label}的 note`, MAX_NOTE, errors);
  let startSec = readSeconds(record.startSec, `${label}的 startSec`, errors, 0);
  let endSec = readSeconds(record.endSec, `${label}的 endSec`, errors, 0);
  if (!Array.isArray(record.lines)) {
    pushError(errors, `${label} 找不到 lines 陣列。`);
    return null;
  }
  if (record.lines.length === 0) {
    pushError(errors, `${label} 沒有句子。`);
    return null;
  }
  if (record.lines.length > MAX_LINES) {
    pushError(errors, `${label} 最多 ${MAX_LINES} 句。`);
    return null;
  }
  const lines: LessonLine[] = [];
  for (let lineIndex = 0; lineIndex < record.lines.length; lineIndex += 1) {
    const line = parseLine(record.lines[lineIndex], `${label}第 ${lineIndex + 1} 句`, errors);
    if (line) lines.push(line);
  }
  if (!title || chipText == null || note == null || startSec == null || endSec == null || lines.length !== record.lines.length) {
    return null;
  }
  if (endSec < startSec) {
    const swap = startSec;
    startSec = endSec;
    endSec = swap;
  }
  const id = uniqueId(domId(typeof record.id === "string" ? record.id : title, `s${index}`), usedIds);
  return {
    id,
    title,
    chip: chipText || title,
    startSec,
    endSec,
    lines,
    ...(note ? { note } : {}),
  };
}

function parseGrammar(value: unknown, lessonLabel: string, errors: string[]): LessonPoint[] | null {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    pushError(errors, `${lessonLabel}的 grammar 必須是陣列。`);
    return null;
  }
  if (value.length > MAX_GRAMMAR) {
    pushError(errors, `${lessonLabel}的 grammar 最多 ${MAX_GRAMMAR} 項。`);
    return null;
  }
  const points: LessonPoint[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const entry = value[index];
    const label = `${lessonLabel}文法第 ${index + 1} 項`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      pushError(errors, `${label} 要是物件，包含 title 同 detail。`);
      continue;
    }
    const record = entry as Record<string, unknown>;
    const title = readRequiredText(record.title, `${label}的 title`, MAX_LABEL, errors);
    const detail = readRequiredText(record.detail, `${label}的 detail`, MAX_DETAIL, errors);
    if (title && detail) points.push({ title, detail });
  }
  if (points.length !== value.length) return null;
  return points;
}

function parseLessonRecord(value: unknown, lessonLabel: string, usedIds: Set<string>, errors: string[]): VideoLesson | null {
  const prefix = lessonLabel ? `${lessonLabel}的 ` : "";
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    pushError(errors, `${lessonLabel || "課堂"}要是物件，包含 title 同 sections。`);
    return null;
  }
  const record = value as Record<string, unknown>;
  const title = readRequiredText(record.title, `${prefix}title`, MAX_TITLE, errors);
  const gloss = readOptionalText(record.gloss, `${prefix}gloss`, MAX_LINE, errors);
  const listLabel = readOptionalText(record.listLabel, `${prefix}listLabel`, MAX_LABEL, errors);
  const joke = readOptionalText(record.joke, `${prefix}joke`, MAX_NOTE, errors);
  const cast = readOptionalText(record.cast, `${prefix}cast`, MAX_NOTE, errors);
  const onScreenCaption = readOptionalText(record.onScreenCaption, `${prefix}onScreenCaption`, MAX_NOTE, errors);
  const credit = readOptionalText(record.credit, `${prefix}credit`, MAX_NOTE, errors);
  const disclaimer = readOptionalText(record.disclaimer, `${prefix}disclaimer`, MAX_NOTE, errors);
  const sourceName = readOptionalText(record.sourceName, `${prefix}sourceName`, MAX_LABEL, errors);
  const sourceHandle = readOptionalText(record.sourceHandle, `${prefix}sourceHandle`, MAX_LABEL, errors);
  const onScreenTitle = readStringList(record.onScreenTitle, `${prefix}onScreenTitle`, errors);
  const reelUrl = pickUrl(record, ["reelUrl", "sourceUrl", "videoUrl"], `${prefix}影片連結`, errors);
  const profileUrl = pickUrl(record, ["profileUrl"], `${prefix}profileUrl`, errors);
  const explicitEmbed = pickUrl(record, ["embedUrl"], `${prefix}embedUrl`, errors);
  if (!Array.isArray(record.sections)) {
    pushError(errors, `${lessonLabel || "課堂"}找不到 sections 陣列。`);
    return null;
  }
  if (record.sections.length === 0) {
    pushError(errors, `${lessonLabel || "課堂"}的 sections 是空的。`);
    return null;
  }
  if (record.sections.length > MAX_SECTIONS) {
    pushError(errors, `${lessonLabel || "課堂"}最多 ${MAX_SECTIONS} 段。`);
    return null;
  }
  const sectionIds = new Set<string>();
  const sections: LessonSection[] = [];
  for (let index = 0; index < record.sections.length; index += 1) {
    const section = parseSection(record.sections[index], index + 1, lessonLabel, sectionIds, errors);
    if (section) sections.push(section);
  }
  const grammar = parseGrammar(record.grammar, lessonLabel, errors);
  const durationFallback = sections.reduce((max, section) => Math.max(max, section.endSec), 0);
  const durationSec = readSeconds(record.durationSec, `${prefix}durationSec`, errors, durationFallback);
  const taughtFallback = durationSec ?? durationFallback;
  const taughtEndSec = readSeconds(record.taughtEndSec, `${prefix}taughtEndSec`, errors, taughtFallback);
  if (
    !title ||
    gloss == null ||
    listLabel == null ||
    joke == null ||
    cast == null ||
    onScreenCaption == null ||
    credit == null ||
    disclaimer == null ||
    sourceName == null ||
    sourceHandle == null ||
    onScreenTitle == null ||
    reelUrl == null ||
    profileUrl == null ||
    explicitEmbed == null ||
    grammar == null ||
    durationSec == null ||
    taughtEndSec == null ||
    sections.length !== record.sections.length
  ) {
    return null;
  }
  const embedUrl = explicitEmbed && isInstagramUrl(explicitEmbed) ? explicitEmbed : embedForVideoUrl(reelUrl);
  return {
    id: uniqueId(lessonId(title, record.id), usedIds),
    title,
    gloss,
    listLabel: listLabel || title,
    onScreenTitle,
    joke,
    cast,
    onScreenCaption,
    credit,
    disclaimer,
    sourceName,
    sourceHandle,
    profileUrl,
    reelUrl,
    embedUrl,
    durationSec,
    taughtEndSec,
    sections,
    grammar,
  };
}

function lessonRecords(data: unknown): unknown[] | null {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  if (Array.isArray(record.lessons)) return record.lessons;
  if (isLessonRecord(data)) return [data];
  return null;
}

export function parseLessonImport(text: string): LessonImportResult {
  if (text.length > MAX_TEXT) return fail("invalid", ["檔案太大（上限約 400KB）。"]);
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, "").trim());
  } catch {
    return fail("invalid", ["檔案不是有效的 JSON。"]);
  }
  if (looksLikeVocab(data)) {
    return fail("vocab", ["呢個係生詞 JSON。請去詞卡頁撳「匯入」。"]);
  }
  const records = lessonRecords(data);
  if (!records) return fail("invalid", ["找不到課堂。要有 title 同 sections。"]);
  if (records.length === 0) return fail("invalid", ["沒有課堂可以加入。"]);
  if (records.length > MAX_LESSONS) return fail("invalid", [`一次最多上載 ${MAX_LESSONS} 課。`]);
  const errors: string[] = [];
  const usedIds = new Set<string>();
  const lessons: VideoLesson[] = [];
  for (let index = 0; index < records.length; index += 1) {
    const lesson = parseLessonRecord(records[index], records.length > 1 ? `第 ${index + 1} 課` : "", usedIds, errors);
    if (lesson) lessons.push(lesson);
    if (errors.length >= 12) break;
  }
  if (errors.length > 0 || lessons.length !== records.length) {
    return fail("invalid", errors.length > 0 ? errors : ["課堂格式不正確。"]);
  }
  return { ok: true, lessons };
}
