import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export default function PhotosPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Photos">
        <PageIntro description="From my camera roll" status="To be completed" />
      </PageHead>
    </main>
  );
}
