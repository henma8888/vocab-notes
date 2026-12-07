import type { ReactNode } from "react";

export function Notebook({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#e4d2bc] text-[#3c2c24]">
      <main className="notebook mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col pr-3 pl-5 pt-[max(0.7rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-2xl sm:pr-4 sm:pl-6 sm:shadow-[0_18px_44px_rgba(86,52,28,0.16)]">
        {children}
      </main>
    </div>
  );
}
