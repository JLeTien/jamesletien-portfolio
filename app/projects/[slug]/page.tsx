import { Suspense, ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHead from "../../components/PageHead";
import PageIntro from "../../components/PageIntro";
import ProjectCover from "../../components/ProjectCover";
import FlowDiagram from "../../components/FlowDiagram";
import StackDiagram from "../../components/StackDiagram";
import { projects } from "../../data/projects";

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  return project ? { title: project.title, description: project.summary } : {};
}

// A section's pictures, two across, each with a caption under it. One without a picture yet (no `src`) shows as a
// grey square, so a write-up can lay out what's to come.
type Picture = { src?: string; caption?: string };
function Pictures({ pictures }: { pictures: Picture[] }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-[clamp(10px,1.4vw,22px)]">
      {pictures.map(({ src, caption }, i) => (
        <figure key={src ?? i} className="m-0">
          {src
            ? <Image src={src} alt={caption ?? ""} width={1200} height={1200} sizes="(min-width: 900px) 37vw, 50vw" quality={90} className="aspect-square h-auto w-full rounded-sm bg-step object-contain" />
            : <span role="img" aria-label={caption ? `Placeholder for ${caption}` : "Placeholder picture"} className="block aspect-square w-full rounded-sm bg-step" />}
          {caption && <figcaption className="mt-2 text-[13px] leading-[1.4] text-muted">{caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

// A section's text: each line is a paragraph; lines that start "1.", "2." and so on make a numbered list,
// and lines that start "-" make a bulleted one.
function Body({ text }: { text: string }) {
  const blocks: ({ kind: "p"; text: string } | { kind: "ol" | "ul"; items: string[] })[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const step = line.match(/^\d+[.)]\s+(.*)$/);
    const dot = line.match(/^[-•]\s+(.*)$/);
    const kind = step ? "ol" : dot ? "ul" : null;
    const last = blocks[blocks.length - 1];
    if (kind) {
      const item = (step ?? dot)![1];
      if (last?.kind === kind) last.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else blocks.push({ kind: "p", text: line });
  }
  return (
    <div className="grid gap-3">
      {blocks.map((block, i) =>
        block.kind === "p" ? (
          <p key={i}>{block.text}</p>
        ) : block.kind === "ol" ? (
          <ol key={i} className="grid list-decimal gap-1.5 pl-5 marker:text-muted">
            {block.items.map((item, j) => <li key={j} className="pl-1">{item}</li>)}
          </ol>
        ) : (
          <ul key={i} className="grid list-disc gap-1.5 pl-5 marker:text-muted">
            {block.items.map((item, j) => <li key={j} className="pl-1">{item}</li>)}
          </ul>
        ),
      )}
    </div>
  );
}

const backLink = <Link href="/projects" className="tap mb-4 inline-block text-[13px] text-muted underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-200 hover:text-ink hover:decoration-blue-600">← All projects</Link>;

// The slug is read inside Suspense so every project link can share one prefetched shell;
// this placeholder mirrors the page's layout so nothing jumps when the project streams in.
function ProjectSkeleton() {
  return (
    <>
      <PageHead title={<span className="inline-block h-[0.8em] w-[5ch] rounded-sm bg-step" />}>
        {backLink}
        <span className="block h-[1.45em] w-[32ch] max-w-full rounded-sm bg-step text-[13px]" />
      </PageHead>
      <div className="grid gap-x-[clamp(24px,3vw,48px)] px-[clamp(16px,5.5vw,88px)] pb-24 min-[900px]:grid-cols-[200px_1fr]">
        <span className="block aspect-[16/10] w-full rounded-sm bg-step min-[900px]:col-start-2" />
      </div>
    </>
  );
}

export default function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <main className="min-h-screen">
      <Suspense fallback={<ProjectSkeleton />}>
        <Project params={params} />
      </Suspense>
    </main>
  );
}

async function Project({ params }: Pick<PageProps<"/projects/[slug]">, "params">) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();

  const { title, summary, role, timeline, stack, cover, links, sections, kind } = projects[index];
  const wip = "wip" in projects[index] && Boolean(projects[index].wip); // not ready yet: blur the cover, hold the links back
  const draft = "draft" in projects[index] && Boolean(projects[index].draft); // still being written: tagged TBC
  const next = projects[(index + 1) % projects.length];

  const facts = [
    { label: "Role", value: role },
    { label: "Timeline", value: timeline },
    { label: kind === "design" ? "Tools" : "Built with", value: stack.join(", ") },
  ].filter(({ value }) => value); // a design project may leave its tools empty

  return (
    <>
      <PageHead title={title}>
        {backLink}
        <PageIntro description={summary} status={draft ? "TBC" : ""} />
      </PageHead>

      <article className="grid gap-x-[clamp(24px,3vw,48px)] gap-y-10 px-[clamp(16px,5.5vw,88px)] pb-24 min-[900px]:grid-cols-[200px_1fr]">
        {/* at-a-glance facts sit beside the write-up on wide screens */}
        <dl className="grid content-start gap-4 text-[13px] leading-[1.4] min-[900px]:sticky min-[900px]:top-[84px]">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          {links.length > 0 && (
            <div>
              <dt className="text-muted">Links</dt>
              {links.map(({ label, href }) => (
                <dd key={href} className="pointer-coarse:[&:not(:first-of-type)]:mt-3">
                  {wip ? (
                    // held back until it's finished: a note comes out on hover, or on tap (focus) on a phone
                    <span tabIndex={0} aria-disabled="true" aria-describedby={`soon-${href}`} className="group/soon relative inline-block cursor-not-allowed text-muted outline-none">
                      {label} ↗
                      <span id={`soon-${href}`} role="tooltip" className="pointer-events-none absolute left-0 top-full z-10 mt-1.5 translate-y-1 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[12px] text-white opacity-0 transition duration-200 group-hover/soon:translate-y-0 group-hover/soon:opacity-100 group-focus/soon:translate-y-0 group-focus/soon:opacity-100">
                        Available soon
                      </span>
                    </span>
                  ) : (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="tap underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] hover:decoration-blue-600">{label} ↗</a>
                  )}
                </dd>
              ))}
            </div>
          )}
        </dl>

        <div className="min-w-0">
          {/* named like the cover on the project's card (ProjectCard.jsx), so it grows from there into place */}
          <ViewTransition name={`cover-${slug}`} share="morph" default="none">
          {cover
            ? <ProjectCover src={cover} alt={wip ? `${title}, work in progress` : title} wip={wip} eager width={1600} height={1000} sizes="(min-width: 900px) 75vw, 100vw" className="aspect-[16/10] h-auto w-full rounded-sm object-cover" />
            : <span role="img" aria-label={`Placeholder for ${title} screenshot`} className="block aspect-[16/10] w-full rounded-sm bg-step" />}
          </ViewTransition>

          <div className="mt-14 grid gap-10 text-[15px] leading-[1.6]">
            {/* text stays at a comfortable reading width; a diagram or pictures use the full column */}
            {sections.map((section) => {
              const diagram = "diagram" in section ? section.diagram : null;
              const pictures = "pictures" in section ? (section.pictures as Picture[]) : null;
              return (
                <section key={section.heading} className={diagram ? "my-4" : pictures ? "" : "max-w-[38rem]"}>
                  <h2 className="mb-2 text-[13px] font-medium text-muted">{section.heading}</h2>
                  {/* a diagram with `rows` reads top to bottom, one with `columns` left to right */}
                  {diagram ? ("rows" in diagram ? <StackDiagram {...diagram} /> : <FlowDiagram {...diagram} />) : <div className="max-w-[38rem]"><Body text={"body" in section ? section.body ?? "" : ""} /></div>}
                  {/* pictures, if any, follow the text and use the full column */}
                  {pictures && pictures.length > 0 && <Pictures pictures={pictures} />}
                </section>
              );
            })}
          </div>

          {projects.length > 1 && (
            <Link href={`/projects/${next.slug}`} className="group mt-20 block max-w-[38rem] border-t border-step pt-5 text-[13px]">
              <span className="block text-muted">Next project</span>
              <span className="mt-1 inline-block text-xl font-medium tracking-[-0.01em]">
                {next.title} <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </Link>
          )}
        </div>
      </article>
    </>
  );
}
