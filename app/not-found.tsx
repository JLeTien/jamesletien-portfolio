import Link from "next/link";
import PageHead from "./components/PageHead";
import PageIntro from "./components/PageIntro";

export const metadata = { title: "Page not found" };

const link = "underline decoration-transparent decoration-2 underline-offset-[5px] transition-[color,text-decoration-color] duration-200 hover:text-ink hover:decoration-blue-600";

// Somewhere to go instead, in the order the site's pages are usually visited.
const pages = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/journal", label: "Journal" },
  { href: "/about", label: "About" },
  { href: "/films", label: "Films" },
  { href: "/reading", label: "Reading" },
  { href: "/listening", label: "Listening" },
];

// Shown for any address the site doesn't have, laid out like every other page.
export default function NotFound() {
  return (
    <main className="min-h-screen">
      <PageHead title="Page not found">
        <PageIntro description="There’s nothing at this address. The page may have moved, or the link may have a typo." />
      </PageHead>

      <nav aria-label="Pages" className="px-[clamp(16px,5.5vw,88px)] pb-[10vh]">
        <p className="mb-4 text-[13px] leading-[1.4] text-muted">Try one of these instead</p>
        <ul className="flex flex-wrap gap-x-[clamp(18px,2vw,28px)] gap-y-2 text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em] text-muted">
          {pages.map(({ href, label }) => (
            <li key={href}><Link href={href} className={link}>{label}</Link></li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
