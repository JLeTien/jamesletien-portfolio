import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import RiseIn from "../components/RiseIn";
import ScrollLit from "../components/ScrollLit";
import { profile } from "../data/home";
// The words are in /content/about.json, so they can be edited at /admin.
import about from "../../content/about.json";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="About" inline>
        <PageIntro description="Who am I?" />
      </PageHead>

      <section aria-label="Biography" className="px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <p className="max-w-[46rem] text-[clamp(1.125rem,0.9rem+0.9vw,1.625rem)] leading-[1.3] font-medium tracking-[-0.02em]">
          <RiseIn text={about.intro} />
        </p>

        <ScrollLit className="mt-10 grid max-w-[34rem] gap-4 text-[15px] leading-[1.5]">
          {about.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          <p>
            {about.closing}{" "}
            <a href={`mailto:${profile.email}`} className="tap text-ink underline decoration-step decoration-1 underline-offset-[3px] transition-[text-decoration-color] hover:decoration-blue-600">Reach out</a>
            , and let’s talk.
          </p>
        </ScrollLit>

        <a href={profile.resume} target="_blank" rel="noopener noreferrer"
        className="tap group mt-8 inline-block text-[13px] leading-[1.45] underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600">
          The full story is in my résumé <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
        </a>
      </section>
    </main>
  );
}
