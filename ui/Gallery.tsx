"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { PhotoImage } from "./PhotoImage";
import { PhotoViewer } from "./PhotoViewer";

const ALL = "All";
const PAGE_SIZE = 12;
/** How far below the screen to start loading the next photos */
const PRELOAD_DISTANCE = "800px";

/** Adds each photo to the shortest column, so loading more never moves earlier ones */
function toColumns(photos: Photo[], count: number) {
    const columns = Array.from({ length: count }, () => ({ height: 0, photos: [] as Photo[] }));
    for (const photo of photos) {
        const shortest = columns.reduce((a, b) => (b.height < a.height ? b : a));
        shortest.photos.push(photo);
        // The extra 0.2 roughly accounts for the caption and gap
        shortest.height += photo.height / photo.width + 0.2;
    }
    return columns.map((column) => column.photos);
}

export function Gallery({ photos }: { photos: Photo[] }) {
    const [filter, setFilter] = useState(ALL);
    const [limit, setLimit] = useState(PAGE_SIZE);
    // Whether closing the viewer should go back, or the visitor landed on the photo directly
    const openedFromGrid = useRef(false);

    const filters = [ALL, ...new Set(photos.flatMap((photo) => photo.tags))];
    const filtered = filter === ALL ? photos : photos.filter((photo) => photo.tags.includes(filter));
    const visible = filtered.slice(0, limit);

    const hasMore = visible.length < filtered.length;
    const loadMoreRef = useRef<HTMLDivElement>(null);

    // Loads the next photos before the visitor reaches the end. Runs again after
    // each batch, so it keeps going while the end is still within reach.
    useEffect(() => {
        const target = loadMoreRef.current;
        if (!hasMore || !target) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) setLimit((current) => current + PAGE_SIZE);
            },
            { rootMargin: `0px 0px ${PRELOAD_DISTANCE}` },
        );
        observer.observe(target);
        return () => observer.disconnect();
    }, [hasMore, visible.length]);

    const countLabel = `${filtered.length} ${filtered.length === 1 ? "photo" : "photos"}`;

    function openPhoto(photo: Photo) {
        openedFromGrid.current = true;
        window.history.pushState(null, "", `?photo=${photo.slug}`);
    }

    function showPhoto(photo: Photo) {
        window.history.replaceState(null, "", `?photo=${photo.slug}`);
    }

    function closePhoto() {
        if (openedFromGrid.current) {
            openedFromGrid.current = false;
            window.history.back();
        } else {
            window.history.replaceState(null, "", window.location.pathname);
        }
    }

    return (
        <>
            <div className="mt-10 mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div
                    aria-label="Filter photos"
                    className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
                    role="group"
                >
                    {filters.map((name) => (
                        <button
                            aria-pressed={filter === name}
                            className={cn(
                                "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                                filter === name
                                    ? "border-green-800 bg-green-800 text-white"
                                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900 hover:text-zinc-900",
                            )}
                            key={name}
                            onClick={() => {
                                setFilter(name);
                                setLimit(PAGE_SIZE);
                            }}
                            type="button"
                        >
                            {name}
                        </button>
                    ))}
                </div>
                <p aria-live="polite" className="shrink-0 text-sm text-zinc-600">
                    {filter === ALL ? countLabel : `${countLabel} in ${filter}`}
                </p>
            </div>

            {/* Both layouts are rendered and CSS picks one, so the grid never jumps on load */}
            <Columns className="flex gap-3 md:hidden" columns={toColumns(visible, 2)} onOpen={openPhoto} />
            <Columns className="hidden gap-6 md:flex" columns={toColumns(visible, 3)} onOpen={openPhoto} />

            {/* Loads automatically. The button is for keyboards and browsers that don't scroll it into range. */}
            {hasMore && (
                <div className="mt-14 flex justify-center" ref={loadMoreRef}>
                    <button className="btn-secondary" onClick={() => setLimit(limit + PAGE_SIZE)} type="button">
                        Load more photos
                    </button>
                </div>
            )}

            <Suspense>
                <PhotoViewer onClose={closePhoto} onShow={showPhoto} photos={filtered} />
            </Suspense>
        </>
    );
}

type ColumnsProps = { className: string; columns: Photo[][]; onOpen: (photo: Photo) => void };

function Columns({ className, columns, onOpen }: ColumnsProps) {
    return (
        <div className={className}>
            {columns.map((column, i) => (
                <div className="flex min-w-0 flex-1 flex-col gap-5 md:gap-8" key={i}>
                    {column.map((photo) => (
                        <button
                            aria-haspopup="dialog"
                            className="group reveal w-full cursor-pointer text-left"
                            key={photo.slug}
                            onClick={() => onOpen(photo)}
                            type="button"
                        >
                            <PhotoImage
                                className="rounded-lg transition duration-300 group-hover:brightness-95"
                                photo={photo}
                                sizes="(min-width: 1152px) 368px, (min-width: 768px) 33vw, 50vw"
                            />
                            <span className="mt-2.5 block text-[15px] font-medium">{photo.title}</span>
                            <span className="block text-[13px] text-zinc-600">
                                {photo.place}
                                {photo.date && ` · ${photo.date.slice(0, 4)}`}
                            </span>
                        </button>
                    ))}
                </div>
            ))}
        </div>
    );
}
