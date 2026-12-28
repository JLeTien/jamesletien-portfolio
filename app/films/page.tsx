import PageHead from "../components/PageHead";
import Films from "../components/Films";
import FilmHighlights from "../components/FilmHighlights";
import { getFilms } from "../data/getFilms";
import { withDetails } from "../data/getFilmDetails";
import { getWatchlist } from "../data/getWatchlist";

export const metadata = { title: "Films" };

export default async function FilmsPage() {
  const [films, watchlist] = await Promise.all([getFilms().then(withDetails), getWatchlist()]);

  return (
    <main className="min-h-screen">
      <PageHead title="Films">
        <p className="text-[13px] leading-[1.45] text-muted">Films I’ve watched lately and want to watch, from my Letterboxd diary and watchlist</p>
      </PageHead>
      <FilmHighlights films={films} />
      <Films films={films} watchlist={watchlist} />
    </main>
  );
}
