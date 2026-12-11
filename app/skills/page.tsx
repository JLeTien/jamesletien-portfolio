import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export default function SkillsPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Skills">
        <PageIntro description="What I work with: languages, frameworks and tools" status="Work in progress" />
      </PageHead>
    </main>
  );
}
