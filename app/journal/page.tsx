import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export default function JournalPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Journal">
        <PageIntro description="Entries from my Hobonichi Techo Weeks" status="Work in progress" />
      </PageHead>
    </main>
  );
}
