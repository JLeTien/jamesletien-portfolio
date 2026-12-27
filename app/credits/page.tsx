import Link from "next/link";
import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import credits, { pages } from "../data/credits";

export const metadata = { title: "Credits" };

const link = "underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600";

// Each service the site's data comes from: what it supplies, how, and on which page.
export default function CreditsPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Credits" inline>
        <PageIntro description="Where this site’s data comes from" />
      </PageHead>

      <section aria-label="Credits" className="px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <ul className="border-b border-step">
          {credits.map((credit) => {
            const page = pages.find((p) => p.value === credit.page);
            return (
              <li key={credit.name}
              className="grid gap-x-[clamp(10px,1.4vw,22px)] gap-y-3 border-t border-step py-7 min-[900px]:grid-cols-[5fr_3fr_4fr]">
                <h2 className="text-[clamp(1.125rem,0.95rem+0.6vw,1.5rem)] leading-[1.2] font-medium tracking-[-0.02em]">
                  <a href={credit.href} target="_blank" rel="noopener noreferrer" className={`group ${link}`}>
                    {credit.name} <span aria-hidden="true" className="inline-block text-[0.7em] text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
                  </a>
                </h2>

                <div className="text-[13px] leading-[1.45]">
                  <p className="text-muted">{credit.how}</p>
                  {page && (
                    <p className="mt-1">
                      {credit.soon ? "For" : "Used on"} <Link href={page.value} className={link}>{page.label}</Link>
                    </p>
                  )}
                  {credit.soon && (
                    <p className="mt-2 inline-flex items-center gap-2">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-600" />
                      Coming soon
                    </p>
                  )}
                </div>

                <div className="max-w-[34rem] text-[15px] leading-[1.5]">
                  <p>{credit.what}</p>
                  {credit.note && <p className="mt-2 text-[12px] leading-[1.5] text-muted">{credit.note}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
