/** Resizes on Sanity's CDN, so images don't count towards Vercel's image optimization */
export function sanityImageUrl(src: string, params: Record<string, string | number>) {
    const url = new URL(src);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
    return url.href;
}
