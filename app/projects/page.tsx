import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import ProjectCard from "../components/ProjectCard";
import { projects } from "../data/projects";

export const metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Projects">
        <PageIntro description="Things I’ve built outside of my day job" />
      </PageHead>

      <section aria-label="Projects" className="px-[clamp(16px,5.5vw,88px)] pb-24">
        <ul className="grid gap-x-[clamp(10px,1.4vw,22px)] gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, i) => (
            <li key={project.slug}>
              <ProjectCard project={project} index={i} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
