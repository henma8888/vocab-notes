import { DECK_TAB_LABEL, GRAMMAR_TAB_LABEL, LESSONS_TAB_LABEL, type AppRoute } from "@/lib/app-route";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "deck" as const, label: DECK_TAB_LABEL, controls: "panel-deck" },
  { id: "lessons" as const, label: LESSONS_TAB_LABEL, controls: "panel-lessons" },
  { id: "grammar" as const, label: GRAMMAR_TAB_LABEL, controls: "panel-grammar" },
];

function routeForTab(tab: AppRoute["tab"]): AppRoute {
  if (tab === "lessons") return { tab: "lessons", lessonId: null };
  if (tab === "grammar") return { tab: "grammar" };
  return { tab: "deck" };
}

export function SiteTabs({ active, onNavigate }: { active: AppRoute["tab"]; onNavigate: (route: AppRoute) => void }) {
  return (
    <div role="tablist" aria-label="分頁" className="grid grid-cols-3 gap-1 rounded-lg border border-[#e3d2c2] bg-[#fffaf4] p-1">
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
              "h-9 rounded-md px-1 text-[12px] leading-none whitespace-nowrap sm:text-[13px]",
              selected ? "bg-[#7f382e] font-medium text-[#fffaf4]" : "text-[#5c4a3e]",
            )}
            onClick={() => {
              if (selected) return;
              onNavigate(routeForTab(tab.id));
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
