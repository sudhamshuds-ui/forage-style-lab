import { findIngredient } from './registry';

/**
 * Each ingredient's small icon: its own painting in the game, cut out and posed with one clear hero, so
 * it reads at the size of a word (the user, 2026-12-25). They are made by prototypes/icons.html (the poses
 * are in src/prototypes/icons/poses.json) and trimmed by scripts/finish-icons.py.
 *
 * (Files of their own, read when a recipe first shows them, not part of what every page starts with.)
 */
const ICONS = import.meta.glob('./icons/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
export const ingredientIcon = (id: string): string => ICONS[`./icons/${id}.webp`] ?? '';
/** Its name as the pantry says it ("Red onion"). */
export const ingredientName = (id: string): string => findIngredient(id)?.spec.name ?? id;
