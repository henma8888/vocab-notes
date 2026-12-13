"use client";

import { useMemo, useSyncExternalStore } from "react";

const STORAGE_KEY = "kotoba-notes.imports.v1";
const CHANGE_EVENT = "kotoba-notes-imports";

export type StoredWord = {
  id: string;
  word: string;
  reading: string;
  type: string;
  meaning: string;
  example?: string;
  exampleMeaning?: string;
};

export type StoredBatch = {
  id: string;
  date?: string;
  theme?: string;
  importedAt: string;
  words: StoredWord[];
};

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getSnapshot() {
  return localStorage.getItem(STORAGE_KEY) ?? "";
}

function getServerSnapshot() {
  return "";
}

function optionalText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function toWord(value: unknown): StoredWord | null {
  if (!value || typeof value !== "object") return null;
  const word = value as Partial<StoredWord>;
  if (
    typeof word.id !== "string" ||
    typeof word.word !== "string" ||
    typeof word.reading !== "string" ||
    typeof word.type !== "string" ||
    typeof word.meaning !== "string"
  ) {
    return null;
  }
  const example = optionalText(word.example);
  const exampleMeaning = optionalText(word.exampleMeaning);
  return {
    id: word.id,
    word: word.word,
    reading: word.reading,
    type: word.type,
    meaning: word.meaning,
    ...(example ? { example } : {}),
    ...(exampleMeaning ? { exampleMeaning } : {}),
  };
}

export function parseStoredBatches(raw: string): StoredBatch[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const batch = entry as Partial<StoredBatch>;
      if (typeof batch.id !== "string" || !Array.isArray(batch.words)) return [];
      const words = batch.words.flatMap((entry) => {
        const word = toWord(entry);
        return word ? [word] : [];
      });
      if (words.length === 0) return [];
      return [
        {
          id: batch.id,
          date: typeof batch.date === "string" ? batch.date : undefined,
          theme: typeof batch.theme === "string" ? batch.theme : undefined,
          importedAt: typeof batch.importedAt === "string" ? batch.importedAt : "",
          words,
        },
      ];
    });
  } catch {
    return [];
  }
}

export function useImportBatches(): StoredBatch[] {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseStoredBatches(raw), [raw]);
}

export function saveImportBatches(batches: StoredBatch[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    return false;
  }
}
