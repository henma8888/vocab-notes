export const JA_LANG = "ja-JP";
export const SPEAK_LABEL = "讀";
export const SPEAK_STOP_LABEL = "停";
export const SPEAK_UNAVAILABLE_NOTE = "這個瀏覽器未有日文語音，仍然可以複製。";

const SENTENCE_END = /[。！？!?…]$/;

export type SpeechSupport = "ready" | "pending" | "unsupported" | "no-voice";
export type PlaybackResult = "started" | "stopped" | SpeechSupport | "ignored";

export type JapaneseVoice = {
  lang: string;
  name?: string;
  default?: boolean;
  localService?: boolean;
  voiceURI?: string;
};

export type UtteranceLike = {
  text: string;
  lang: string;
  voice: JapaneseVoice | null;
  rate?: number;
  onend: (() => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
};

export type SynthLike = {
  speaking?: boolean;
  pending?: boolean;
  paused?: boolean;
  speak: (utterance: UtteranceLike) => void;
  cancel: () => void;
  pause?: () => void;
  resume?: () => void;
  getVoices: () => JapaneseVoice[];
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

export function isJapaneseLang(lang: string): boolean {
  const normalized = lang.trim().toLowerCase().replaceAll("_", "-");
  return normalized === "ja" || normalized.startsWith("ja-");
}

export function preferredJapaneseVoice<T extends JapaneseVoice>(voices: readonly T[]): T | null {
  const japanese = voices.filter((voice) => isJapaneseLang(voice.lang));
  if (japanese.length === 0) return null;
  const japan = japanese.filter((voice) => {
    const normalized = voice.lang.trim().toLowerCase().replaceAll("_", "-");
    return normalized === "ja-jp" || normalized.startsWith("ja-jp-");
  });
  const pool = japan.length > 0 ? japan : japanese;
  return (
    pool.find((voice) => voice.localService && voice.default) ??
    pool.find((voice) => voice.localService) ??
    pool.find((voice) => voice.default) ??
    pool[0] ??
    null
  );
}

/** Japanese written for speech. A single line is unchanged. Extra lines gain a pause when they have no sentence mark. */
export function spokenJapanese(text: string): string {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return "";
  if (lines.length === 1) return lines[0] ?? "";
  return lines
    .map((line, index) => {
      if (index === lines.length - 1) return line;
      return SENTENCE_END.test(line) ? line : `${line}。`;
    })
    .join("");
}

export function lessonLineToSpeak(line: { jp: string }): string {
  return spokenJapanese(line.jp);
}

export function lessonSectionToSpeak(section: { lines: readonly { jp: string }[] }): string {
  return spokenJapanese(section.lines.map((line) => line.jp).join("\n"));
}

export function vocabWordToSpeak(card: { word: string }): string {
  return spokenJapanese(card.word);
}

export function speakAriaLabel(japanese: string, playing: boolean): string {
  return `${playing ? "停止讀出" : "讀出"} ${japanese}`;
}

export function speechSupport(input: {
  supported: boolean;
  voices: readonly JapaneseVoice[];
  voicesSettled: boolean;
}): SpeechSupport {
  if (!input.supported) return "unsupported";
  if (preferredJapaneseVoice(input.voices)) return "ready";
  if (!input.voicesSettled) return "pending";
  return "no-voice";
}

export type SpeechRequest = {
  text: string;
  onend: () => void;
  onerror: () => void;
  /** Defaults to Japanese. */
  lang?: string;
  /** Defaults to 1. Clamped to a range browsers accept. */
  rate?: number;
  /**
   * Omit to pick a Japanese voice.
   * Pass null to keep the language tag and let the browser pick.
   */
  voice?: JapaneseVoice | null;
};

export type SpeechPort = {
  supported: boolean;
  getVoices: () => readonly JapaneseVoice[];
  voicesSettled: () => boolean;
  cancel: () => void;
  speak: (handle: SpeechRequest) => void;
  subscribeVoices: (listener: () => void) => () => void;
  dispose: () => void;
};

const BENIGN_ERRORS = new Set(["canceled", "cancelled", "interrupted"]);

export function createSpeechPort(
  synth: SynthLike | null | undefined,
  options?: {
    createUtterance?: (text: string) => UtteranceLike;
    later?: (callback: () => void, ms: number) => () => void;
    keepAlive?: ((tick: () => void) => () => void) | false;
    settleMs?: number;
  },
): SpeechPort {
  const engine = synth ?? null;
  const supported = Boolean(engine && typeof engine.speak === "function" && typeof engine.cancel === "function");
  if (!engine || !supported) {
    return {
      supported: false,
      getVoices: () => [],
      voicesSettled: () => true,
      cancel: () => undefined,
      speak: () => undefined,
      subscribeVoices: () => () => undefined,
      dispose: () => undefined,
    };
  }

  const speech: SynthLike = engine;
  const createUtterance =
    options?.createUtterance ??
    ((text: string) => new SpeechSynthesisUtterance(text) as unknown as UtteranceLike);
  const later =
    options?.later ??
    ((callback: () => void, ms: number) => {
      const id = setTimeout(callback, ms);
      return () => clearTimeout(id);
    });
  const keepAlive = options?.keepAlive === false ? null : (options?.keepAlive ?? defaultKeepAlive);

  let token = 0;
  let settled = engine.getVoices().length > 0;
  let stopKeepAlive: (() => void) | null = null;
  let active: { token: number; fail: () => void } | null = null;
  const listeners = new Set<() => void>();

  const notify = () => {
    if (engine.getVoices().length > 0) settled = true;
    for (const listener of listeners) listener();
  };

  engine.addEventListener?.("voiceschanged", notify);
  const cancelSettle = later(() => {
    settled = true;
    for (const listener of listeners) listener();
  }, options?.settleMs ?? 1500);

  function clearKeepAlive() {
    stopKeepAlive?.();
    stopKeepAlive = null;
  }

  function armKeepAlive() {
    clearKeepAlive();
    if (!keepAlive) return;
    stopKeepAlive = keepAlive(() => {
      if (!speech.speaking) {
        clearKeepAlive();
        return;
      }
      try {
        speech.pause?.();
        speech.resume?.();
      } catch {
        // A browser that rejects pause/resume can still finish the current utterance.
      }
    });
  }

  return {
    supported: true,
    getVoices: () => engine.getVoices(),
    voicesSettled: () => settled,
    cancel() {
      token += 1;
      clearKeepAlive();
      const previous = active;
      active = null;
      try {
        engine.cancel();
      } catch {
        // Already idle.
      }
      try {
        previous?.fail();
      } catch {
        // The interrupted caller must not block the engine reset.
      }
    },
    speak(handle) {
      const previous = active;
      const myToken = ++token;
      clearKeepAlive();
      active = { token: myToken, fail: handle.onerror };
      try {
        previous?.fail();
      } catch {
        // Replacing speech should still start the new utterance.
      }
      try {
        engine.cancel();
      } catch {
        // Nothing was playing.
      }
      let attempts = 0;
      let finished = false;
      const attempt = () => {
        if (myToken !== token || finished) return;
        attempts += 1;
        const utterance = createUtterance(handle.text);
        utterance.lang = handle.lang ?? JA_LANG;
        if (typeof handle.rate === "number" && Number.isFinite(handle.rate)) {
          try {
            utterance.rate = Math.min(2, Math.max(0.5, handle.rate));
          } catch {
            // A stand-in utterance may reject rate. The language tag still applies.
          }
        }
        const voice = handle.voice === undefined ? preferredJapaneseVoice(engine.getVoices()) : handle.voice;
        if (voice) {
          try {
            utterance.voice = voice;
          } catch {
            // A stand-in voice object is not a SpeechSynthesisVoice. The language tag still selects a voice.
          }
        }
        utterance.onend = () => {
          if (myToken !== token || finished) return;
          finished = true;
          if (active?.token === myToken) active = null;
          clearKeepAlive();
          handle.onend();
        };
        utterance.onerror = (event) => {
          if (myToken !== token || finished) return;
          const reason = event?.error ?? "";
          if (BENIGN_ERRORS.has(reason) && attempts < 2) return;
          finished = true;
          if (active?.token === myToken) active = null;
          clearKeepAlive();
          handle.onerror();
        };
        try {
          engine.speak(utterance);
          armKeepAlive();
        } catch {
          finished = true;
          if (active?.token === myToken) active = null;
          handle.onerror();
        }
      };
      attempt();
      later(() => {
        if (myToken !== token || finished) return;
        if (engine.speaking || engine.pending) return;
        attempt();
      }, 50);
    },
    subscribeVoices(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      token += 1;
      active = null;
      clearKeepAlive();
      cancelSettle();
      engine.removeEventListener?.("voiceschanged", notify);
      listeners.clear();
    },
  };
}

function defaultKeepAlive(tick: () => void): () => void {
  const id = setInterval(tick, 10_000);
  return () => clearInterval(id);
}

export type JapanesePlayer = {
  support: () => SpeechSupport;
  playingId: () => string | null;
  toggle: (id: string, text: string) => PlaybackResult;
  stop: () => void;
  subscribe: (listener: () => void) => () => void;
  dispose: () => void;
};

export function createJapanesePlayer(port: SpeechPort): JapanesePlayer {
  let playingId: string | null = null;
  let generation = 0;
  const listeners = new Set<() => void>();

  function emit() {
    for (const listener of listeners) listener();
  }

  function support(): SpeechSupport {
    return speechSupport({
      supported: port.supported,
      voices: port.getVoices(),
      voicesSettled: port.voicesSettled(),
    });
  }

  return {
    support,
    playingId: () => playingId,
    toggle(id, text) {
      const spoken = spokenJapanese(text);
      if (!id || !spoken) return "ignored";
      const state = support();
      if (state !== "ready") return state;
      if (playingId === id) {
        playingId = null;
        generation += 1;
        port.cancel();
        emit();
        return "stopped";
      }
      playingId = id;
      const gen = ++generation;
      port.speak({
        text: spoken,
        onend: () => {
          if (gen !== generation) return;
          if (playingId === id) playingId = null;
          emit();
        },
        onerror: () => {
          if (gen !== generation) return;
          if (playingId === id) playingId = null;
          emit();
        },
      });
      emit();
      return "started";
    },
    stop() {
      if (playingId === null) {
        port.cancel();
        return;
      }
      playingId = null;
      generation += 1;
      port.cancel();
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      const unsubscribeVoices = port.subscribeVoices(listener);
      return () => {
        listeners.delete(listener);
        unsubscribeVoices();
      };
    },
    dispose() {
      playingId = null;
      generation += 1;
      listeners.clear();
      port.dispose();
    },
  };
}

let singleton: JapanesePlayer | null = null;
let sharedPort: SpeechPort | null = null;

export function getSharedSpeechPort(): SpeechPort {
  if (!sharedPort) {
    const synth = typeof window === "undefined" ? null : (window.speechSynthesis as unknown as SynthLike | undefined);
    sharedPort = createSpeechPort(synth);
  }
  return sharedPort;
}

export function getJapanesePlayer(): JapanesePlayer {
  if (!singleton) singleton = createJapanesePlayer(getSharedSpeechPort());
  return singleton;
}

export function releaseJapanesePlayer(): void {
  if (singleton) {
    singleton.dispose();
    singleton = null;
    sharedPort = null;
    return;
  }
  sharedPort?.dispose();
  sharedPort = null;
}
