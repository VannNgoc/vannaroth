"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Photo } from "@/lib/photos";
import { sanityImageUrl } from "@/lib/sanityImage";
import { cn } from "@/lib/utils";
import { PhotoImage } from "./PhotoImage";

const SWIPE_DISTANCE = 50;
/** How far the details sheet must be dragged down to close it */
const SHEET_DISMISS_DISTANCE = 80;
/** A quick flick closes it sooner, in pixels per millisecond */
const SHEET_DISMISS_SPEED = 0.5;

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const focusRing = "focus-visible:outline-white";
const roundButton = cn(
    "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20",
    focusRing,
);

/** Largest width that fits the photo inside the stage, which is a size container */
function fitWidth(photo: Photo) {
    return `min(var(--stage-width), 100cqh * ${photo.width / photo.height})`;
}

type Props = {
    photos: Photo[];
    onShow: (photo: Photo) => void;
    onClose: () => void;
};

/** Full-screen viewer for whichever photo is named in the URL (?photo=slug) */
export function PhotoViewer({ photos, onShow, onClose }: Props) {
    const slug = useSearchParams().get("photo");
    const index = photos.findIndex((photo) => photo.slug === slug);
    const photo = index === -1 ? undefined : photos[index];

    const dialogRef = useRef<HTMLDialogElement>(null);
    const isOpen = photo !== undefined;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (isOpen && !dialog.open) dialog.showModal();
        if (!isOpen && dialog.open) dialog.close();
    }, [isOpen]);

    return (
        <dialog
            aria-label={photo?.title}
            className="m-0 h-dvh max-h-none w-full max-w-none bg-[#0C0C0E] text-white"
            // Every way of closing ends up here. When the back button did it, the URL is already right.
            onClose={() => {
                if (photo) onClose();
            }}
            ref={dialogRef}
        >
            {photo && (
                <ViewerContent
                    index={index}
                    onClose={() => dialogRef.current?.close()}
                    onShow={onShow}
                    photo={photo}
                    photos={photos}
                />
            )}
        </dialog>
    );
}

type ContentProps = Props & { photo: Photo; index: number };

function ViewerContent({ photos, photo, index, onShow, onClose }: ContentProps) {
    const [detailsOpen, setDetailsOpen] = useState(false);
    const touchStart = useRef<{ x: number; y: number } | null>(null);
    const currentThumb = useRef<HTMLButtonElement>(null);
    const sheetRef = useRef<HTMLDivElement>(null);
    const [sheetDrag, setSheetDrag] = useState<number | null>(null);

    const hasSiblings = photos.length > 1;
    const previous = photos[(index - 1 + photos.length) % photos.length];
    const next = photos[(index + 1) % photos.length];

    useEffect(() => {
        currentThumb.current?.scrollIntoView({ block: "nearest", inline: "center" });
    }, [index]);

    useEffect(() => {
        if (!hasSiblings) return;
        function handleKeyDown(e: KeyboardEvent) {
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
            if (e.key === "ArrowLeft") onShow(previous);
            if (e.key === "ArrowRight") onShow(next);
        }
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [hasSiblings, next, onShow, previous]);

    function handleTouchEnd(e: React.TouchEvent) {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start || !hasSiblings) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy)) return;
        onShow(dx > 0 ? previous : next);
    }

    const date = photo.date && monthFormat.format(new Date(`${photo.date}-01`));
    const settings = [
        { label: "Camera", value: photo.camera },
        { label: "Focal length", value: photo.focalLength },
        { label: "Aperture", value: photo.aperture },
        { label: "Shutter speed", value: photo.shutterSpeed },
        { label: "ISO", value: photo.iso, short: photo.iso && `ISO ${photo.iso}` },
    ].filter((setting) => setting.value);
    const details = [{ label: "Date", value: date }, ...settings].filter((detail) => detail.value);
    const showSheet = detailsOpen && details.length > 0;

    // Dragging the sheet down moves all of it and closes it when let go far enough.
    // Native listeners, because React's touchmove can't stop the page from scrolling.
    useEffect(() => {
        const sheet = sheetRef.current;
        if (!showSheet || !sheet) return;
        let start: { y: number; time: number } | null = null;
        let offset = 0;

        function handleStart(e: TouchEvent) {
            offset = 0;
            // Only when the details are scrolled to the top, so long details still scroll
            start = e.touches.length === 1 && sheet!.scrollTop <= 0 ? { y: e.touches[0].clientY, time: e.timeStamp } : null;
        }
        function handleMove(e: TouchEvent) {
            if (!start) return;
            const distance = e.touches[0].clientY - start.y;
            if (offset === 0 && distance <= 0) {
                start = null; // Scrolling the details up, not dragging the sheet
                return;
            }
            e.preventDefault();
            offset = Math.max(0, distance);
            setSheetDrag(offset);
        }
        function handleEnd(e: TouchEvent) {
            if (!start) return;
            const speed = offset / Math.max(1, e.timeStamp - start.time);
            const dismiss = e.type === "touchend" && (offset > SHEET_DISMISS_DISTANCE || (offset > 20 && speed > SHEET_DISMISS_SPEED));
            start = null;
            setSheetDrag(null);
            if (dismiss) setDetailsOpen(false);
        }

        sheet.addEventListener("touchstart", handleStart, { passive: true });
        sheet.addEventListener("touchmove", handleMove, { passive: false });
        sheet.addEventListener("touchend", handleEnd);
        sheet.addEventListener("touchcancel", handleEnd);
        return () => {
            sheet.removeEventListener("touchstart", handleStart);
            sheet.removeEventListener("touchmove", handleMove);
            sheet.removeEventListener("touchend", handleEnd);
            sheet.removeEventListener("touchcancel", handleEnd);
        };
    }, [showSheet]);

    return (
        <div className="flex h-full flex-col gap-4 pt-4 md:gap-5 md:py-6">
            <div className="flex items-center justify-between px-4 md:px-8">
                <button aria-label="Close" className={cn(roundButton, "md:order-last md:ml-2")} onClick={onClose} type="button">
                    <Icon path="M6 18 18 6M6 6l12 12" />
                </button>
                <p aria-live="polite" className="text-sm font-medium text-white/75 md:mr-auto">
                    <span className="sr-only">{photo.title}, photo </span>
                    {index + 1} / {photos.length}
                </p>
                <div className="flex gap-2">
                    {/* A resized copy, not the original file */}
                    <a
                        aria-label="Download"
                        className={cn(roundButton, "hidden md:inline-flex")}
                        href={sanityImageUrl(photo.src, { w: 2048, fit: "max", fm: "jpg", dl: `${photo.slug}.jpg` })}
                    >
                        <Icon path="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" />
                    </a>
                    <ShareButton key={photo.slug} title={photo.title} />
                </div>
            </div>

            <div className="flex min-h-0 flex-1 items-center md:gap-6 md:px-8">
                {hasSiblings && (
                    <button aria-label="Previous photo" className={cn(roundButton, "hidden md:inline-flex")} onClick={() => onShow(previous)} type="button">
                        <Icon path="m15 18-6-6 6-6" />
                    </button>
                )}
                <div
                    className="relative flex h-full min-w-0 flex-1 touch-pan-y touch-pinch-zoom items-center justify-center overflow-hidden [--stage-width:84cqw] [container-type:size] md:[--stage-width:100cqw]"
                    onTouchCancel={() => {
                        touchStart.current = null;
                    }}
                    onTouchEnd={handleTouchEnd}
                    onTouchStart={(e) => {
                        touchStart.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
                    }}
                >
                    {hasSiblings && (
                        <PhotoImage
                            className="absolute! rounded-lg opacity-40 md:hidden"
                            decorative
                            // A new element per photo, so a slow download never shows the last photo here
                            key={previous.slug}
                            photo={previous}
                            sizes="84vw"
                            style={{ width: fitWidth(previous), right: `calc(50% + ${fitWidth(photo)} / 2 + 12px)` }}
                        />
                    )}
                    <PhotoImage className="shrink-0 rounded-lg md:rounded-sm" eager key={photo.slug} photo={photo} sizes="(min-width: 768px) 80vw, 84vw" style={{ width: fitWidth(photo) }} />
                    {hasSiblings && (
                        <PhotoImage
                            className="absolute! rounded-lg opacity-40 md:hidden"
                            decorative
                            key={next.slug}
                            photo={next}
                            sizes="84vw"
                            style={{ width: fitWidth(next), left: `calc(50% + ${fitWidth(photo)} / 2 + 12px)` }}
                        />
                    )}
                </div>
                {hasSiblings && (
                    <button aria-label="Next photo" className={cn(roundButton, "hidden md:inline-flex")} onClick={() => onShow(next)} type="button">
                        <Icon path="m9 18 6-6-6-6" />
                    </button>
                )}
            </div>

            {/* Phones: a caption that expands into a details sheet. The toggle stays mounted so it keeps focus. */}
            <div
                className={cn(
                    "flex shrink-0 flex-col pb-[max(2rem,env(safe-area-inset-bottom))] md:hidden",
                    showSheet ? "max-h-[60dvh] overflow-y-auto overscroll-y-none rounded-t-2xl bg-background px-6 text-foreground" : "px-8",
                    // Springs back when let go, but follows the finger exactly while dragging
                    showSheet && sheetDrag === null && "transition-transform duration-300 ease-out motion-reduce:transition-none",
                )}
                ref={sheetRef}
                style={showSheet && sheetDrag ? { transform: `translateY(${sheetDrag}px)` } : undefined}
            >
                {details.length > 0 && (
                    <button
                        aria-expanded={showSheet}
                        aria-label="Photo details"
                        className={cn(
                            "flex shrink-0 cursor-pointer items-center justify-center",
                            showSheet ? "h-11 w-full" : cn("order-last mt-5 gap-2 rounded-lg bg-white/10 py-3 text-[15px] font-semibold", focusRing),
                        )}
                        onClick={() => setDetailsOpen(!detailsOpen)}
                        type="button"
                    >
                        {showSheet ? (
                            <span className="h-1 w-10 rounded-full bg-zinc-400" />
                        ) : (
                            <>
                                Photo details
                                <Icon className="size-4.5" path="m6 15 6-6 6 6" />
                            </>
                        )}
                    </button>
                )}
                <p className="font-display text-2xl font-medium">{photo.title}</p>
                <p className={cn("mt-1 text-sm", showSheet ? "text-zinc-600" : "text-white/75")}>
                    {photo.place}
                    {!showSheet && date && ` · ${date}`}
                </p>
                {showSheet && (
                    <dl className="mt-4 text-[15px]">
                        {details.map(({ label, value }) => (
                            <div className="flex justify-between gap-4 border-t border-zinc-200 py-2.5" key={label}>
                                <dt className="text-zinc-600">{label}</dt>
                                <dd className="font-medium">{value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>

            <div className="hidden shrink-0 text-center md:block">
                <p className="font-display text-xl font-medium">{photo.title}</p>
                <p className="mt-1 text-sm text-white/75">
                    {photo.place}
                    {date && ` · ${date}`}
                </p>
                {settings.length > 0 && (
                    <ul className="mt-3 flex justify-center gap-2 text-xs font-medium text-white/80">
                        {settings.map(({ label, value, short }) => (
                            <li className="rounded-full bg-white/10 px-2.5 py-1" key={label}>
                                {short ?? value}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {hasSiblings && (
                <div className="hidden shrink-0 overflow-x-auto px-8 py-1 [scrollbar-width:none] md:block">
                    <div className="mx-auto flex w-max gap-2">
                        {photos.map((thumb, i) => (
                            <button
                                aria-current={i === index || undefined}
                                aria-label={thumb.title}
                                className={cn(
                                    "size-14 cursor-pointer overflow-hidden rounded-sm transition",
                                    focusRing,
                                    i === index ? "ring-2 ring-white" : "opacity-50 hover:opacity-100",
                                )}
                                key={thumb.slug}
                                onClick={() => onShow(thumb)}
                                ref={i === index ? currentThumb : undefined}
                                type="button"
                            >
                                <PhotoImage className="size-full" decorative photo={thumb} sizes="56px" />
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function ShareButton({ title }: { title: string }) {
    const [copied, setCopied] = useState(false);

    async function share() {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title, url });
            } else {
                await navigator.clipboard.writeText(url);
                setCopied(true);
            }
        } catch {
            // The visitor dismissed the share sheet or blocked clipboard access
        }
    }

    return (
        <>
            <span className="self-center text-sm text-white/75" role="status">
                {copied && "Link copied"}
            </span>
            <button aria-label="Share" className={roundButton} onClick={share} type="button">
                <Icon path="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13" />
            </button>
        </>
    );
}

function Icon({ path, className = "size-5" }: { path: string; className?: string }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.6}
            viewBox="0 0 24 24"
        >
            <path d={path} />
        </svg>
    );
}
