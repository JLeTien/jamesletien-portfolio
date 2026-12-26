import PageHead from "../components/PageHead";
import Reading from "../components/Reading";
import { getBooks } from "../data/getBooks";

export default async function ReadingPage() {
  const books = await getBooks();

  return (
    <main className="min-h-screen">
      <PageHead title="Reading">
        <p className="text-[13px] leading-[1.45] text-muted">Books I’ve read, am currently reading, or want to read</p>
      </PageHead>
      <Reading books={books} />
    </main>
  );
}
