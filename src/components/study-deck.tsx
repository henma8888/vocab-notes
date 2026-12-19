"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type UIEvent } from "react";
import { JsonTemplate } from "@/components/json-template";
import { ListReadAloud, type ListReadAloudHandle, type ReadAloudMark } from "@/components/read-aloud-bar";
import { isSpeakControl, SpeakButton, SpeakUnavailableNote, useJapaneseSpeech } from "@/components/speak-button";
import { Button } from "@/components/ui/button";
import { BUILTIN_CARDS } from "@/data/deck";
import { VOCAB_TEMPLATE_JSON } from "@/data/templates";
import { saveImportBatches, useImportBatches, type StoredBatch } from "@/lib/batches";
import { copyText } from "@/lib/copy-text";
import { deckShortcutAction } from "@/lib/deck-keys";
import { ALLOWED_TYPES, parseImport, takeNewWords } from "@/lib/import-deck";
import { reloadLatest } from "@/lib/refresh-app";
import { findCardIndex } from "@/lib/read-aloud";
import { vocabWordToSpeak } from "@/lib/speak-ja";
import {
  cardsMatchingFilter,
  readBrowserStudyPlace,
  resolveStudyPlace,
  writeBrowserStudyPlace,
  type StudyPlace,
} from "@/lib/study-place";
import { FILTERS, posColor, posGroup, shuffleIds, type FilterId, type VocabCard } from "@/lib/vocab";
import { cn } from "@/lib/utils";

const FORMAT_SAMPLE = `{
  "date": "2026-12-03",
  "theme": "便利店",
  "words": [
    {
      "word": "見る",
      "reading": "みる",
      "type": "動詞",
      "meaning": "睇"
    }
  ]
}`;

type Notice = { kind: "ok"; text: string } | { kind: "err"; errors: string[] };

function batchLabel(batch: { date?: string; theme?: string }) {
  return [batch.date, batch.theme].filter(Boolean).join(" · ");
}

function firstVisibleCardIndex(list: HTMLElement): number | null {
  const rows = list.querySelectorAll<HTMLElement>("[data-card-index]");
  const edge = list.getBoundingClientRect().top + 4;
  for (const row of rows) {
    const raw = row.dataset.cardIndex;
    if (raw == null || !/^\d+$/.test(raw)) continue;
    if (row.getBoundingClientRect().bottom > edge) return Number(raw);
  }
  return null;
}

function PlayFromIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
      <path fill="currentColor" d="M2.2 3.2v6.6L7.4 6.5 2.2 3.2Z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        d="M9.4 5h4.4M9.4 8.2h4.4M2.8 11.8h11"
      />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
      <rect x="4" y="4" width="8" height="8" rx="1.2" fill="currentColor" />
    </svg>
  );
}

export function StudyDeck({ active = true }: { active?: boolean }) {
  const speech = useJapaneseSpeech();
  const batches = useImportBatches();
  const fileRef = useRef<HTMLInputElement>(null);
  const manageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const readAloudRef = useRef<ListReadAloudHandle>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [savedPlace] = useState(readBrowserStudyPlace);
  const listScrollRef = useRef(savedPlace?.view === "list" ? savedPlace.listScroll : 0);
  const restoreListScroll = useRef(savedPlace?.view === "list");
  const ignoreListScroll = useRef(false);
  const scrollTimer = useRef<number | null>(null);
  const placeRef = useRef<StudyPlace | null>(null);

  const [filter, setFilter] = useState<FilterId>(savedPlace?.filter ?? "all");
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [copied, setCopied] = useState<{ id: string; field: "word" | "reading" | "example" } | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showFormat, setShowFormat] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [view, setView] = useState<"card" | "list">(savedPlace?.view === "list" ? "list" : "card");
  const [refreshLabel, setRefreshLabel] = useState("重新整理");
  const [readMark, setReadMark] = useState<ReadAloudMark>({ playing: false, cursor: null });

  const allCards = useMemo(() => {
    const imported: VocabCard[] = batches.flatMap((batch) =>
      batch.words.map((word) => ({
        id: word.id,
        word: word.word,
        reading: word.reading,
        type: word.type,
        meaning: word.meaning,
        ...(word.example ? { example: word.example } : {}),
        ...(word.exampleMeaning ? { exampleMeaning: word.exampleMeaning } : {}),
        source: "import" as const,
        batchId: batch.id,
        date: batch.date,
        theme: batch.theme,
      })),
    );
    return [...BUILTIN_CARDS, ...imported];
  }, [batches]);

  const counts = useMemo(() => {
    const tally: Record<string, number> = { all: allCards.length };
    for (const card of allCards) {
      const group = posGroup(card.type);
      tally[group] = (tally[group] ?? 0) + 1;
    }
    return tally;
  }, [allCards]);

  const filtered = useMemo(() => cardsMatchingFilter(allCards, filter), [allCards, filter]);
  const [index, setIndex] = useState(() => resolveStudyPlace(cardsMatchingFilter(allCards, savedPlace?.filter ?? "all"), savedPlace).index);
  const [flippedId, setFlippedId] = useState<string | null>(
    () => resolveStudyPlace(cardsMatchingFilter(allCards, savedPlace?.filter ?? "all"), savedPlace).flippedId,
  );

  const cards = useMemo(() => {
    if (!shuffledOrder) return filtered;
    const byId = new Map(filtered.map((card) => [card.id, card]));
    const ordered: VocabCard[] = [];
    for (const id of shuffledOrder) {
      const card = byId.get(id);
      if (card) ordered.push(card);
    }
    if (ordered.length !== filtered.length) {
      const seen = new Set(ordered.map((card) => card.id));
      for (const card of filtered) {
        if (!seen.has(card.id)) ordered.push(card);
      }
    }
    return ordered;
  }, [filtered, shuffledOrder]);

  const safeIndex = cards.length === 0 ? 0 : Math.min(index, cards.length - 1);
  const card = cards[safeIndex];
  const flipped = Boolean(card && flippedId === card.id);
  const importCount = allCards.length - BUILTIN_CARDS.length;

  function resetListScroll() {
    listScrollRef.current = 0;
    const list = listRef.current;
    if (!list) return;
    ignoreListScroll.current = true;
    list.scrollTop = 0;
    ignoreListScroll.current = false;
  }

  function selectFilter(next: FilterId) {
    setFilter(next);
    setIndex(0);
    setCopyError(null);
    resetListScroll();
    if (shuffledOrder) {
      const nextCards = cardsMatchingFilter(allCards, next);
      setShuffledOrder(shuffleIds(nextCards.map((item) => item.id)));
    }
  }

  function toggleShuffle() {
    setIndex(0);
    setCopyError(null);
    resetListScroll();
    setShuffledOrder((current) => (current ? null : shuffleIds(filtered.map((item) => item.id))));
  }

  const step = useCallback(
    (delta: number) => {
      if (cards.length === 0) return;
      setIndex((current) => {
        const bounded = Math.min(current, cards.length - 1);
        return (bounded + delta + cards.length) % cards.length;
      });
      setCopyError(null);
    },
    [cards.length],
  );

  function toggleFlip() {
    if (!card) return;
    if ((window.getSelection()?.toString() ?? "").length > 0) return;
    setFlippedId((current) => (current === card.id ? null : card.id));
  }

  useEffect(() => {
    if (!active) speech.stop();
  }, [active, speech.stop]);

  useEffect(() => {
    if (view === "list") return;
    setReadMark({ playing: false, cursor: null });
  }, [view]);

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const action = deckShortcutAction(event.key, view, {
        tagName: target.tagName,
        isContentEditable: target.isContentEditable,
        role: target.getAttribute("role"),
      });
      if (!action) return;
      if (action === "next") {
        event.preventDefault();
        step(1);
        return;
      }
      if (action === "previous") {
        event.preventDefault();
        step(-1);
        return;
      }
      if (!card) return;
      event.preventDefault();
      setFlippedId((currentId) => (currentId === card.id ? null : card.id));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, card, step, view]);

  async function onCopy(item: VocabCard, field: "word" | "reading" | "example") {
    const text = field === "word" ? item.word : field === "reading" ? item.reading : item.example;
    if (!text) return;
    const ok = await copyText(text);
    if (!ok) {
      setCopyError("複製失敗。可以長按文字再複製。");
      setCopied(null);
      return;
    }
    setCopyError(null);
    setCopied({ id: item.id, field });
    window.setTimeout(() => {
      setCopied((current) => (current?.id === item.id && current.field === field ? null : current));
    }, 1600);
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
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
    const parsed = parseImport(text);
    if (!parsed.ok) {
      setNotice({ kind: "err", errors: parsed.errors });
      return;
    }
    const { fresh, skipped } = takeNewWords(
      allCards.map((item) => ({
        word: item.word,
        reading: item.reading,
        type: item.type,
        meaning: item.meaning,
      })),
      parsed.words,
    );
    if (fresh.length === 0) {
      setNotice({ kind: "ok", text: `沒有新詞。${skipped} 個已經在卡組裡。` });
      return;
    }
    const batchId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const batch: StoredBatch = {
      id: batchId,
      date: parsed.date,
      theme: parsed.theme,
      importedAt: new Date().toISOString(),
      words: fresh.map((word, wordIndex) => ({ id: `${batchId}-${wordIndex}`, ...word })),
    };
    if (!saveImportBatches([...batches, batch])) {
      setNotice({ kind: "err", errors: ["詞已讀到，但儲存失敗。這個瀏覽器可能擋住了本機儲存。"] });
      return;
    }
    const label = batchLabel(parsed);
    const skippedText = skipped > 0 ? `，略過 ${skipped} 個重複` : "";
    setNotice({
      kind: "ok",
      text: label ? `已加入 ${fresh.length} 個詞${skippedText}（${label}）。` : `已加入 ${fresh.length} 個詞${skippedText}。`,
    });
  }

  function persist(next: StoredBatch[], emptyMessage: string) {
    if (!saveImportBatches(next)) {
      setNotice({ kind: "err", errors: ["儲存失敗。這個瀏覽器可能擋住了本機儲存。"] });
      return;
    }
    setIndex(0);
    resetListScroll();
    setNotice({ kind: "ok", text: emptyMessage });
    if (next.length === 0) setShowManage(false);
  }

  const canonicalIndex = card ? filtered.findIndex((item) => item.id === card.id) : -1;
  placeRef.current = card
    ? {
        cardId: card.id,
        word: card.word,
        reading: card.reading,
        type: card.type,
        meaning: card.meaning,
        index: canonicalIndex >= 0 ? canonicalIndex : safeIndex,
        view,
        flipped: view === "card" && flipped,
        filter,
        listScroll: listScrollRef.current,
      }
    : null;

  useEffect(() => {
    if (placeRef.current) writeBrowserStudyPlace(placeRef.current);
  }, [card?.id, view, filter, flipped, safeIndex]);

  useEffect(
    () => () => {
      if (scrollTimer.current != null) window.clearTimeout(scrollTimer.current);
    },
    [],
  );

  useLayoutEffect(() => {
    if (!active || view !== "list") return;
    const list = listRef.current;
    if (!list || !restoreListScroll.current) return;
    ignoreListScroll.current = true;
    list.scrollTop = listScrollRef.current;
    restoreListScroll.current = false;
    ignoreListScroll.current = false;
  }, [active, view, cards]);

  const readingIndex =
    readMark.playing && readMark.cursor && view === "list" ? findCardIndex(cards, readMark.cursor) : null;
  const resumeIndex =
    readingIndex == null && readMark.cursor && view === "list" ? findCardIndex(cards, readMark.cursor) : null;
  useEffect(() => {
    if (readingIndex == null) return;
    const row = listRef.current?.querySelector<HTMLElement>(`[data-card-index="${readingIndex}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [readingIndex]);

  function onListScroll(event: UIEvent<HTMLUListElement>) {
    const list = event.currentTarget;
    listScrollRef.current = list.scrollTop;
    if (ignoreListScroll.current) return;
    const next = firstVisibleCardIndex(list);
    if (next != null) setIndex((current) => (current === next ? current : next));
    if (scrollTimer.current != null) window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      scrollTimer.current = null;
      const place = placeRef.current;
      if (!place) return;
      writeBrowserStudyPlace({ ...place, listScroll: listScrollRef.current });
    }, 200);
  }

  const copiedField = copied?.id === card?.id ? copied.field : null;
  const source = card ? batchLabel(card) : "";

  return (
    <div role="tabpanel" id="panel-deck" aria-labelledby="tab-deck" className="mt-2.5 flex min-h-0 flex-1 flex-col overflow-y-auto">
        <header className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2">
          <div className="row-span-2 grid size-7 place-items-center rounded-[4px] bg-[#7f382e] font-word text-[15px] leading-none text-[#fffaf4]">
            語
          </div>
          <h1 className="text-[15px] font-semibold leading-none tracking-[0.08em]">詞卡筆記</h1>
          <div className="row-span-2 text-right">
            <div role="group" aria-label="檢視" className="inline-flex rounded-md border border-[#e3d2c2] bg-[#fffaf4] p-px">
              <button
                type="button"
                aria-pressed={view === "card"}
                onClick={() => setView("card")}
                className={cn(
                  "h-6 rounded-[3px] px-1.5 text-[12px] leading-none",
                  view === "card" ? "bg-[#7f382e] text-[#fffaf4]" : "text-[#5c4a3e]",
                )}
              >
                卡片
              </button>
              <button
                type="button"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={cn(
                  "h-6 rounded-[3px] px-1.5 text-[12px] leading-none",
                  view === "list" ? "bg-[#7f382e] text-[#fffaf4]" : "text-[#5c4a3e]",
                )}
              >
                列表
              </button>
            </div>
            <p className="mt-1 text-[13px] leading-tight tabular-nums text-[#7c6758]">
              <span className="sr-only">
                {view === "list"
                  ? `列表共 ${cards.length} 個詞`
                  : `第 ${cards.length === 0 ? 0 : safeIndex + 1} 張，共 ${cards.length} 張`}
              </span>
              <span aria-hidden>
                {view === "list" ? cards.length : `${cards.length === 0 ? 0 : safeIndex + 1} / ${cards.length}`}
              </span>
              {shuffledOrder ? <span className="mt-0.5 block text-[10px] tracking-[0.14em] text-[#7f382e]">隨機</span> : null}
            </p>
          </div>
          <p className="mt-1 text-[11px] leading-none text-[#7c6758]">讀音旁邊撳「讀」，讀出日文</p>
        </header>
        <SpeakUnavailableNote />

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectFilter(item.id)}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[13px] leading-none",
                  active ? "border-transparent font-medium text-[#fffaf4]" : "border-[#e3d2c2] bg-[#fffaf4] text-[#3c2c24]",
                )}
                style={active ? { backgroundColor: item.color } : undefined}
              >
                {active ? null : <span className="size-1.5 rounded-full" style={{ backgroundColor: item.color }} />}
                {item.label}
                <span className={active ? "opacity-80" : "text-[#8a7364]"}>{counts[item.id] ?? 0}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <input
            ref={fileRef}
            data-testid="import-file"
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={onFile}
          />
          <Button type="button" variant="outline" className="h-9 bg-card px-3" onClick={() => fileRef.current?.click()}>
            匯入
          </Button>
          <Button
            type="button"
            variant={shuffledOrder ? "default" : "outline"}
            className={cn("h-9 px-3", !shuffledOrder && "bg-card")}
            aria-pressed={Boolean(shuffledOrder)}
            aria-label={shuffledOrder ? "還原原本順序" : "隨機排序"}
            onClick={toggleShuffle}
          >
            {shuffledOrder ? "還原" : "隨機"}
          </Button>
          <Button type="button" variant="ghost" className="h-9 px-2 text-[#7c6758]" aria-expanded={showFormat} onClick={() => setShowFormat((open) => !open)}>
            格式
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-9 px-2 text-[#7c6758]"
            onClick={() => {
              setRefreshLabel("更新中");
              void reloadLatest()
                .then((ok) => {
                  if (!ok) setRefreshLabel("未連線");
                })
                .catch(() => setRefreshLabel("未連線"))
                .finally(() => {
                  window.setTimeout(() => setRefreshLabel("重新整理"), 1600);
                });
            }}
          >
            {refreshLabel}
          </Button>
          {importCount > 0 ? (
            <button
              type="button"
              className="ml-auto text-[12px] text-[#7c6758] underline-offset-2 hover:underline"
              aria-expanded={showManage}
              onClick={() => {
                setShowManage((open) => {
                  if (!open) window.setTimeout(() => manageRef.current?.scrollIntoView({ block: "nearest" }), 40);
                  return !open;
                });
              }}
            >
              自訂 {importCount}
            </button>
          ) : null}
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

        {showFormat ? (
          <section className="mt-2 rounded-lg border border-[#e3d2c2] bg-[#fffaf4] px-2.5 py-2 text-[12px] leading-relaxed text-[#5c4a3e]">
            <p>date、theme 可省略。副詞、口語會歸入「副詞／口語」。</p>
            <p className="mt-1">可用 type：{ALLOWED_TYPES.join("、")}</p>
            <pre className="mt-1.5 whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-[#3c2c24]">{FORMAT_SAMPLE}</pre>
            <a className="mt-1 inline-block text-[#7f382e] underline-offset-2 hover:underline" href={`${import.meta.env.BASE_URL}example-import.json`} download>
              下載例子
            </a>
          </section>
        ) : null}

        {showManage ? (
          <div ref={manageRef} className="mt-2 rounded-lg border border-[#e3d2c2] bg-[#fffaf4]">
            <ul className="divide-y divide-[#eadfd2]">
              {batches.map((batch) => (
                <li key={batch.id} className="flex items-center gap-2 px-2.5 py-1.5 text-[13px]">
                  <span className="min-w-0 flex-1 truncate">
                    {batchLabel(batch) || "未命名"}
                    <span className="text-[#8a7364]"> · {batch.words.length} 個</span>
                  </span>
                  <Button type="button" variant="ghost" className="h-8 px-2 text-[#7f382e]" onClick={() => persist(batches.filter((item) => item.id !== batch.id), "已移除這份詞表。")}>
                    移除
                  </Button>
                </li>
              ))}
            </ul>
            {batches.length > 1 ? (
              <div className="border-t border-[#eadfd2] px-2.5 py-1.5">
                <Button type="button" variant="ghost" className="h-8 px-2 text-[#7f382e]" onClick={() => persist([], "已清除全部自訂詞。")}>
                  清除全部
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {view === "list" ? (
          <div className="mt-2 flex min-h-48 flex-1 flex-col">
          {speech.support === "ready" ? (
            <ListReadAloud ref={readAloudRef} cards={cards} fullDeck={allCards} enabled={active} onMark={setReadMark} />
          ) : null}
          {copyError ? <p className="mb-1 text-[12px] text-[#7a332c]">{copyError}</p> : null}
          <ul ref={listRef} onScroll={onListScroll} className="min-h-0 flex-1 overflow-y-auto border-t border-[#e5d3c0]" aria-label="詞表">
            {cards.length === 0 ? <li className="py-2 text-center text-[13px] text-[#7c6758]">這個詞性未有詞。</li> : null}
            {cards.map((item, itemIndex) => {
              const wordCopied = copied?.id === item.id && copied.field === "word";
              const readingCopied = copied?.id === item.id && copied.field === "reading";
              const exampleCopied = copied?.id === item.id && copied.field === "example";
              const playingHere = readingIndex === itemIndex;
              const resumeHere = resumeIndex === itemIndex;
              return (
                <li
                  key={item.id}
                  data-card-index={itemIndex}
                  aria-current={playingHere ? "true" : undefined}
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1.5 border-b border-[#eadfd2] py-1",
                    playingHere && "bg-[#f0d3b4] shadow-[inset_3px_0_0_#7f382e]",
                    resumeHere && "shadow-[inset_3px_0_0_#7f382e]",
                  )}
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5">
                      <span lang="ja" className="font-word text-[16px] leading-none">{item.word}</span>
                      <span lang="ja" className="font-kana text-[13px] leading-none text-[#3d5670]">{item.reading}</span>
                      <SpeakButton speechId={`vocab:${item.id}`} text={vocabWordToSpeak(item)} description={item.word} />
                      {speech.support === "ready" ? (
                        <button
                          type="button"
                          data-speak-control=""
                          aria-pressed={playingHere}
                          aria-label={playingHere ? `停止由 ${item.word} 連讀` : `由 ${item.word} 開始連讀`}
                          onPointerDown={(event) => event.stopPropagation()}
                          onPointerUp={(event) => event.stopPropagation()}
                          onClick={() => readAloudRef.current?.toggleAt(itemIndex)}
                          className={
                            playingHere
                              ? "inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded border border-transparent bg-[#7f382e] px-1.5 text-[11px] leading-none text-[#fffaf4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a15b45]"
                              : "inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded border border-[#e3d2c2] bg-[#fffaf4] px-1.5 text-[11px] leading-none text-[#5c4a3e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a15b45]"
                          }
                        >
                          {playingHere ? <StopIcon /> : <PlayFromIcon />}
                          {playingHere ? "停" : "由此"}
                        </button>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-[12px] leading-4 break-words">
                      <span className="mr-1" style={{ color: posColor(item.type) }}>{item.type}</span>
                      <span lang="zh-Hant">{item.meaning}</span>
                    </p>
                    {item.example ? (
                      <p className="mt-0.5 text-[12px] leading-4 break-words">
                        <span lang="ja" className="select-text font-kana">{item.example}</span>
                        {item.exampleMeaning ? (
                          <span lang="zh-Hant" className="select-text ml-1.5 text-[#8a7364]">{item.exampleMeaning}</span>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={`複製詞語 ${item.word}`}
                      onClick={() => onCopy(item, "word")}
                      className="h-7 min-w-7 rounded border border-[#e3d2c2] bg-[#fffaf4] px-1 text-[11px] leading-none text-[#5c4a3e]"
                    >
                      {wordCopied ? "已" : "詞"}
                    </button>
                    <button
                      type="button"
                      aria-label={`複製讀音 ${item.reading}`}
                      onClick={() => onCopy(item, "reading")}
                      className="h-7 min-w-7 rounded border border-[#e3d2c2] bg-[#fffaf4] px-1 text-[11px] leading-none text-[#5c4a3e]"
                    >
                      {readingCopied ? "已" : "音"}
                    </button>
                    {item.example ? (
                      <button
                        type="button"
                        aria-label={`複製例句 ${item.example}`}
                        onClick={() => onCopy(item, "example")}
                        className="h-7 min-w-7 rounded border border-[#e3d2c2] bg-[#fffaf4] px-1 text-[11px] leading-none text-[#5c4a3e]"
                      >
                        {exampleCopied ? "已" : "句"}
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          </div>
        ) : card ? (
          <>
            <div
              className="card-scene mt-2.5 rounded-[14px] outline-none focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#7f382e]"
              role="button"
              tabIndex={0}
              aria-pressed={flipped}
              aria-label={
                flipped
                  ? `${card.word}，讀音 ${card.reading}，${card.type}，${card.meaning}${
                      card.example
                        ? `。例句 ${card.example}${card.exampleMeaning ? `，${card.exampleMeaning}` : ""}`
                        : ""
                    }。翻回正面`
                  : `${card.word}，翻開答案`
              }
              onPointerDown={(event) => {
                if (isSpeakControl(event.target)) return;
                pointer.current = { x: event.clientX, y: event.clientY };
              }}
              onPointerUp={(event) => {
                if (isSpeakControl(event.target)) {
                  pointer.current = null;
                  return;
                }
                const start = pointer.current;
                pointer.current = null;
                if (!start) return;
                if (Math.abs(event.clientX - start.x) > 8 || Math.abs(event.clientY - start.y) > 8) return;
                toggleFlip();
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                if (isSpeakControl(event.target)) return;
                if (event.target instanceof Element && event.target.closest("button")) return;
                event.preventDefault();
                if (!card) return;
                setFlippedId((current) => (current === card.id ? null : card.id));
              }}
            >
              <div key={card.id} className={cn("card-inner", flipped && "is-flipped")}>
                <div className="card-face card-front" aria-hidden={flipped}>
                  <div className="paper">
                    <div className="flex items-center justify-between gap-2 px-3.5 pt-3 text-[11px] tracking-[0.14em] text-[#8a7364]">
                      <span>詞語</span>
                      {card.source === "import" ? <span className="max-w-[65%] truncate tracking-normal">{source || "自訂"}</span> : null}
                    </div>
                    <div className="flex flex-1 items-center justify-center px-4">
                      <p lang="ja" className="select-text text-center font-word text-[clamp(2.55rem,12vw,3.65rem)] leading-none tracking-[0.04em] break-words">
                        {card.word}
                      </p>
                    </div>
                    <p className="px-3.5 pb-3 text-center text-[11px] text-[#8a7364]">點一下翻面</p>
                  </div>
                </div>
                <div className="card-face card-back" aria-hidden={!flipped} inert={!flipped ? true : undefined}>
                  <div className="paper">
                    <div className="flex items-center justify-between px-3.5 pt-3 text-[11px] tracking-[0.14em] text-[#8a7364]">
                      <span>答案</span>
                      <span>點一下翻回</span>
                    </div>
                    <div className="flex flex-1 flex-col justify-center gap-2 px-4 py-2">
                      <div className="flex items-start gap-2">
                        <p lang="ja" className="min-w-0 flex-1 select-text font-kana text-[clamp(1.7rem,8vw,2.2rem)] leading-none tracking-[0.06em] text-[#3d5670] break-words">
                          {card.reading}
                        </p>
                        <SpeakButton speechId={`vocab:${card.id}`} text={vocabWordToSpeak(card)} description={card.word} />
                      </div>
                      <span
                        className="w-fit rounded-full px-2 py-0.5 text-[12px] leading-5 text-[#fffaf4]"
                        style={{ backgroundColor: posColor(card.type) }}
                      >
                        {card.type}
                      </span>
                      <p lang="zh-Hant" className="select-text text-[1.4rem] font-medium leading-snug break-words">
                        {card.meaning}
                      </p>
                      {card.example ? (
                        <div className="border-t border-[#eadfd2] pt-1.5">
                          <p className="text-[11px] leading-none tracking-[0.14em] text-[#8a7364]">例句</p>
                          <p lang="ja" className="select-text mt-1 font-kana text-[15px] leading-snug break-words">
                            {card.example}
                          </p>
                          {card.exampleMeaning ? (
                            <p lang="zh-Hant" className="select-text text-[12px] leading-snug break-words text-[#7c6758]">
                              {card.exampleMeaning}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                      {source ? <p className="text-[11px] text-[#8a7364]">{source}</p> : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <Button type="button" className="h-11" onClick={() => onCopy(card, "word")}>
                {copiedField === "word" ? "已複製" : "複製詞語"}
              </Button>
              <Button type="button" variant="outline" className="h-11 bg-card" onClick={() => onCopy(card, "reading")}>
                {copiedField === "reading" ? "已複製" : "複製讀音"}
              </Button>
            </div>
            {card.example ? (
              <Button
                type="button"
                variant="outline"
                className="mt-1.5 h-9 w-full bg-card"
                onClick={() => onCopy(card, "example")}
              >
                {copiedField === "example" ? "已複製" : "複製例句"}
              </Button>
            ) : null}
            <p className="sr-only" aria-live="polite">
              {copiedField === "word"
                ? `已複製 ${card.word}`
                : copiedField === "reading"
                  ? `已複製 ${card.reading}`
                  : copiedField === "example"
                    ? `已複製 ${card.example}`
                    : ""}
            </p>
            {copyError ? <p className="mt-1 text-[12px] text-[#7a332c]">{copyError}</p> : null}
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-11 bg-card" onClick={() => step(-1)}>
                上一張
              </Button>
              <Button type="button" variant="outline" className="h-11 bg-card" onClick={() => step(1)}>
                下一張
              </Button>
            </div>
          </>
        ) : (
          <p className="mt-6 text-center text-sm text-[#7c6758]">這個詞性未有詞。</p>
        )}
        <JsonTemplate
          id="vocab-json-template"
          title="詞卡 JSON 模版"
          hint="複製呢段，改好再用上面「匯入」。example、exampleMeaning 可省略。匯入嘅詞只留喺呢部機。"
          json={VOCAB_TEMPLATE_JSON}
          downloadHref={`${import.meta.env?.BASE_URL ?? ""}vocab-template.json`}
        />
    </div>
  );
}
