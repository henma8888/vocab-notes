import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  getJapanesePlayer,
  SPEAK_LABEL,
  SPEAK_STOP_LABEL,
  SPEAK_UNAVAILABLE_NOTE,
  speakAriaLabel,
  type PlaybackResult,
  type SpeechSupport,
} from "@/lib/speak-ja";

type SpeechApi = {
  support: SpeechSupport;
  playingId: string | null;
  toggle: (id: string, text: string) => PlaybackResult;
  stop: () => void;
};

const SpeechContext = createContext<SpeechApi | null>(null);

function useJapaneseSpeechController(): SpeechApi {
  const player = getJapanesePlayer();
  const [version, setVersion] = useState(0);
  useEffect(() => player.subscribe(() => setVersion((value) => value + 1)), [player]);
  const toggle = useCallback((id: string, text: string) => player.toggle(id, text), [player]);
  const stop = useCallback(() => player.stop(), [player]);
  return useMemo(
    () => ({
      support: player.support(),
      playingId: player.playingId(),
      toggle,
      stop,
    }),
    [player, toggle, stop, version],
  );
}

export function JapaneseSpeechProvider({ children }: { children: ReactNode }) {
  const api = useJapaneseSpeechController();
  return <SpeechContext.Provider value={api}>{children}</SpeechContext.Provider>;
}

export function useJapaneseSpeech(): SpeechApi {
  return (
    useContext(SpeechContext) ?? {
      support: "unsupported",
      playingId: null,
      toggle: () => "unsupported",
      stop: () => undefined,
    }
  );
}

export function isSpeakControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("[data-speak-control]") !== null;
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
      <path fill="currentColor" d="M2.2 6.2h2.1L8 3.4v9.2L4.3 9.8H2.2A1 1 0 0 1 1.2 8.8V7.2a1 1 0 0 1 1-1Z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        d="M10.1 6.1a2.4 2.4 0 0 1 0 3.8M11.7 4.6a4.3 4.3 0 0 1 0 6.8"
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

export function SpeakButton({ speechId, text, description }: { speechId: string; text: string; description: string }) {
  const speech = useJapaneseSpeech();
  if (speech.support !== "ready") return null;
  const playing = speech.playingId === speechId;
  return (
    <button
      type="button"
      data-speak-control=""
      aria-pressed={playing}
      aria-label={speakAriaLabel(description, playing)}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") event.stopPropagation();
      }}
      onClick={(event) => {
        event.stopPropagation();
        speech.toggle(speechId, text);
      }}
      className={
        playing
          ? "inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded border border-transparent bg-[#7f382e] px-1.5 text-[11px] leading-none text-[#fffaf4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a15b45]"
          : "inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded border border-[#e3d2c2] bg-[#fffaf4] px-1.5 text-[11px] leading-none text-[#5c4a3e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a15b45]"
      }
    >
      {playing ? <StopIcon /> : <SpeakerIcon />}
      {playing ? SPEAK_STOP_LABEL : SPEAK_LABEL}
    </button>
  );
}

export function SpeakUnavailableNote() {
  const speech = useJapaneseSpeech();
  if (speech.support !== "unsupported" && speech.support !== "no-voice") return null;
  return <p className="mt-1 text-[11px] leading-snug text-[#8a7364]">{SPEAK_UNAVAILABLE_NOTE}</p>;
}
