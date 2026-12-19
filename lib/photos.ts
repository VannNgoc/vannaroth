export type Photo = {
    /** Used in the shareable link: /gallery?photo=<slug> */
    slug: string;
    title: string;
    place: string;
    /** Filter chips are built from these, in the order they first appear */
    tags: string[];
    width: number;
    height: number;
    /** Full-size image on Sanity's CDN. Resize it with sanityImageUrl() */
    src: string;
    alt: string;
    /** Tiny blurred version (a data URL), shown while the image loads */
    blur?: string;
    /** YYYY-MM */
    date?: string;
    camera?: string;
    focalLength?: string;
    aperture?: string;
    shutterSpeed?: string;
    iso?: string;
};

const PROJECT_ID = "cayb8bx4";
const DATASET = process.env.SANITY_DATASET ?? "production";
const API_VERSION = "2025-02-19";
/** How long, in seconds, a newly published photo can take to show up */
const REVALIDATE = 60;

// Newest first, by the date entered in the Studio or else the one in the file
const PHOTOS_QUERY = `*[_type == "photo" && defined(slug.current) && defined(image.asset)] {
    "slug": slug.current,
    title,
    place,
    alt,
    "tags": coalesce(tags, []),
    "date": coalesce(date, image.asset->metadata.exif.DateTimeOriginal),
    camera,
    _createdAt,
    "src": image.asset->url,
    "width": image.asset->metadata.dimensions.width,
    "height": image.asset->metadata.dimensions.height,
    "blur": image.asset->metadata.lqip,
    "make": image.asset->metadata.image.Make,
    "model": image.asset->metadata.image.Model,
    "focalLength": image.asset->metadata.exif.FocalLength,
    "aperture": image.asset->metadata.exif.FNumber,
    "exposure": image.asset->metadata.exif.ExposureTime,
    "iso": image.asset->metadata.exif.ISO
} | order(coalesce(date, _createdAt) desc)`;

type PhotoResult = {
    slug: string;
    title: string;
    place: string;
    alt: string;
    tags: string[];
    date: string | null;
    camera: string | null;
    src: string;
    width: number;
    height: number;
    blur: string | null;
    make: string | null;
    model: string | null;
    focalLength: number | null;
    aperture: number | null;
    exposure: number | null;
    iso: number | null;
};

function formatCamera(make: string | null, model: string | null) {
    if (!make || !model) return model?.trim() || undefined;
    // Some brands repeat themselves, e.g. "NIKON CORPORATION" and "NIKON Z 6"
    const brand = make.trim().split(" ")[0];
    return model.toLowerCase().startsWith(brand.toLowerCase()) ? model.trim() : `${brand} ${model.trim()}`;
}

function formatExposure(seconds: number) {
    return seconds < 0.3 ? `1/${Math.round(1 / seconds)}s` : `${Number(seconds.toFixed(1))}s`;
}

function toPhoto(result: PhotoResult): Photo {
    const { slug, title, place, alt, tags, src, width, height } = result;
    return {
        slug, title, place, alt, tags, src, width, height,
        blur: result.blur ?? undefined,
        date: result.date?.slice(0, 7),
        camera: result.camera ?? formatCamera(result.make, result.model),
        focalLength: result.focalLength ? `${Number(result.focalLength.toFixed(1))}mm` : undefined,
        aperture: result.aperture ? `ƒ/${Number(result.aperture.toFixed(1))}` : undefined,
        shutterSpeed: result.exposure ? formatExposure(result.exposure) : undefined,
        iso: result.iso ? String(result.iso) : undefined,
    };
}

/** Published photos from Sanity. If a refresh fails, Next.js keeps serving the last good page. */
export async function getPhotos(): Promise<Photo[]> {
    const url = new URL(`https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}`);
    url.searchParams.set("query", PHOTOS_QUERY);
    url.searchParams.set("perspective", "published");

    const response = await fetch(url, { next: { revalidate: REVALIDATE } });
    if (!response.ok) throw new Error(`Sanity responded with ${response.status}`);
    const { result } = (await response.json()) as { result: PhotoResult[] };
    return result.map(toPhoto);
}
