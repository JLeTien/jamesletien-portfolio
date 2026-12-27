import PageHead from "../components/PageHead";
import PageIntro from "../components/PageIntro";
import PhotoGallery from "../components/PhotoGallery";
import { getPhotos } from "../data/getPhotos";

export const metadata = { title: "Photos" };

export default async function PhotosPage() {
  const photos = await getPhotos();

  return (
    <main className="min-h-screen">
      <PageHead title="Photos">
        <PageIntro description="Moments captured, à travers les yeux de James" status="Work in progress" />
      </PageHead>
      <PhotoGallery photos={photos} />
    </main>
  );
}
