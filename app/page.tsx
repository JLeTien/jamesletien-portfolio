import PageHead from "./components/PageHead";
import Placard from "./components/Placard";
import ObjectWall from "./components/ObjectWall";

export default function Home() {
  return (
    <main>
      <PageHead title="Home">
        <Placard />
      </PageHead>
      <ObjectWall />
    </main>
  );
}
