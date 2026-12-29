import PageHead from "./components/PageHead";
import Placard from "./components/Placard";
import ObjectWall from "./components/ObjectWall";
import { profile } from "./data/home";

export default function Home() {
  return (
    <main>
      {/* the landing page leads with my name rather than "Home" */}
      <PageHead title={profile.name}>
        <Placard />
      </PageHead>
      <ObjectWall />
    </main>
  );
}
