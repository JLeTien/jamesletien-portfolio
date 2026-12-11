import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="About">
        <PageIntro description="Who I am, where I’ve worked and how to reach me" status="Work in progress" />
      </PageHead>
    </main>
  );
}
