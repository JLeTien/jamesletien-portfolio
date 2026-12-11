import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import PhotoGallery from "../components/PhotoGallery";

export default function PhotosPage() {
  return (
    <main className="min-h-screen">
      <PageHead title="Photos">
        <PageIntro description="Moments captured, à travers les yeux de James" status="Work in progress" />
      </PageHead>
      <PhotoGallery />
    </main>
  );
}
