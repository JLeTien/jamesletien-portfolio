import PageHead from "../components/PageHead";
import Reading from "../components/Reading";

export default function ReadingPage() {
  return (
    <main>
      <PageHead title="Reading">
        <p className="text-[13px] leading-[1.45] text-muted">Books I’m currently reading</p>
      </PageHead>
      <Reading />
    </main>
  );
}
