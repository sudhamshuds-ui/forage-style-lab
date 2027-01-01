/** A picture of each ingredient alone on its table (scripts/kitchen-stills.mjs), by its id. */
const FILES = import.meta.glob('./stills/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
export const STILLS: Record<string, string> = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.slice('./stills/'.length, -'.webp'.length), url]));
