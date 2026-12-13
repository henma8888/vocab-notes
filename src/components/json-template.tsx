"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { copyText } from "@/lib/copy-text";

const REVEAL_EVENT = "reveal-json-template";

function scrollTemplateIntoView(id: string) {
  const node = document.getElementById(id);
  if (!node) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/** Open a collapsed template. The template scrolls itself into view after it expands. */
export function revealJsonTemplate(id: string) {
  document.getElementById(id)?.dispatchEvent(new Event(REVEAL_EVENT));
}

export function JsonTemplate({
  id,
  title,
  hint,
  json,
  downloadHref,
}: {
  id: string;
  title: string;
  hint: string;
  json: string;
  downloadHref: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const panelId = `${id}-panel`;
  const openRef = useRef(false);
  const scrollAfterOpen = useRef(false);
  openRef.current = open;

  useEffect(() => {
    const node = document.getElementById(id);
    if (!node) return;
    const reveal = () => {
      if (openRef.current) {
        scrollTemplateIntoView(id);
        return;
      }
      scrollAfterOpen.current = true;
      setOpen(true);
    };
    node.addEventListener(REVEAL_EVENT, reveal);
    return () => node.removeEventListener(REVEAL_EVENT, reveal);
  }, [id]);

  useLayoutEffect(() => {
    if (!open || !scrollAfterOpen.current) return;
    scrollAfterOpen.current = false;
    scrollTemplateIntoView(id);
  }, [id, open]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <section id={id} aria-label={title} className="mt-4 shrink-0 scroll-mt-4 rounded-lg border border-[#e3d2c2] bg-[#fffaf4] px-2.5 py-2">
      <h2 className="text-[13px] font-medium leading-5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="min-w-0">{title}</span>
          <span className="inline-flex h-7 shrink-0 items-center rounded border border-[#e3d2c2] bg-[#fffaf4] px-1.5 text-[11px] font-normal leading-none text-[#5c4a3e]">
            {open ? "收起" : "打開"}
          </span>
        </button>
      </h2>
      {open ? (
        <div id={panelId}>
          <div className="mt-1.5 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                void copyText(json).then((ok) => {
                  setCopied(ok);
                  setError(!ok);
                });
              }}
              className="h-7 cursor-pointer rounded border border-[#e3d2c2] bg-[#fffaf4] px-1.5 text-[11px] leading-none text-[#5c4a3e]"
            >
              {copied ? "已複製" : "複製模版"}
            </button>
            <a
              href={downloadHref}
              download
              className="inline-flex h-7 items-center rounded border border-[#e3d2c2] bg-[#fffaf4] px-1.5 text-[11px] leading-none text-[#5c4a3e]"
            >
              下載
            </a>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-[#7c6758]">{hint}</p>
          {error ? <p className="mt-1 text-[12px] text-[#7a332c]">複製失敗。可以長按文字再複製。</p> : null}
          <pre className="mt-1.5 whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-[#3c2c24] select-text">{json}</pre>
        </div>
      ) : null}
    </section>
  );
}
