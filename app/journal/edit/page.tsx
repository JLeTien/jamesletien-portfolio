import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageHead from "../../components/PageHead";
import PageIntro from "../../components/PageIntro";
import JournalList from "../../components/JournalList";
import { cards } from "../../data/journal";
import { canSeeJournal } from "../access";

export const metadata = {
  title: "Journal (private) · james le tien | swe",
  robots: { index: false, follow: false },
};

// The journal as it'll be once it's open: the cards lead to their entries. Only I can see it (see ../access.js).
export default function JournalEditPage() {
  return (
    <main className="min-h-screen">
      <Suspense fallback={null}>
        <PrivateJournal />
      </Suspense>
    </main>
  );
}

async function PrivateJournal() {
  if (!(await canSeeJournal())) notFound();
  return (
    <>
      <PageHead title="Journal">
        <PageIntro
          description="Only you can see this page. Its cards open their entries; the public journal shows them locked."
          status="Work in progress"
        />
      </PageHead>
      <JournalList posts={cards} />
    </>
  );
}
