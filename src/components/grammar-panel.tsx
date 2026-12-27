import { useEffect, useState } from "react";
import { SpeakButton, SpeakUnavailableNote, useJapaneseSpeech } from "@/components/speak-button";
import { BUILTIN_CARDS } from "@/data/deck";
import { GRAMMAR_EXAMPLES, type GrammarExample } from "@/data/grammar";
import { copyText } from "@/lib/copy-text";

const CARD_COLORS = ["#7f382e", "#8d4329", "#556332", "#2a4d66", "#7a4e22", "#5e4460", "#b55248", "#3d5670"];

function cardForSentence(sentence: string) {
  return BUILTIN_CARDS.find((card) => card.example === sentence) ?? null;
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

function GrammarCard({
  example,
  index,
  copied,
  onCopy,
}: {
  example: GrammarExample;
  index: number;
  copied: boolean;
  onCopy: () => void;
}) {
  const card = cardForSentence(example.sentence);
  const color = CARD_COLORS[index % CARD_COLORS.length] ?? "#7f382e";
  return (
    <article
      className="rounded-xl border border-[#e5d3c0] bg-[#fffaf4] px-3 py-2.5"
      style={{ borderLeftWidth: 3, borderLeftColor: color }}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-1.5 text-[14px] leading-snug font-medium">
          <span
            className="grid size-5 shrink-0 place-items-center rounded-full text-[11px] leading-none text-[#fffaf4]"
            style={{ backgroundColor: color }}
          >
            {index + 1}
          </span>
          <span lang="ja" className="select-text break-words text-[#2a4d66]">
            {example.pattern}
          </span>
          <span className="break-words text-[#5c4a3e]">{example.title}</span>
        </h2>
        <CopyChip label="複製" copied={copied} ariaLabel={`複製例句 ${example.sentence}`} onClick={onCopy} />
      </div>

      <p lang="ja" className="select-text mt-2 text-pretty font-word text-[20px] leading-snug break-words">
        {example.sentence}
      </p>
      <div className="mt-0.5 flex items-start gap-1.5">
        <p lang="ja" className="min-w-0 flex-1 select-text font-kana text-[13px] leading-snug break-words text-[#3d5670]">
          {example.reading}
        </p>
        <SpeakButton speechId={`grammar:${example.id}`} text={example.sentence} description={example.sentence} />
      </div>

      <ul className="mt-2 space-y-1.5">
        {example.pieces.map((piece) => (
          <li key={`${example.id}-${piece.jp}`} className="rounded-lg bg-[#f6ebdd] px-2.5 py-1.5">
            <p lang="ja" className="select-text font-word text-[16px] leading-snug break-words">
              {piece.jp}
            </p>
            {piece.reading ? (
              <p lang="ja" className="select-text font-kana text-[12px] leading-snug break-words text-[#3d5670]">
                {piece.reading}
              </p>
            ) : null}
            <p lang="zh-Hant" className="select-text mt-0.5 text-[13px] leading-relaxed break-words text-[#5c4a3e]">
              {piece.role}
            </p>
          </li>
        ))}
      </ul>

      <p lang="zh-Hant" className="select-text mt-2 text-[14px] leading-snug break-words">
        <span className="mr-1 tracking-[0.14em] text-[#8a7364]">成句</span>
        {card?.exampleMeaning ?? ""}
      </p>
      <p lang="zh-Hant" className="select-text mt-1 text-[12px] leading-relaxed break-words text-[#7c6758]">
        {example.note}
      </p>
      {card ? (
        <p lang="zh-Hant" className="mt-1 text-[11px] leading-snug text-[#8a7364]">
          詞卡「{card.word}」例句
        </p>
      ) : null}
    </article>
  );
}

export function GrammarPanel() {
  const speech = useJapaneseSpeech();
  useEffect(() => () => speech.stop(), [speech.stop]);
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onCopy(id: string, text: string) {
    const ok = await copyText(text);
    if (!ok) {
      setCopyError("複製失敗。可以長按文字再複製。");
      setCopied(null);
      return;
    }
    setCopyError(null);
    setCopied(id);
  }

  return (
    <div role="tabpanel" id="panel-grammar" aria-labelledby="tab-grammar" className="mt-2.5">
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2">
        <div className="row-span-2 grid size-7 place-items-center rounded-[4px] bg-[#7f382e] font-word text-[15px] leading-none text-[#fffaf4]">
          文
        </div>
        <h1 className="text-[15px] font-semibold leading-none tracking-[0.08em]">詞卡筆記</h1>
        <p className="row-span-2 text-right text-[13px] leading-tight tabular-nums text-[#7c6758]">{GRAMMAR_EXAMPLES.length} 句</p>
        <p className="mt-1 text-[11px] leading-none text-[#7c6758]">用詞卡例句拆開睇文法</p>
      </header>
      <SpeakUnavailableNote />

      <p lang="zh-Hant" className="mt-2.5 text-[13px] leading-relaxed text-[#5c4a3e]">
        呢頁用內置詞卡入面已經有嘅例句，拆開每個部分，方便睇漫畫同日劇對白。日文可以選取同複製。
      </p>
      <p className="sr-only" aria-live="polite">
        {copied ? "已複製" : ""}
      </p>
      {copyError ? <p className="mt-2 text-[12px] text-[#7a332c]">{copyError}</p> : null}

      <div className="mt-2.5 space-y-2">
        {GRAMMAR_EXAMPLES.map((example, index) => (
          <GrammarCard
            key={example.id}
            example={example}
            index={index}
            copied={copied === example.id}
            onCopy={() => void onCopy(example.id, example.sentence)}
          />
        ))}
      </div>
    </div>
  );
}
