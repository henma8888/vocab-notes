import { DECK_TAB_LABEL, LESSONS_TAB_LABEL, type AppRoute } from "@/lib/app-route";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "deck" as const, label: DECK_TAB_LABEL, controls: "panel-deck" },
  { id: "lessons" as const, label: LESSONS_TAB_LABEL, controls: "panel-lessons" },
];

export function SiteTabs({ active, onNavigate }: { active: AppRoute["tab"]; onNavigate: (route: AppRoute) => void }) {
  return (
    <div role="tablist" aria-label="分頁" className="grid grid-cols-2 gap-1 rounded-lg border border-[#e3d2c2] bg-[#fffaf4] p-1">
      {TABS.map((tab) => {
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={tab.controls}
            className={cn(
              "h-9 rounded-md px-2 text-[13px] leading-none whitespace-nowrap",
              selected ? "bg-[#7f382e] font-medium text-[#fffaf4]" : "text-[#5c4a3e]",
            )}
            onClick={() => {
              if (selected) return;
              onNavigate(tab.id === "deck" ? { tab: "deck" } : { tab: "lessons", lessonId: null });
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
