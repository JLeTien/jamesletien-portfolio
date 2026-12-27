import Building from "../components/Building";
import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import { progress } from "../data/architecture";

export const metadata = { title: "Architecture" };

export default function ArchitecturePage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Architecture">
        <PageIntro description="How this site works, drawn as a house over a waterfall" status={progress} />
      </PageHead>

      <Building />
    </main>
  );
}
