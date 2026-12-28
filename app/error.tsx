"use client";

import { useEffect } from "react";
import PageHead from "./components/PageHead";
import PageIntro from "./components/PageIntro";
import OtherPages from "./components/OtherPages";

// Shown in place of a page that broke while loading, laid out like the "page not found" page. "Try again" loads the
// page afresh, which is usually enough when a service it reads from (Spotify, Letterboxd, TMDB) had a moment.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <main className="min-h-screen">
      <title>James Le Tien | Something went wrong</title>
      <PageHead title="Something went wrong">
        <PageIntro description="This page couldn’t load just now. Trying again usually fixes it." />
      </PageHead>

      <div className="grid justify-items-start gap-12 px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <button type="button" onClick={() => retry()}
        className="cursor-pointer rounded-full bg-ink px-5 py-2 text-[13px] leading-[1.4] font-medium text-ground transition-opacity duration-200 hover:opacity-85 key-frame">
          Try again
        </button>
        <OtherPages label="Or go somewhere else" />
      </div>
    </main>
  );
}
