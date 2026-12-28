import { Suspense } from "react";
import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import Listening from "../components/Listening";
import NowPlaying from "../components/NowPlaying";
import { getLiked, getNowPlaying, getPlaylists, getRecentAt, getRecentlyPlayed, getTop, ranges } from "../data/getSpotify";
import { getKeptAlbums, getPlayHistory } from "../data/plays";

export const metadata = { title: "Listening" };

type Song = Awaited<ReturnType<typeof getRecentlyPlayed>>[number];

// What's playing right now is only kept for seconds, so it's read on each visit rather than built into the page;
// until it arrives, the page shows the last song I played in its place.
async function Now({ last }: { last: Song | null }) {
  return <NowPlaying initial={await getNowPlaying()} last={last} />;
}

export default async function ListeningPage() {
  const [recent, top, liked, { playlists, profile }, history, updated, albums] = await Promise.all([getRecentlyPlayed(), getTop(), getLiked(), getPlaylists(), getPlayHistory(), getRecentAt(), getKeptAlbums()]);
  const last = recent[0] ?? null;

  return (
    <main className="min-h-screen">
      <Listening
        head={
          <PageHead title="Listening" tight>
            <PageIntro description="What I’m playing, what I have on repeat and my playlists, live from my Spotify" />
          </PageHead>
        }
        hero={<Suspense fallback={<NowPlaying initial={null} last={last} />}><Now last={last} /></Suspense>}
        recent={recent} updated={updated} top={top} ranges={ranges} liked={liked} history={history} albums={albums} playlists={playlists} profile={profile} />
    </main>
  );
}
