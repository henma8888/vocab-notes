"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { LessonLine, LessonPoint, LessonSection, VideoLesson } from "@/data/lessons";
import type { KeyValueStore } from "@/lib/study-place";

export const LESSON_STORAGE_KEY = "kotoba-notes.lessons.v1";
const CHANGE_EVENT = "kotoba-notes-lessons";
export const MAX_IMPORTED_LESSONS = 40;

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getSnapshot() {
  return localStorage.getItem(LESSON_STORAGE_KEY) ?? "";
}

function getServerSnapshot() {
  return "";
}

function isLine(value: unknown): value is LessonLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<LessonLine>;
  return typeof line.jp === "string" && typeof line.reading === "string" && typeof line.gloss === "string";
}

function isSection(value: unknown): value is LessonSection {
  if (!value || typeof value !== "object") return false;
  const section = value as Partial<LessonSection>;
  return (
    typeof section.id === "string" &&
    typeof section.title === "string" &&
    typeof section.chip === "string" &&
    typeof section.startSec === "number" &&
    typeof section.endSec === "number" &&
    Array.isArray(section.lines) &&
    section.lines.length > 0 &&
    section.lines.every(isLine)
  );
}

function isPoint(value: unknown): value is LessonPoint {
  if (!value || typeof value !== "object") return false;
  const point = value as Partial<LessonPoint>;
  return typeof point.title === "string" && typeof point.detail === "string";
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function restoreLesson(value: unknown): VideoLesson | null {
  if (!value || typeof value !== "object") return null;
  const lesson = value as Partial<VideoLesson>;
  if (typeof lesson.id !== "string" || !lesson.id.startsWith("user-")) return null;
  if (typeof lesson.title !== "string" || !lesson.title.trim()) return null;
  if (!Array.isArray(lesson.sections) || lesson.sections.length === 0 || !lesson.sections.every(isSection)) return null;
  if (lesson.grammar != null && (!Array.isArray(lesson.grammar) || !lesson.grammar.every(isPoint))) return null;
  const durationSec = typeof lesson.durationSec === "number" && Number.isFinite(lesson.durationSec) ? lesson.durationSec : 0;
  const taughtEndSec = typeof lesson.taughtEndSec === "number" && Number.isFinite(lesson.taughtEndSec) ? lesson.taughtEndSec : durationSec;
  return {
    id: lesson.id,
    title: lesson.title,
    gloss: text(lesson.gloss),
    listLabel: text(lesson.listLabel) || lesson.title,
    onScreenTitle: Array.isArray(lesson.onScreenTitle) ? lesson.onScreenTitle.filter((line): line is string => typeof line === "string") : [],
    joke: text(lesson.joke),
    cast: text(lesson.cast),
    onScreenCaption: text(lesson.onScreenCaption),
    credit: text(lesson.credit),
    disclaimer: text(lesson.disclaimer),
    sourceName: text(lesson.sourceName),
    sourceHandle: text(lesson.sourceHandle),
    profileUrl: text(lesson.profileUrl),
    reelUrl: text(lesson.reelUrl),
    embedUrl: text(lesson.embedUrl),
    durationSec,
    taughtEndSec,
    sections: lesson.sections,
    grammar: Array.isArray(lesson.grammar) ? lesson.grammar : [],
  };
}

export function parseStoredLessons(raw: string): VideoLesson[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.flatMap((entry) => {
      const lesson = restoreLesson(entry);
      return lesson ? [lesson] : [];
    });
  } catch {
    return [];
  }
}

export function readImportedLessons(storage: KeyValueStore): VideoLesson[] {
  try {
    return parseStoredLessons(storage.getItem(LESSON_STORAGE_KEY) ?? "");
  } catch {
    return [];
  }
}

export function useImportedLessons(): VideoLesson[] {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseStoredLessons(raw), [raw]);
}

export function saveImportedLessons(lessons: readonly VideoLesson[], storage: KeyValueStore = localStorage): boolean {
  try {
    storage.setItem(LESSON_STORAGE_KEY, JSON.stringify(lessons));
  } catch {
    return false;
  }
  try {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // The lessons are already stored. A missing window event is not a save failure.
  }
  return true;
}

export function mergeImportedLessons(
  existing: readonly VideoLesson[],
  incoming: readonly VideoLesson[],
): { ok: true; lessons: VideoLesson[]; added: number; updated: number } | { ok: false; error: string } {
  const next = [...existing];
  let added = 0;
  let updated = 0;
  for (const lesson of incoming) {
    const index = next.findIndex((item) => item.id === lesson.id);
    if (index >= 0) {
      next[index] = lesson;
      updated += 1;
      continue;
    }
    if (next.length >= MAX_IMPORTED_LESSONS) {
      return { ok: false, error: `自訂課堂最多 ${MAX_IMPORTED_LESSONS} 課。請先移除一部分。` };
    }
    next.push(lesson);
    added += 1;
  }
  return { ok: true, lessons: next, added, updated };
}
