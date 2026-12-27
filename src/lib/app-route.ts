export const DECK_TAB_LABEL = "詞卡";
export const LESSONS_TAB_LABEL = "段落影片教學";
export const GRAMMAR_TAB_LABEL = "文法分拆";

export type AppRoute =
  | { tab: "deck" }
  | { tab: "lessons"; lessonId: string | null }
  | { tab: "grammar" };

function decodeHash(hash: string): string {
  const stripped = hash.replace(/^#/, "").replace(/^\/+/, "").trim();
  try {
    return decodeURIComponent(stripped);
  } catch {
    return stripped;
  }
}

export function parseHash(hash: string): AppRoute {
  const raw = decodeHash(hash);
  if (raw === "" || raw === "deck" || raw === "cards") return { tab: "deck" };
  const [head, id] = raw.split("/");
  if (head === "grammar") return { tab: "grammar" };
  if (head !== "lessons" && head !== "lesson") return { tab: "deck" };
  const lessonId = id?.trim() || null;
  return { tab: "lessons", lessonId };
}

export function urlHashForRoute(route: AppRoute): string {
  if (route.tab === "deck") return "";
  if (route.tab === "grammar") return "#grammar";
  if (!route.lessonId) return "#lessons";
  return `#lessons/${encodeURIComponent(route.lessonId)}`;
}

export function resolveLessonId(lessonId: string | null, lessons: readonly { id: string }[]): string | null {
  if (lessonId && lessons.some((lesson) => lesson.id === lessonId)) return lessonId;
  return lessons[0]?.id ?? null;
}
