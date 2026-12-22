import Building from "../components/Building";
import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import { progress } from "../data/architecture";

export default function ArchitecturePage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Architecture">
        <PageIntro description="How this site works, drawn as a building" status={progress} />
      </PageHead>

      <section aria-label="The building" className="px-[clamp(16px,5.5vw,88px)] pb-24">
        <Building />
      </section>
    </main>
  );
}
