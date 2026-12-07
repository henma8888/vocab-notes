export type ShortcutTarget = {
  tagName: string;
  isContentEditable: boolean;
  role: string | null;
};

export type DeckShortcut = "next" | "previous" | "flip";

/** Card-view shortcuts. Buttons, links, and the list view are ignored so a listen control can take Space and Enter itself. */
export function deckShortcutAction(key: string, view: "card" | "list", target: ShortcutTarget): DeckShortcut | null {
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) return null;
  if (view === "list") return null;
  if (key === "ArrowRight") return "next";
  if (key === "ArrowLeft") return "previous";
  if (key !== " " && key !== "Enter") return null;
  if (tag === "BUTTON" || tag === "A" || target.role === "button") return null;
  return "flip";
}
