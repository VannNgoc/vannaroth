"use client";

import { useState } from "react";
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
    // "cached": already downloaded, so show it straight away instead of fading in
    const [loaded, setLoaded] = useState<false | "fade" | "cached">(false);
    return (
        <span
            className={cn("relative block overflow-hidden bg-zinc-200 bg-cover bg-center", className)}
            style={{
                aspectRatio: `${photo.width} / ${photo.height}`,
                backgroundImage: photo.blur && `url("${photo.blur}")`,
                ...style,
            }}
        >
            <Image
                alt={decorative ? "" : photo.alt}
                className={cn(
                    "object-cover",
                    loaded !== "cached" && "transition-opacity duration-700 ease-out motion-reduce:transition-none",
                    loaded ? "opacity-100" : "opacity-0",
                )}
                fill
                loader={sanityLoader}
                loading={eager ? "eager" : "lazy"}
                onLoad={() => setLoaded((current) => current || "fade")}
                ref={(img) => {
                    if (img?.complete && img.naturalWidth > 0) setLoaded((current) => current || "cached");
                }}
                sizes={sizes}
                src={photo.src}
            />
        </span>
    );
}
