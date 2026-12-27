import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import ProjectCard from "../components/ProjectCard";
import { groups } from "../data/projects";

export const metadata = { title: "Projects" };

const grid = "grid gap-x-[clamp(10px,1.4vw,22px)] gap-y-14 sm:grid-cols-2 lg:grid-cols-3";

export default function ProjectsPage() {
  const [first, ...rest] = groups.filter((group) => group.projects.length > 0);
  let index = 0; // cards keep counting across groups, so they stagger in one after another

  return (
    <main className="min-h-screen">
      <PageHead title="Projects">
        <PageIntro description="Things I’ve built outside of my day job" />
      </PageHead>

      <div className="px-[clamp(16px,5.5vw,88px)] pb-24">
        {first && (
          <section aria-label={first.label}>
            <ul className={grid}>
              {first.projects.map((project) => (
                <li key={project.slug}>
                  <ProjectCard project={project} index={index++} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* later groups each sit under a rule with their own heading */}
        {rest.map((group) => (
          <section key={group.key} id={`projects-${group.key}`} aria-labelledby={`projects-${group.key}-title`} className="mt-24 border-t border-step pt-10">
            <div className="mb-10">
              <h2 id={`projects-${group.key}-title`} className="text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-[1.2] tracking-[-0.01em]">{group.label}</h2>
              {group.description && <p className="mt-1.5 text-[13px] leading-[1.45] text-muted">{group.description}</p>}
            </div>
            <ul className={grid}>
              {group.projects.map((project) => (
                <li key={project.slug}>
                  <ProjectCard project={project} index={index++} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
