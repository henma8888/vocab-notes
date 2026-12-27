import { useCallback, useEffect, useState } from "react";
import { GrammarPanel } from "@/components/grammar-panel";
import { LessonPanel } from "@/components/lesson-panel";
import { Notebook } from "@/components/notebook";
import { JapaneseSpeechProvider } from "@/components/speak-button";
import { SiteTabs } from "@/components/site-tabs";
import { StudyDeck } from "@/components/study-deck";
import { parseHash, urlHashForRoute, type AppRoute } from "@/lib/app-route";

function useAppRoute() {
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash));

  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const hash = urlHashForRoute(next);
    const target = `${window.location.pathname}${window.location.search}${hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (target !== current) window.history.pushState({ appRoute: hash }, "", target);
    setRoute(parseHash(hash));
  }, []);

  return { route, navigate };
}

export function AppShell() {
  const { route, navigate } = useAppRoute();
  const onDeck = route.tab === "deck";

  return (
    <JapaneseSpeechProvider>
      <Notebook>
        <SiteTabs active={route.tab} onNavigate={navigate} />
        <div className={onDeck ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
          <StudyDeck active={onDeck} />
        </div>
        {route.tab === "lessons" ? <LessonPanel route={route} onNavigate={navigate} /> : null}
        {route.tab === "grammar" ? <GrammarPanel /> : null}
      </Notebook>
    </JapaneseSpeechProvider>
  );
}
