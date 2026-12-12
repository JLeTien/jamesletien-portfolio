import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export default function FilmsPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Films">
        <PageIntro description="Films I’ve watched lately" status="Work in progress" />
      </PageHead>
    </main>
  );
}
