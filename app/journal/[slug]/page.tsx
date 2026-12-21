import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHead from "../../components/PageHead";
import PageIntro from "../../components/PageIntro";
import { posts, everyPost, categoryLabel } from "../../data/journal";
import { day } from "../../data/dates";

type Block = string | { heading?: string; quote?: string; by?: string; list?: string[] };
type Post = (typeof posts)[number] & { updated?: string; sources?: { label: string; href: string }[]; unlisted?: boolean };

export function generateStaticParams() {
  return everyPost.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">) {
  const { slug } = await params;
  const post: Post | undefined = everyPost.find((p) => p.slug === slug);
  if (!post) return {};
  // an unlisted entry asks search engines to leave it out
  return { title: `${post.title} · james le tien | swe`, description: post.summary, ...(post.unlisted && { robots: { index: false, follow: false } }) };
}

const underline = "underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] hover:decoration-blue-600";
const backLink = <Link href="/journal" className="mb-4 inline-block text-[13px] text-muted underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-200 hover:text-ink hover:decoration-blue-600">← All entries</Link>;

// The slug is read inside Suspense so every entry link can share one prefetched shell;
// this placeholder mirrors the page's layout so nothing jumps when the entry streams in.
function EntrySkeleton() {
  return (
    <>
      <PageHead title={<span className="inline-block h-[0.8em] w-[8ch] rounded-sm bg-step" />}>
        {backLink}
        <span className="block h-[1.45em] w-[32ch] max-w-full rounded-sm bg-step text-[13px]" />
      </PageHead>
      <div className="grid gap-x-[clamp(24px,3vw,48px)] px-[clamp(16px,5.5vw,88px)] pb-24 min-[900px]:grid-cols-[200px_1fr]">
        <span className="block h-40 w-full max-w-[38rem] rounded-sm bg-step min-[900px]:col-start-2" />
      </div>
    </>
  );
}

export default function EntryPage({ params }: PageProps<"/journal/[slug]">) {
  return (
    <main className="min-h-screen">
      <Suspense fallback={<EntrySkeleton />}>
        <Entry params={params} />
      </Suspense>
    </main>
  );
}

// One block of the body: a paragraph, subheading, quote or list.
function BodyBlock({ block }: { block: Block }) {
  if (typeof block === "string") return <p>{block}</p>;
  if (block.heading) return <h2 className="mt-6 text-xl leading-[1.3] font-medium tracking-[-0.015em]">{block.heading}</h2>;
  if (block.quote) return (
    <blockquote className="border-l-2 border-blue-600 pl-5">
      <p className="text-[clamp(1.125rem,1rem+0.4vw,1.375rem)] leading-[1.45] tracking-[-0.01em]">{block.quote}</p>
      {block.by && <footer className="mt-2 text-[13px] text-muted">{block.by}</footer>}
    </blockquote>
  );
  if (block.list) return (
    <ul className="grid list-disc gap-1.5 pl-5 marker:text-muted">
      {block.list.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
  return null;
}

// A small link to another entry, with its category and date.
function EntryLink({ post, label }: { post: Post; label?: string }) {
  return (
    <Link href={`/journal/${post.slug}`} className="group block text-[13px] leading-[1.4]">
      {label && <span className="mb-1 block text-muted">{label}</span>}
      <span className="block text-[15px] leading-[1.35] font-medium tracking-[-0.01em]">
        <span className="underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-blue-600">{post.title}</span>
      </span>
      <span className="mt-1 block text-muted">{categoryLabel(post.category)} · {day(post.date)}</span>
    </Link>
  );
}

async function Entry({ params }: Pick<PageProps<"/journal/[slug]">, "params">) {
  const { slug } = await params;
  const post: Post | undefined = everyPost.find((p) => p.slug === slug);
  if (!post) notFound();

  // posts run newest first, so the one before this in the list is newer; an unlisted entry links to nothing else
  const index = posts.findIndex((p) => p.slug === slug);
  const newer: Post | undefined = index === -1 ? undefined : posts[index - 1];
  const older: Post | undefined = index === -1 ? undefined : posts[index + 1];
  const related = post.unlisted ? [] : posts.filter((p) => p.category === post.category && p.slug !== post.slug).slice(0, 3);

  const facts = [
    { label: "Category", value: categoryLabel(post.category) },
    { label: "Published", value: <time dateTime={post.date}>{day(post.date)}</time> },
    ...(post.updated ? [{ label: "Updated", value: <time dateTime={post.updated}>{day(post.updated)}</time> }] : []),
    { label: "Reading time", value: `${post.minutes} min` },
  ];

  return (
    <>
      <PageHead title={post.title}>
        {backLink}
        <PageIntro description={post.summary} status={post.draft ? "Placeholder" : ""} />
      </PageHead>

      <article className="grid gap-x-[clamp(24px,3vw,48px)] gap-y-10 px-[clamp(16px,5.5vw,88px)] pb-24 min-[900px]:grid-cols-[200px_1fr]">
        {/* at-a-glance facts sit beside the writing on wide screens */}
        <dl className="grid content-start grid-cols-2 gap-4 text-[13px] leading-[1.4] min-[900px]:sticky min-[900px]:top-[84px] min-[900px]:grid-cols-1">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="min-w-0">
          <div className="grid max-w-[38rem] gap-5 text-[15px] leading-[1.7]">
            {(post.body as Block[]).map((block, i) => <BodyBlock key={i} block={block} />)}
          </div>

          {post.sources && post.sources.length > 0 && (
            <section aria-labelledby="sources" className="mt-14 max-w-[38rem] border-t border-step pt-5 text-[13px] leading-[1.5]">
              <h2 id="sources" className="mb-2 font-medium text-muted">Sources and further reading</h2>
              <ul className="grid gap-1">
                {post.sources.map(({ label, href }) => (
                  <li key={href + label}><a href={href} target="_blank" rel="noopener noreferrer" className={underline}>{label} ↗</a></li>
                ))}
              </ul>
            </section>
          )}

          {related.length > 0 && (
            <section aria-labelledby="related" className="mt-14 border-t border-step pt-5">
              <h2 id="related" className="mb-5 text-[13px] font-medium text-muted">More on {categoryLabel(post.category)}</h2>
              <ul className="grid gap-8 sm:grid-cols-3">
                {related.map((p) => <li key={p.slug}><EntryLink post={p} /></li>)}
              </ul>
            </section>
          )}

          {(newer || older) && (
            <nav aria-label="More entries" className="mt-14 grid gap-8 border-t border-step pt-5 sm:grid-cols-2">
              {older ? <EntryLink post={older} label="← Older" /> : <span />}
              {newer && <div className="sm:text-right"><EntryLink post={newer} label="Newer →" /></div>}
            </nav>
          )}
        </div>
      </article>
    </>
  );
}
