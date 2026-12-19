import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { englishGloss } from "@/data/english-gloss";
import { useJapaneseSpeech } from "@/components/speak-button";
import {
  createReadAloud,
  formatRate,
  READ_ALOUD_HINT,
  READ_RATE_STEPS,
  readBrowserReadAloudPrefs,
  resumeNote,
  stepReadRate,
  TRANSLATION_OPTIONS,
  translationStatusNote,
  writeBrowserReadAloudPrefs,
  resolveReadCursor,
  type ReadAloudPlayer,
  type ReadAloudPrefs,
  type ReadCursor,
  type TranslationLang,
} from "@/lib/read-aloud";
import { getSharedSpeechPort } from "@/lib/speak-ja";
import type { CardIdentity } from "@/lib/study-place";

export type ReadAloudMark = {
  playing: boolean;
  cursor: ReadCursor | null;
};

export type ListReadAloudHandle = {
  startAt: (index: number) => void;
  toggleAt: (index: number) => void;
};

type ListReadAloudProps = {
  cards: readonly CardIdentity[];
  fullDeck: readonly CardIdentity[];
  enabled: boolean;
  onMark: (mark: ReadAloudMark) => void;
};

const LIST_JUMP_HINT = "點任何一詞旁「由此」，由該詞開始連讀。";

export const ListReadAloud = forwardRef<ListReadAloudHandle, ListReadAloudProps>(function ListReadAloud(
  { cards, fullDeck, enabled, onMark },
  ref,
) {
  const speech = useJapaneseSpeech();
  const [prefs, setPrefs] = useState(readBrowserReadAloudPrefs);
  const [playing, setPlaying] = useState(false);
  const [resumeMessage, setResumeMessage] = useState<string | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const onMarkRef = useRef(onMark);
  onMarkRef.current = onMark;
  const playerRef = useRef<ReadAloudPlayer | null>(null);
  const listKeyRef = useRef(cards.map((card) => card.id).join("\u001f"));

  const persist = useCallback((next: ReadAloudPrefs) => {
    prefsRef.current = next;
    setPrefs(next);
    writeBrowserReadAloudPrefs(next);
  }, []);

  const callbacks = useRef({
    onCard(cursor: ReadCursor) {
      persist({ ...prefsRef.current, cursor });
      setPlaying(true);
    },
    onDone() {
      persist({ ...prefsRef.current, cursor: null });
      setPlaying(false);
      setResumeMessage(null);
    },
    onInterrupt() {
      setPlaying(false);
    },
  });
  callbacks.current.onCard = (cursor) => {
    persist({ ...prefsRef.current, cursor });
    setPlaying(true);
  };
  callbacks.current.onDone = () => {
    persist({ ...prefsRef.current, cursor: null });
    setPlaying(false);
    setResumeMessage(null);
  };
  callbacks.current.onInterrupt = () => {
    setPlaying(false);
  };

  function ensurePlayer(): ReadAloudPlayer {
    if (!playerRef.current) {
      playerRef.current = createReadAloud(getSharedSpeechPort(), {
        onCard: (cursor) => callbacks.current.onCard(cursor),
        onDone: () => callbacks.current.onDone(),
        onInterrupt: () => callbacks.current.onInterrupt(),
      });
    }
    return playerRef.current;
  }

  useEffect(() => {
    return () => {
      const cursor = playerRef.current?.stop() ?? null;
      if (cursor) writeBrowserReadAloudPrefs({ ...prefsRef.current, cursor });
      playerRef.current?.dispose();
      playerRef.current = null;
      onMarkRef.current({ playing: false, cursor: null });
    };
  }, []);

  useEffect(() => {
    if (enabled) return;
    const cursor = playerRef.current?.stop() ?? null;
    if (cursor) persist({ ...prefsRef.current, cursor });
    setPlaying(false);
  }, [enabled, persist]);

  const listKey = cards.map((card) => card.id).join("\u001f");
  useEffect(() => {
    if (listKeyRef.current === listKey) return;
    listKeyRef.current = listKey;
    if (!playerRef.current?.playing()) return;
    const cursor = playerRef.current.stop();
    setPlaying(false);
    if (cursor) persist({ ...prefsRef.current, cursor });
  }, [listKey, persist]);

  useEffect(() => {
    onMarkRef.current({ playing, cursor: prefs.cursor });
  }, [playing, prefs.cursor]);

  const startAt = useCallback(
    (itemIndex: number) => {
      if (!enabled || cards.length === 0) return;
      if (itemIndex < 0 || itemIndex >= cards.length) return;
      ensurePlayer().stop();
      speech.stop();
      setResumeMessage(null);
      ensurePlayer().start({
        cards,
        index: itemIndex,
        lang: prefsRef.current.lang,
        rate: prefsRef.current.rate,
        gloss: englishGloss,
      });
    },
    [cards, enabled, speech],
  );

  const toggleAt = useCallback(
    (itemIndex: number) => {
      const target = cards[itemIndex];
      if (!target) return;
      const isPlayingThisRow =
        playerRef.current?.playing() === true && playerRef.current.cardId() === target.id;
      if (isPlayingThisRow) {
        const cursor = ensurePlayer().stop();
        setPlaying(false);
        setResumeMessage(null);
        if (cursor) persist({ ...prefsRef.current, cursor });
        return;
      }
      startAt(itemIndex);
    },
    [cards, persist, startAt],
  );

  useImperativeHandle(ref, () => ({ startAt, toggleAt }), [startAt, toggleAt]);

  const voices = getSharedSpeechPort().getVoices();
  const status = translationStatusNote({ lang: prefs.lang, voices, cards, gloss: englishGloss });
  const rateIndex = READ_RATE_STEPS.indexOf(prefs.rate);
  const playLabel = playing ? "停止" : prefs.cursor ? "繼續" : "連讀";
  const playAria = playing ? "停止連讀" : prefs.cursor ? "由上次的詞繼續連讀" : "由列表順序連讀";

  function play() {
    if (cards.length === 0) return;
    if (playing) {
      const cursor = ensurePlayer().stop();
      setPlaying(false);
      setResumeMessage(null);
      if (cursor) persist({ ...prefsRef.current, cursor });
      return;
    }
    const resolution = resolveReadCursor(cards, prefsRef.current.cursor, fullDeck);
    setResumeMessage(resumeNote(resolution.reason));
    speech.stop();
    ensurePlayer().start({
      cards,
      index: resolution.index,
      lang: prefsRef.current.lang,
      rate: prefsRef.current.rate,
      gloss: englishGloss,
    });
  }

  function changeRate(direction: -1 | 1) {
    const next = stepReadRate(prefsRef.current.rate, direction);
    if (next === prefsRef.current.rate) return;
    persist({ ...prefsRef.current, rate: next });
    playerRef.current?.setRate(next);
  }

  function chooseLang(lang: TranslationLang) {
    if (prefsRef.current.lang === lang) return;
    persist({ ...prefsRef.current, lang });
    setResumeMessage(null);
    playerRef.current?.setLang(lang);
  }

  return (
    <div data-read-aloud="" className="mb-1.5 flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          data-speak-control=""
          aria-pressed={playing}
          aria-label={playAria}
          disabled={cards.length === 0}
          onClick={play}
          className={
            playing
              ? "inline-flex h-7 items-center rounded border border-transparent bg-[#7f382e] px-2 text-[12px] leading-none text-[#fffaf4] disabled:opacity-40"
              : "inline-flex h-7 items-center rounded border border-[#e3d2c2] bg-[#fffaf4] px-2 text-[12px] leading-none text-[#5c4a3e] disabled:opacity-40"
          }
        >
          {playLabel}
        </button>
        {prefs.cursor ? (
          <button
            type="button"
            data-speak-control=""
            aria-label="從頭開始連讀"
            disabled={cards.length === 0}
            onClick={() => startAt(0)}
            className="inline-flex h-7 items-center rounded border border-[#e3d2c2] bg-[#fffaf4] px-2 text-[12px] leading-none text-[#5c4a3e] disabled:opacity-40"
          >
            從頭
          </button>
        ) : null}
        <div role="group" aria-label={`語速 ${formatRate(prefs.rate)}`} className="inline-flex h-7 items-center rounded border border-[#e3d2c2] bg-[#fffaf4]">
          <button
            type="button"
            data-speak-control=""
            aria-label="較慢"
            disabled={rateIndex <= 0}
            onClick={() => changeRate(-1)}
            className="h-full px-1.5 text-[12px] leading-none text-[#5c4a3e] disabled:opacity-40"
          >
            較慢
          </button>
          <span className="min-w-9 text-center text-[11px] tabular-nums text-[#3c2c24]">{formatRate(prefs.rate)}</span>
          <button
            type="button"
            data-speak-control=""
            aria-label="較快"
            disabled={rateIndex < 0 || rateIndex >= READ_RATE_STEPS.length - 1}
            onClick={() => changeRate(1)}
            className="h-full px-1.5 text-[12px] leading-none text-[#5c4a3e] disabled:opacity-40"
          >
            較快
          </button>
        </div>
      </div>
      <div role="group" aria-label="翻譯語言" className="flex flex-wrap gap-1">
        {TRANSLATION_OPTIONS.map((option) => {
          const selected = prefs.lang === option.id;
          return (
            <button
              key={option.id}
              type="button"
              data-speak-control=""
              aria-pressed={selected}
              onClick={() => chooseLang(option.id)}
              className={
                selected
                  ? "inline-flex h-7 items-center rounded border border-transparent bg-[#7f382e] px-2 text-[12px] leading-none text-[#fffaf4]"
                  : "inline-flex h-7 items-center rounded border border-[#e3d2c2] bg-[#fffaf4] px-2 text-[12px] leading-none text-[#5c4a3e]"
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] leading-snug text-[#8a7364]">
        {READ_ALOUD_HINT}
        {LIST_JUMP_HINT}
      </p>
      {status ? <p className="text-[11px] leading-snug text-[#8a7364]">{status}</p> : null}
      {resumeMessage ? (
        <p role="status" className="text-[11px] leading-snug text-[#7f382e]">
          {resumeMessage}
        </p>
      ) : null}
    </div>
  );
});
