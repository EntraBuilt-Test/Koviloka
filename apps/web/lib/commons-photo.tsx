'use client';
/**
 * Real temple photos from Wikimedia Commons (free licences, e.g. CC BY-SA).
 * The licence requires credit, so every photo shows the photographer and licence.
 * Looked up in the visitor's browser: Wikipedia search → article's main image → Commons credit.
 * If anything fails, a soft placeholder is shown instead; the page never breaks.
 */
import { useEffect, useState } from 'react';

export type CommonsImage = { src: string; artist: string; license: string; page: string };

const cache = new Map<string, Promise<CommonsImage | null>>();
const strip = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function lookup(query: string, width: number): Promise<CommonsImage | null> {
  const wp = new URL('https://en.wikipedia.org/w/api.php');
  Object.entries({
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: query,
    gsrlimit: '1', prop: 'pageimages', piprop: 'name',
  }).forEach(([k, v]) => wp.searchParams.set(k, v));
  const a = await (await fetch(wp)).json();
  const page: any = Object.values(a?.query?.pages ?? {})[0];
  const file = page?.pageimage;
  if (!file || /\.svg$/i.test(file)) return null; // skip logos/maps

  const cm = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({
    action: 'query', format: 'json', origin: '*', titles: `File:${file}`,
    prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: String(width),
  }).forEach(([k, v]) => cm.searchParams.set(k, v));
  const b = await (await fetch(cm)).json();
  const info: any = (Object.values(b?.query?.pages ?? {})[0] as any)?.imageinfo?.[0];
  if (!info?.thumburl) return null;
  const meta = info.extmetadata ?? {};
  return {
    src: info.thumburl,
    artist: strip(meta.Artist?.value) || 'Unknown photographer',
    license: strip(meta.LicenseShortName?.value) || 'see Commons',
    page: info.descriptionurl,
  };
}

export function useCommonsImage(query: string, width = 900) {
  const [img, setImg] = useState<CommonsImage | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const key = `${query}|${width}`;
    if (!cache.has(key)) cache.set(key, lookup(query, width).catch(() => null));
    cache.get(key)!.then((r) => alive && setImg(r));
    return () => { alive = false; };
  }, [query, width]);
  return img; // undefined = loading, null = none found
}

export function CommonsPhoto({
  query, alt, className = '', width = 900, credit = true,
}: { query: string; alt: string; className?: string; width?: number; credit?: boolean }) {
  const img = useCommonsImage(query, width);
  return (
    // `absolute` callers fill their parent; everyone else is `relative` (never both: they clash).
    <div className={`${/\babsolute\b/.test(className) ? '' : 'relative'} overflow-hidden bg-slot ${className}`}>
      {img ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt={alt} loading={/\babsolute\b/.test(className) ? 'eager' : 'lazy'} className="absolute inset-0 h-full w-full object-cover" />
          {credit && (
            <a
              href={img.page} target="_blank" rel="noreferrer"
              className="absolute right-1.5 top-1.5 max-w-[80%] truncate rounded bg-black/45 px-1.5 py-0.5 text-[9px] leading-tight text-white/90"
              title={`Photo: ${img.artist} · ${img.license} · Wikimedia Commons`}
            >
              Photo: {img.artist} · {img.license}
            </a>
          )}
        </>
      ) : (
        // Colourful kumkum–turmeric tile while loading, or if no free photo exists.
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-maroon via-maroon-light to-turmeric p-4 text-center">
          <span className={`font-display text-lg font-bold text-white drop-shadow ${img === undefined ? 'animate-pulse' : ''}`}>{alt}</span>
        </div>
      )}
    </div>
  );
}
