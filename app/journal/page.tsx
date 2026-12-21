import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import JournalList from "../components/JournalList";
import { posts } from "../data/journal";

export default function JournalPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Journal">
        <PageIntro description={
          <>
            <span className="block text-balance">
              Where I share my thoughts on tech, relationships, life and the world, always looking to learn and improve
            </span>
            <span className="mt-1 block">
              Inspired by my close friend{" "}
              <a href="https://www.jaydenteo.com/blog" target="_blank" rel="noopener noreferrer"
              className="text-ink underline decoration-step decoration-1 underline-offset-[3px] transition-[text-decoration-color] hover:decoration-blue-600">Jayden Teo</a>
            </span>
          </>
        } />
      </PageHead>
      <JournalList posts={posts} />
    </main>
  );
}
