import type { Metadata } from "next";
import { getPhotos } from "@/lib/photos";
import { Gallery } from "@/ui/Gallery";

export const metadata: Metadata = {
    title: "Gallery",
    description: "Transient moments from the places I've wandered.",
};

export default async function GalleryPage() {
    const photos = await getPhotos();
    return (
        <main className="mx-auto w-full max-w-6xl px-4 py-16 md:py-20">
            <h2 className="text-base text-green-800">Through my lens</h2>
            <h1 className="leading-none">Gallery</h1>
            <p className="mt-4 max-w-[65ch] text-zinc-600">
                Transient moments from the places I&apos;ve wandered.
            </p>
            {photos.length > 0 ? (
                <Gallery photos={photos} />
            ) : (
                <p className="mt-10 text-zinc-600">Photos are on their way. Check back soon.</p>
            )}
        </main>
    );
}
