import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import RiseIn from "../components/RiseIn";
import ScrollLit from "../components/ScrollLit";
import { profile } from "../data/home";

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="About" inline>
        <PageIntro description="Who am I?" />
      </PageHead>

      <section aria-label="Biography" className="px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <p className="max-w-[46rem] text-[clamp(1.125rem,0.9rem+0.9vw,1.625rem)] leading-[1.3] font-medium tracking-[-0.02em]">
          <RiseIn text="I’m James Le Tien, a Software Engineer based in Brisbane, Australia, passionate about building applications that make a real difference in people’s everyday lives." />
        </p>

        <ScrollLit className="mt-10 grid max-w-[34rem] gap-4 text-[15px] leading-[1.5]">
          <p>
            For the past two years I’ve worked in Java and C++ on UAVs and aerospace platforms,
            first at Insitu Pacific and now at Boeing Defence Australia. I started out building
            mission software for the E-7 Wedgetail, and now work in Internal Research and
            Development (IRAD) on the future integration of the MQ-28 Ghost Bat, an autonomous
            aircraft, with the Wedgetail. It’s work where precision matters, every behaviour has
            to be deliberate, and the best features start by listening closely to the people
            who will use them.
          </p>
          <p>
            Outside of defence, I’m drawn to startups. As co-founder and CTO of Fortus, I’ve taken
            a mobile app from first idea through to production, and learned from founders and
            investors through Blackbird Giants and Folklore Ventures along the way. It’s where I
            found what I enjoy most: the overlap between design and engineering, where how a product
            feels matters just as much as how it works.
          </p>
          <p>
            Whatever I’m building, I care about the details: software that is thoughtful to use,
            quietly reliable underneath, and genuinely useful to the person on the other side of
            the screen.
          </p>
          <p>
            If you’re working on something interesting, I’d love to hear about it.{" "}
            <a href={`mailto:${profile.email}`} className="underline underline-offset-[3px]">Reach out</a>
            , and let’s talk.
          </p>
        </ScrollLit>

        <a href={profile.resume} target="_blank" rel="noopener noreferrer"
        className="group mt-8 inline-block text-[13px] leading-[1.45] underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600">
          The full story is in my résumé <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
        </a>
      </section>
    </main>
  );
}
