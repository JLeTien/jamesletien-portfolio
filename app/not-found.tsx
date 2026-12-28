import PageHead from "./components/PageHead";
import PageIntro from "./components/PageIntro";
import OtherPages from "./components/OtherPages";

export const metadata = { title: "Page not found" };

// Shown for any address the site doesn't have, laid out like every other page.
export default function NotFound() {
  return (
    <main className="min-h-screen">
      <PageHead title="Page not found">
        <PageIntro description="There’s nothing at this address. The page may have moved, or the link may have a typo." />
      </PageHead>

      <div className="px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <OtherPages />
      </div>
    </main>
  );
}
