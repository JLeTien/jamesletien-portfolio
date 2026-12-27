import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";

export const metadata = { title: "Collection" };

export default function CollectionPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Collection">
        <PageIntro description="Hirono figures and blind boxes I’ve collected" status="Work in progress" />
      </PageHead>
    </main>
  );
}
