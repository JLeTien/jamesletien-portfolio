import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import JournalList from "../components/JournalList";
import { posts } from "../data/journal";

export default function JournalPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Journal">
        <PageIntro description="Ideas, and things I’ve learnt, on tech, relationships, the world and politics" />
      </PageHead>
      <JournalList posts={posts} />
    </main>
  );
}
