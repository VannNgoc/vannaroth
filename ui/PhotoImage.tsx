"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { cn } from "@/lib/utils";
import type { Photo } from "@/lib/photos";
import { sanityImageUrl } from "@/lib/sanityImage";

type Props = {
    photo: Photo;
    sizes: string;
    className?: string;
    style?: React.CSSProperties;
    /** Hide from screen readers where the photo is already named nearby */
    decorative?: boolean;
    /** Load straight away instead of when scrolled near */
    eager?: boolean;
};

function sanityLoader({ src, width, quality }: ImageLoaderProps) {
    return sanityImageUrl(src, { w: width, q: quality ?? 75, fit: "max", auto: "format" });
}

/** Fills its width at the photo's own aspect ratio, unless sized otherwise */
export function PhotoImage({ photo, sizes, className, style, decorative, eager }: Props) {
    return (
        <span
            className={cn("relative block overflow-hidden bg-zinc-200 bg-cover bg-center", className)}
            style={{
                aspectRatio: `${photo.width} / ${photo.height}`,
                backgroundImage: photo.blur && `url("${photo.blur}")`,
                ...style,
            }}
        >
            <Image alt={decorative ? "" : photo.alt} className="object-cover" fill loader={sanityLoader} loading={eager ? "eager" : "lazy"} sizes={sizes} src={photo.src} />
        </span>
    );
}
