import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { JsonTemplate, revealJsonTemplate } from "@/components/json-template";
import { SpeakButton, SpeakUnavailableNote, useJapaneseSpeech } from "@/components/speak-button";
import { Button } from "@/components/ui/button";
import {
  LESSONS,
  formatClock,
  formatSpan,
  lessonLyricText,
  lessonReadingText,
  sectionLyricText,
  sectionReadingText,
  type LessonLine,
  type VideoLesson,
} from "@/data/lessons";
import { LESSON_TEMPLATE_JSON } from "@/data/templates";
import { resolveLessonId, type AppRoute } from "@/lib/app-route";
import { copyText } from "@/lib/copy-text";
import { isInstagramUrl, parseLessonImport } from "@/lib/import-lesson";
import { mergeImportedLessons, saveImportedLessons, useImportedLessons } from "@/lib/lesson-store";
import { lessonLineToSpeak, lessonSectionToSpeak } from "@/lib/speak-ja";
import { cn } from "@/lib/utils";

const SECTION_COLORS = ["#7f382e", "#8d4329", "#556332", "#2a4d66", "#7a4e22", "#5e4460", "#b55248", "#3d5670"];

type Notice = { kind: "ok"; text: string } | { kind: "err"; errors: string[] };

function importSummary(added: number, updated: number, title: string): string {
  if (added === 1 && updated === 0) return `已加入「${title}」。`;
  if (added === 0 && updated === 1) return `已更新「${title}」。`;
  const parts = [added > 0 ? `加入 ${added} 課` : "", updated > 0 ? `更新 ${updated} 課` : ""].filter(Boolean);
  return `已${parts.join("，")}。`;
}

function sectionColor(index: number): string {
  return SECTION_COLORS[index % SECTION_COLORS.length] ?? "#7f382e";
}

function scrollToId(id: string) {
  const node = document.getElementById(id);
  if (!node) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

function CopyChip({
  label,
  copied,
  ariaLabel,
  onClick,
}: {
  label: string;
  copied: boolean;
  ariaLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="h-7 shrink-0 cursor-pointer rounded border border-[#e3d2c2] bg-[#fffaf4] px-1.5 text-[11px] leading-none text-[#5c4a3e]"
    >
      {copied ? "已複製" : label}
    </button>
  );
}

function LyricLine({
  line,
  speechId,
  copied,
  onCopy,
}: {
  line: LessonLine;
  speechId: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-1.5 border-t border-[#eadfd2] py-1.5 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <p lang="ja" className="select-text text-pretty font-word text-[18px] leading-snug break-words">
          {line.jp}
        </p>
        <div className="mt-0.5 flex items-start gap-1.5">
          <p lang="ja" className="min-w-0 flex-1 select-text font-kana text-[13px] leading-snug break-words text-[#3d5670]">
            {line.reading}
          </p>
          <SpeakButton speechId={speechId} text={lessonLineToSpeak(line)} description={line.jp} />
        </div>
        <p lang="zh-Hant" className="select-text mt-0.5 text-[13px] leading-snug break-words">
          {line.gloss}
        </p>
        {line.note ? (
          <p lang="zh-Hant" className="select-text mt-1 text-[12px] leading-relaxed break-words text-[#7c6758]">
            <span className="mr-1 tracking-[0.14em] text-[#8a7364]">文法</span>
            {line.note}
          </p>
        ) : null}
      </div>
      <CopyChip label="複製" copied={copied} ariaLabel={`複製歌詞 ${line.jp}`} onClick={onCopy} />
    </div>
  );
}

export function LessonPanel({ route, onNavigate }: { route: AppRoute; onNavigate: (route: AppRoute) => void }) {
  const speech = useJapaneseSpeech();
  useEffect(() => () => speech.stop(), [speech.stop]);
  const imported = useImportedLessons();
  const lessons = [...LESSONS, ...imported];
  const activeId = route.tab === "lessons" ? resolveLessonId(route.lessonId, lessons) : lessons[0]?.id ?? null;
  const lesson = lessons.find((item) => item.id === activeId) ?? null;
  const fileRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [showEmbed, setShowEmbed] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onCopy(key: string, text: string) {
    const ok = await copyText(text);
    if (!ok) {
      setCopyError("複製失敗。可以長按文字再複製。");
      setCopied(null);
      return;
    }
    setCopyError(null);
    setCopied(key);
  }

  async function onLessonFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > 400_000) {
      setNotice({ kind: "err", errors: ["檔案太大（上限約 400KB）。"] });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setNotice({ kind: "err", errors: ["讀不到這個檔案。"] });
      return;
    }
    const parsed = parseLessonImport(text);
    if (!parsed.ok) {
      setNotice({ kind: "err", errors: parsed.errors });
      return;
    }
    const merged = mergeImportedLessons(imported, parsed.lessons);
    if (!merged.ok) {
      setNotice({ kind: "err", errors: [merged.error] });
      return;
    }
    if (!saveImportedLessons(merged.lessons)) {
      setNotice({ kind: "err", errors: ["儲存失敗。這個瀏覽器可能擋住了本機儲存。"] });
      return;
    }
    const first = parsed.lessons[0];
    if (first) onNavigate({ tab: "lessons", lessonId: first.id });
    setNotice({ kind: "ok", text: importSummary(merged.added, merged.updated, first?.listLabel ?? "課堂") });
  }

  function removeImported(id: string) {
    if (!saveImportedLessons(imported.filter((item) => item.id !== id))) {
      setNotice({ kind: "err", errors: ["儲存失敗。這個瀏覽器可能擋住了本機儲存。"] });
      return;
    }
    if (lesson?.id === id) onNavigate({ tab: "lessons", lessonId: null });
    setNotice({ kind: "ok", text: "已移除這課。" });
  }

  return (
    <div role="tabpanel" id="panel-lessons" aria-labelledby="tab-lessons" className="mt-2.5">
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2">
        <div className="row-span-2 grid size-7 place-items-center rounded-[4px] bg-[#7f382e] font-word text-[15px] leading-none text-[#fffaf4]">
          語
        </div>
        <h1 className="text-[15px] font-semibold leading-none tracking-[0.08em]">詞卡筆記</h1>
        <p className="row-span-2 text-right text-[13px] leading-tight tabular-nums text-[#7c6758]">{lessons.length} 課</p>
        <p className="mt-1 text-[11px] leading-none text-[#7c6758]">讀音旁邊撳「讀」，讀出日文</p>
      </header>
      <SpeakUnavailableNote />

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <input
          ref={fileRef}
          data-testid="lesson-import-file"
          className="sr-only"
          type="file"
          accept=".json,application/json"
          onChange={onLessonFile}
        />
        <Button type="button" variant="outline" className="h-9 bg-card px-3" onClick={() => fileRef.current?.click()}>
          上載課堂
        </Button>
        <button
          type="button"
          className="h-9 cursor-pointer px-1 text-[12px] text-[#7c6758] underline-offset-2 hover:underline"
          onClick={() => revealJsonTemplate("lesson-json-template")}
        >
          頁底模版
        </button>
        <p className="min-w-0 flex-1 text-[12px] leading-snug text-[#7c6758]">上載嘅課只留喺呢部機，唔會放到網上。</p>
      </div>

      {notice ? (
        <div
          className={cn(
            "mt-2 max-h-32 overflow-auto rounded-lg px-2.5 py-2 text-[13px] leading-snug",
            notice.kind === "ok" ? "bg-[#e7f0e4] text-[#2d4a32]" : "bg-[#f8ece6] text-[#7a332c]",
          )}
          role={notice.kind === "ok" ? "status" : "alert"}
        >
          <div className="flex items-start gap-2">
            {notice.kind === "ok" ? (
              <p className="min-w-0 flex-1">{notice.text}</p>
            ) : (
              <ul className="min-w-0 flex-1 list-disc pl-4">
                {notice.errors.map((error, errorIndex) => (
                  <li key={`${errorIndex}-${error}`}>{error}</li>
                ))}
              </ul>
            )}
            <button type="button" className="shrink-0 text-[12px] underline-offset-2 hover:underline" onClick={() => setNotice(null)}>
              關閉
            </button>
          </div>
        </div>
      ) : null}

      {imported.length > 0 ? (
        <ul className="mt-2 divide-y divide-[#eadfd2] rounded-lg border border-[#e3d2c2] bg-[#fffaf4]">
          {imported.map((item) => (
            <li key={item.id} className="flex items-center gap-2 px-2.5 py-1.5 text-[13px]">
              <span className="min-w-0 flex-1 truncate">{item.listLabel}</span>
              <Button type="button" variant="ghost" className="h-8 px-2 text-[#7f382e]" onClick={() => removeImported(item.id)}>
                移除
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      <nav aria-label="課堂" className="mt-2.5">
        <ul className="flex flex-wrap gap-1.5">
          {lessons.map((item) => {
            const selected = item.id === lesson?.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={selected ? "true" : undefined}
                  onClick={() => onNavigate({ tab: "lessons", lessonId: item.id })}
                  className={cn(
                    "flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[13px] leading-none",
                    selected ? "border-transparent bg-[#7f382e] font-medium text-[#fffaf4]" : "border-[#e3d2c2] bg-[#fffaf4] text-[#3c2c24]",
                  )}
                >
                  {selected ? null : <span className="size-1.5 rounded-full bg-[#7f382e]" />}
                  {item.listLabel}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {lesson ? <LessonBody lesson={lesson} copied={copied} copyError={copyError} showEmbed={showEmbed} onToggleEmbed={() => setShowEmbed((open) => !open)} onCopy={onCopy} onBack={() => onNavigate({ tab: "deck" })} /> : (
        <p className="mt-6 text-center text-sm text-[#7c6758]">未有呢課。</p>
      )}
      <JsonTemplate
        id="lesson-json-template"
        title="課堂 JSON 模版"
        hint="複製呢段，改好再用上面「上載課堂」。上載嘅課只留喺呢部機，唔會放到網上。"
        json={LESSON_TEMPLATE_JSON}
        downloadHref={`${import.meta.env?.BASE_URL ?? ""}lesson-template.json`}
      />
    </div>
  );
}

function LessonBody({
  lesson,
  copied,
  copyError,
  showEmbed,
  onToggleEmbed,
  onCopy,
  onBack,
}: {
  lesson: VideoLesson;
  copied: string | null;
  copyError: string | null;
  showEmbed: boolean;
  onToggleEmbed: () => void;
  onCopy: (key: string, text: string) => void;
  onBack: () => void;
}) {
  const showOnScreen = lesson.onScreenTitle.length > 0 || Boolean(lesson.joke || lesson.cast || lesson.onScreenCaption);
  const showAdCut = lesson.taughtEndSec > 0 && lesson.taughtEndSec < lesson.durationSec;
  return (
    <article className="mt-2.5">
      <p className="sr-only" aria-live="polite">
        {copied ? "已複製" : ""}
      </p>
      {copyError ? <p className="mb-2 text-[12px] text-[#7a332c]">{copyError}</p> : null}

      <header className="rounded-xl border border-[#e5d3c0] border-l-[3px] border-l-[#b55248] bg-[#fffaf4] px-3 py-2.5">
        <h2 lang="ja" className="select-text text-pretty font-word text-[clamp(1.25rem,5.6vw,1.7rem)] leading-tight break-words">
          {lesson.title}
        </h2>
        {lesson.gloss ? (
          <p lang="zh-Hant" className="select-text mt-1 text-[14px] leading-snug">
            {lesson.gloss}
          </p>
        ) : null}
        {showOnScreen ? (
          <div className="mt-2 rounded-lg bg-[#f6ebdd] px-2.5 py-2">
            {lesson.onScreenTitle.length > 0 ? (
              <>
                <p className="text-[10px] leading-none tracking-[0.14em] text-[#8a7364]">片上標題</p>
                {lesson.onScreenTitle.map((line) => (
                  <p key={line} lang="zh-Hant" className="select-text mt-1 text-[14px] leading-snug font-medium">
                    {line}
                  </p>
                ))}
              </>
            ) : null}
            {lesson.joke ? (
              <p lang="zh-Hant" className="select-text mt-1.5 text-[12px] leading-relaxed text-[#5c4a3e]">
                {lesson.joke}
              </p>
            ) : null}
            {lesson.cast ? (
              <p lang="zh-Hant" className="select-text text-[12px] leading-relaxed text-[#5c4a3e]">
                {lesson.cast}
              </p>
            ) : null}
            {lesson.onScreenCaption ? (
              <p lang="zh-Hant" className="select-text mt-1 text-[12px] leading-relaxed text-[#7c6758]">
                {lesson.onScreenCaption}
              </p>
            ) : null}
          </div>
        ) : null}
        {lesson.credit ? (
          <p lang="zh-Hant" className="select-text mt-2 text-[12px] leading-relaxed text-[#5c4a3e]">
            {lesson.credit}
          </p>
        ) : null}
        {lesson.disclaimer ? (
          <p lang="zh-Hant" className="select-text mt-1 text-[12px] leading-relaxed text-[#7c6758]">
            {lesson.disclaimer}
          </p>
        ) : null}
        {lesson.profileUrl ? (
          <p className="mt-1 text-[12px] leading-relaxed">
            來源
            <a
              href={lesson.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 text-[#7f382e] underline underline-offset-2"
            >
              {lesson.sourceName && lesson.sourceHandle
                ? `${lesson.sourceName}（${lesson.sourceHandle}）`
                : lesson.sourceName || lesson.sourceHandle || lesson.profileUrl}
            </a>
          </p>
        ) : null}
        {lesson.reelUrl ? (
          <a
            href={lesson.reelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#7f382e] text-[14px] font-medium text-[#fffaf4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a15b45]"
          >
            {isInstagramUrl(lesson.reelUrl) ? "開 Instagram 原片" : "開原片"}
          </a>
        ) : null}
        {lesson.durationSec > 0 ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#8a7364]">
            片長約 {formatClock(lesson.durationSec)}。時間係大約位置，喺原片拖去嗰度。
            {showAdCut ? `教到約 ${formatClock(lesson.taughtEndSec)}，片尾廣告未收。` : null}
          </p>
        ) : null}
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className="h-9 cursor-pointer rounded-lg border border-[#e3d2c2] bg-[#fffaf4] text-[13px] text-[#3c2c24]"
            onClick={() => onCopy("lyrics", lessonLyricText(lesson))}
          >
            {copied === "lyrics" ? "已複製" : "複製全部歌詞"}
          </button>
          <button
            type="button"
            className="h-9 cursor-pointer rounded-lg border border-[#e3d2c2] bg-[#fffaf4] text-[13px] text-[#3c2c24]"
            onClick={() => onCopy("readings", lessonReadingText(lesson))}
          >
            {copied === "readings" ? "已複製" : "複製全部讀音"}
          </button>
        </div>
        {lesson.embedUrl ? (
          <button
            type="button"
            className="mt-1.5 h-8 w-full cursor-pointer text-[12px] text-[#7c6758] underline-offset-2 hover:underline"
            aria-expanded={showEmbed}
            onClick={onToggleEmbed}
          >
            {showEmbed ? "收起頁面入面嘅原片" : "頁面入面睇原片"}
          </button>
        ) : null}
        {lesson.embedUrl && showEmbed ? (
          <div className="mt-1.5">
            <iframe
              title={`${lesson.sourceName} Instagram 原片`}
              src={lesson.embedUrl}
              className="h-[28rem] w-full rounded-lg border border-[#e3d2c2] bg-white"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="fullscreen; encrypted-media; picture-in-picture"
            />
            <p className="mt-1 text-[11px] leading-relaxed text-[#8a7364]">播唔到就用上面個連結。片留喺 Instagram，呢度唔存放影片。</p>
          </div>
        ) : null}
      </header>

      <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="段落">
        {lesson.sections.map((section, index) => (
          <button
            key={section.id}
            type="button"
            onClick={() => scrollToId(`lesson-section-${section.id}`)}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#e3d2c2] bg-[#fffaf4] px-2.5 text-[12px] leading-none text-[#3c2c24]"
          >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: sectionColor(index) }} />
            {index + 1} {section.chip}
          </button>
        ))}
        {lesson.grammar.length > 0 ? (
          <button
            type="button"
            onClick={() => scrollToId("lesson-grammar")}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#e3d2c2] bg-[#fffaf4] px-2.5 text-[12px] leading-none text-[#3c2c24]"
          >
            <span className="size-1.5 rounded-full bg-[#556332]" />
            文法
          </button>
        ) : null}
      </div>

      <div className="mt-2.5 space-y-2">
        {lesson.sections.map((section, index) => {
          const color = sectionColor(index);
          const lyricKey = `section-lyric:${section.id}`;
          const readingKey = `section-reading:${section.id}`;
          return (
            <section
              key={section.id}
              id={`lesson-section-${section.id}`}
              className="scroll-mt-4 rounded-xl border border-[#e5d3c0] bg-[#fffaf4] px-3 py-2.5"
              style={{ borderLeftWidth: 3, borderLeftColor: color }}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="flex min-w-0 items-center gap-1.5 text-[14px] leading-snug font-medium">
                  <span
                    className="grid size-5 shrink-0 place-items-center rounded-full text-[11px] leading-none text-[#fffaf4]"
                    style={{ backgroundColor: color }}
                  >
                    {index + 1}
                  </span>
                  <span className="break-words">{section.title}</span>
                </h3>
                {section.startSec > 0 || section.endSec > 0 ? (
                  <span className="shrink-0 rounded-full bg-[#f3e4d4] px-2 py-0.5 text-[11px] leading-5 tabular-nums text-[#7f382e]">
                    約 {formatSpan(section.startSec, section.endSec)}
                  </span>
                ) : null}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <CopyChip
                  label="複製歌詞"
                  copied={copied === lyricKey}
                  ariaLabel={`複製${section.title}歌詞`}
                  onClick={() => onCopy(lyricKey, sectionLyricText(section))}
                />
                <CopyChip
                  label="複製讀音"
                  copied={copied === readingKey}
                  ariaLabel={`複製${section.title}讀音`}
                  onClick={() => onCopy(readingKey, sectionReadingText(section))}
                />
                <SpeakButton
                  speechId={`lesson-section:${section.id}`}
                  text={lessonSectionToSpeak(section)}
                  description={section.title}
                />
              </div>
              <div className="mt-1.5">
                {section.lines.map((line, lineIndex) => (
                  <LyricLine
                    key={`${section.id}-${lineIndex}`}
                    line={line}
                    speechId={`lesson-line:${section.id}:${lineIndex}`}
                    copied={copied === `line:${section.id}:${lineIndex}`}
                    onCopy={() => onCopy(`line:${section.id}:${lineIndex}`, line.jp)}
                  />
                ))}
              </div>
              {section.note ? (
                <p lang="zh-Hant" className="select-text mt-1.5 rounded-md bg-[#f6ebdd] px-2 py-1.5 text-[12px] leading-relaxed text-[#5c4a3e]">
                  {section.note}
                </p>
              ) : null}
            </section>
          );
        })}
      </div>

      {lesson.grammar.length > 0 ? (
        <section id="lesson-grammar" className="scroll-mt-4 mt-2 rounded-xl border border-[#e5d3c0] border-l-[3px] border-l-[#556332] bg-[#fffaf4] px-3 py-2.5">
          <h3 className="text-[14px] font-medium">想記住嘅文法</h3>
          <ul className="mt-1.5 space-y-1.5">
            {lesson.grammar.map((point) => (
              <li key={point.title} className="text-[13px] leading-relaxed">
                <p lang="ja" className="select-text font-medium text-[#2a4d66]">
                  {point.title}
                </p>
                <p lang="zh-Hant" className="select-text text-[#5c4a3e]">
                  {point.detail}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <button type="button" className="mt-3 h-9 w-full cursor-pointer text-[13px] text-[#7c6758] underline-offset-2 hover:underline" onClick={onBack}>
        返去詞卡
      </button>
    </article>
  );
}
