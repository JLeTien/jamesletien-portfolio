import Link from "next/link";
import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import credits, { pages } from "../data/credits";

export const metadata = { title: "Credits" };

const link = "tap underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-blue-600";

const row = "grid gap-x-[clamp(10px,1.4vw,22px)] gap-y-3 border-t border-step py-7 min-[900px]:grid-cols-[5fr_3fr_4fr]";
const name = "text-[clamp(1.125rem,0.95rem+0.6vw,1.5rem)] leading-[1.2] font-medium tracking-[-0.02em]";

// A link's site, like "simonnam.dev", or nothing if the link isn't a full address.
const host = (href = "") => URL.canParse(href) ? new URL(href).host.replace(/^www\./, "") : "";

// The name of a credit, linking out to it.
function Name({ credit }: { credit: { name: string; href: string } }) {
  return (
    <h3 className={name}>
      <a href={credit.href} target="_blank" rel="noopener noreferrer" className={`group ${link}`}>
        {credit.name} <span aria-hidden="true" className="inline-block text-[0.7em] text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
      </a>
    </h3>
  );
}

function Section({ id, title, list, children }: { id: string; title: string; list: unknown[]; children: React.ReactNode }) {
  if (!list.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-5 flex items-baseline gap-2 text-[13px] leading-[1.4] font-medium">
        {title} <span className="font-normal text-muted">{list.length}</span>
      </h2>
      <ul className="border-b border-step">{children}</ul>
    </section>
  );
}

// The services this site's data comes from (what each supplies, how, and on which page),
// then the sites I took ideas from.
export default function CreditsPage() {
  const data = credits.filter((credit) => credit.kind !== "inspiration");
  const inspiration = credits.filter((credit) => credit.kind === "inspiration");
  return (
    <main className="min-h-screen">
      <PageHead title="Credits" inline>
        <PageIntro description="Where this site’s data and ideas come from" />
      </PageHead>

      <div className="grid gap-16 px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <Section id="credits-data" title="Data" list={data}>
          {data.map((credit) => {
            const page = pages.find((p) => p.value === credit.page);
            return (
              <li key={credit.name} className={row}>
                <Name credit={credit} />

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
        </Section>

        <Section id="credits-inspiration" title="Inspiration" list={inspiration}>
          {inspiration.map((credit) => (
            <li key={credit.name} className={row}>
              <Name credit={credit} />
              <p className="text-[13px] leading-[1.45] text-muted">{host(credit.href)}</p>
              {credit.what && <p className="max-w-[34rem] text-[15px] leading-[1.5]">{credit.what}</p>}
            </li>
          ))}
        </Section>
      </div>
    </main>
  );
}
