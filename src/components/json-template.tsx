"use client";

import { useEffect, useState } from "react";
import { copyText } from "@/lib/copy-text";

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
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <section id={id} aria-label={title} className="mt-4 shrink-0 scroll-mt-4 rounded-lg border border-[#e3d2c2] bg-[#fffaf4] px-2.5 py-2">
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 text-[13px] font-medium leading-5">{title}</h2>
        <div className="flex shrink-0 items-center gap-1.5">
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
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-[#7c6758]">{hint}</p>
      {error ? <p className="mt-1 text-[12px] text-[#7a332c]">複製失敗。可以長按文字再複製。</p> : null}
      <pre className="mt-1.5 whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-[#3c2c24] select-text">{json}</pre>
    </section>
  );
}
