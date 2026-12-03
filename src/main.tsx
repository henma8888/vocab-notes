import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StudyDeck } from "@/components/study-deck";
import { cleanRefreshParam, refreshOnceOnOpen } from "@/lib/refresh-app";
import "@/app/globals.css";

cleanRefreshParam();
void refreshOnceOnOpen();

const root = document.getElementById("root");
if (!root) throw new Error("找不到頁面根節點");

createRoot(root).render(
  <StrictMode>
    <StudyDeck />
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // The page still works if the browser refuses the worker.
    });
  });
}
