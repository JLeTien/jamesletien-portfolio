import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export default function ListeningPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Listening">
        <PageIntro description="What I have on repeat at the moment" status="Work in progress" />
      </PageHead>
    </main>
  );
}
