const OPEN_CHECK_KEY = "vocab-notes-open-checked";

export function bundleName(source: string | null | undefined): string | null {
  return source?.match(/index-[A-Za-z0-9_-]+\.js/)?.[0] ?? null;
}

export function shouldRefreshBuild(current: string | null, latest: string | null): boolean {
  return Boolean(current && latest && current !== latest);
}

function indexUrl(): string {
  return new URL("index.html", window.location.origin + import.meta.env.BASE_URL).toString();
}

async function clearAppCaches(): Promise<void> {
  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      registration.active?.postMessage({ type: "purge" });
    }
  }
}

export async function reloadLatest(): Promise<boolean> {
  const response = await fetch(indexUrl(), { cache: "no-store" });
  if (!response.ok) return false;
  await clearAppCaches();
  const url = new URL(window.location.href);
  url.searchParams.set("refresh", String(Date.now()));
  window.location.replace(url.toString());
  return true;
}

export function cleanRefreshParam(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("refresh")) return;
  url.searchParams.delete("refresh");
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

export async function refreshOnceOnOpen(): Promise<void> {
  if (!import.meta.env.PROD) return;
  if (sessionStorage.getItem(OPEN_CHECK_KEY) === "1") return;
  sessionStorage.setItem(OPEN_CHECK_KEY, "1");
  try {
    const response = await fetch(indexUrl(), { cache: "no-store" });
    if (!response.ok) return;
    const latest = bundleName(await response.text());
    const current = bundleName(document.querySelector("script[src*='index-']")?.getAttribute("src"));
    if (shouldRefreshBuild(current, latest)) await reloadLatest();
  } catch {
    // Offline opens keep the cached copy.
  }
}
