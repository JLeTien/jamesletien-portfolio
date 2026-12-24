import PageHead from "../components/PageHead";
import Films from "../components/Films";
import { getFilms } from "../data/getFilms";
import { withDetails } from "../data/getFilmDetails";

export default async function FilmsPage() {
  const films = await withDetails(await getFilms());

  return (
    <main className="min-h-screen">
      <PageHead title="Films">
        <p className="text-[13px] leading-[1.45] text-muted">Films I’ve watched lately, from my Letterboxd diary</p>
      </PageHead>
      <Films films={films} />
    </main>
  );
}
