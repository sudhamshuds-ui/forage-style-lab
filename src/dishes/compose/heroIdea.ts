import type { DishIdea } from '../catalog';
import type { HeroId } from './layouts';
import { SUBTLE, specOf, heroSweet, pickHero, sidePile, slotPart, type HeroPick, type HeroSpec } from './heroes';
import { NOUN, TITLE_MAX, namedIn, piecePhrase } from './pick';
import { readPart } from './layout';

/** A hero as a dish idea: its words, its parts, and what the checks read. No 3D here. */

type Words = Pick<HeroSpec, 'name' | 'short' | 'say' | 'slots' | 'into' | 'carrier' | 'holds'> & { sweet: boolean };
/** The hero's name and sentence for what is in it. */
function wordsFor(hero: HeroSpec, pick: HeroPick, table: string[]): Words {
  const other = Object.entries(hero.as ?? {}).find(([what]) => what.split(' ').some((w) => !!pick.fills[w]?.length || table.includes(w)));
  return { ...hero, ...(other ? { short: undefined, ...other[1] } : {}), sweet: heroSweet(hero, pick.fills) };
}

const listOf = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const noun = (id: string) => (id === 'onion' ? 'onion' : NOUN[id] ?? id);

/** The parts a hero is dressed with, slot by slot (a tint and a bed of rice have none). */
export function heroParts(pick: HeroPick): { slot: string; id: string; part?: string }[] {
  const hero = specOf(pick);
  return hero.slots.flatMap((slot) => (pick.fills[slot.name] ?? []).map((id) => ({ slot: slot.name, id, part: slotPart(slot, id) })));
}

/**
 * The name: every table ingredient, then the dish ("Steak, cheese and onion burger"), in one line of
 * 32 characters and five words. Three long names do not fit: then the stars lead, and the caption
 * (which always names them all) has the rest.
 */
function heroTitle(hero: Words, pick: HeroPick, table: string[]): string {
  // (Bread that is only the shell is the burger's bun, the taco's shell: the caption says so.)
  const inside = [...new Set([...Object.values(pick.fills).flat(), ...pick.sides, ...pick.tints.filter((id) => id !== 'baguette')])].filter((id) => table.includes(id));
  // What the name already says is not said twice ("Onion rings", "Caramel apple").
  const said = (id: string) => hero.name.toLowerCase().includes(noun(id).replace(/y$/, 'i')) || hero.name.toLowerCase().includes(noun(id));
  const late = (id: string) => SUBTLE.includes(id) || id === 'rice';
  const names = [...inside.filter((id) => !late(id)), ...inside.filter(late)].filter((id) => !said(id)).map(noun);
  const fits = (t: string) => t.length <= TITLE_MAX && t.split(/\s+/).length <= 5;
  const short = hero.short ?? hero.name.split(' ').slice(-1)[0];
  const stars = inside.filter((id) => !said(id) && !SUBTLE.includes(id) && id !== 'baguette').map(noun);
  const tries = [
    `${listOf(names)} ${hero.name}`,
    `${listOf(names)} ${short}`,
    `${names.join(', ')} ${hero.name}`,
    `${names.join(', ')} ${short}`,
    `${listOf(stars)} ${hero.name}`,
    `${listOf(stars)} ${short}`,
    `${listOf(stars.slice(0, 2))} ${hero.name}`,
    `${listOf(stars.slice(0, 2))} ${short}`,
    `${stars[0] ?? ''} ${hero.name}`,
  ].map((t) => cap(t.trim()));
  // (A meat, a fish or an egg on the table is always in the name.)
  const proteins = table.filter((id) => ['steak', 'salmon', 'chicken', 'eggs'].includes(id)).slice(0, 2);
  const names1 = (t: string) => proteins.every((id) => namedIn(t.toLowerCase(), id));
  return tries.find((t) => fits(t) && names1(t)) ?? [`${listOf(proteins.filter((id) => !said(id)).map(noun))} ${hero.name}`, `${listOf(proteins.map(noun))} ${short}`].map((t) => cap(t.trim())).find(fits) ?? tries.find(fits) ?? cap(hero.name);
}

/** How a tint reads: melted in, stirred in, never a piece. */
const TINTED: Record<string, [string, string]> = {
  butter: ['melted butter', 'browned butter'],
  milk: ['a creamy milk sauce', 'sweet milk cream'],
  garlic: ['a little garlic', 'a little garlic'],
  eggs: ['an egg glaze', 'a rich egg batter'],
  baguette: ['the bread it is made with', 'sweet bread crumbs'],
  cheese: ['melted cheese', 'a sweet cheese cream'],
  rice: ['rice', 'sweet rice'],
  sauce: ['a chili glaze', 'a chili caramel'],
};

function heroCaption(hero: Words, pick: HeroPick): string {
  const phrases: string[] = [];
  const named = new Set<string>();
  for (const { slot, id, part } of heroParts(pick)) {
    if (named.has(id)) continue;
    const spec = hero.slots.find((s) => s.name === slot)!;
    if (spec.sweet?.[id]) phrases.push(spec.sweet[id]);
    else if (spec.words?.[id]) phrases.push(spec.words[id]);
    else if (part) {
      const { ingredient, form } = readPart(part);
      phrases.push(ingredient === id ? piecePhrase({ id, form, count: form === 'steak' || form === 'fillet' || form === 'egg' ? 1 : 3 }) : id === 'milk' ? (ingredient === 'quenelle' ? 'scoops of sweet milk ice cream' : 'whipped milk cream') : TINTED[id]?.[hero.sweet ? 1 : 0] ?? noun(id));
    } else if (spec.fill === 'rice') phrases.push('fluffy rice');
    else phrases.push(TINTED[id]?.[hero.sweet ? 1 : 0] ?? `${noun(id)} ${hero.sweet ? 'glaze' : 'sauce'}`);
    named.add(id);
  }
  // What the shell itself is made of is said apart ("Butter and egg go into the batter.").
  for (const id of pick.tints) {
    const held = hero.holds?.[id];
    if (typeof held === 'string' && !named.has(id)) phrases.push(held), named.add(id);
  }
  const baked = pick.tints.filter((id) => !named.has(id) && (hero.sweet || id === 'baguette' || hero.carrier?.split(' ').includes(id)));
  for (const id of pick.tints) if (!named.has(id) && !baked.includes(id)) phrases.push(TINTED[id]?.[0] ?? noun(id));
  const made = baked.length ? ` ${cap(listOf(baked.map(noun)))} ${baked.length > 1 ? 'go' : 'goes'} into ${hero.into ?? (hero.sweet ? 'the batter' : 'its crust')}.` : '';
  const main = phrases.length ? hero.say.replace('{}', listOf(phrases)) : hero.say.replace(/,? (with|under|over|and) \{\}/, '').replace('{}', 'nothing but itself');
  // (Several piles are said together, and what the dish is already said to have, in the same words, is not said again.)
  const heaps = pick.sides.flatMap((id) => {
    const pile = sidePile(id);
    const said = pile && piecePhrase({ id, form: readPart(pile.part).form, count: 3 });
    return !pile || phrases.includes(said!) ? [] : [`${said}${pile.honey ? ' with honey' : ''}`];
  });
  const side = [
    ...(heaps.length ? [`${heaps.length > 1 ? 'small piles' : 'a small pile'} of ${listOf(heaps)} on the side`] : []),
    ...pick.sides.filter((id) => !sidePile(id)).map((id) => `a squeeze of ${noun(id)} over it`),
  ];
  return side.length ? `${main.replace(/\.$/, '')}, ${listOf(side)}.${made}` : main + made;
}

/** The dish a table makes as this hero. */
export function heroIdea(id: HeroId, table: string[], course: DishIdea['course'], taste: string, seed: number, world?: { id: string; name: string; cuisine: string; region: string }, step = 0): DishIdea {
  const pick = pickHero(id, table, course, taste, step);
  const hero = specOf(pick);
  const parts = heroParts(pick).filter((p) => p.part);
  const words = wordsFor(hero, pick, table);
  const description = heroCaption(words, pick);
  const sides = pick.sides.flatMap((s) => sidePile(s)?.part ?? []);
  const heroes = [...table, ...table, ...table].slice(0, 3) as [string, string, string];
  const inShell = [...new Set([...pick.tints, ...pick.sides.filter((id) => !sidePile(id)), ...heroParts(pick).filter((p) => !p.part || p.part.split(':')[0] !== p.id).map((p) => p.id)])];
  return {
    id: `gen-${table.slice().sort().join('-')}-${seed.toString(36)}-${id}`,
    title: world ? world.name : heroTitle(words, pick, table),
    heroes,
    course,
    description: world ? `${description.replace(/\.$/, '')}, the ${world.cuisine} way.` : description,
    ware: hero.ware === 'own' ? 'bowl' : hero.ware,
    base: `hero:${id}`,
    big: parts[0]?.part ?? `${table[0]}:puree`,
    medium: parts.slice(1).map((p) => p.part!),
    small: sides.map((part) => `${part}*1`),
    layout: `hero-${id}`,
    seed,
    archetype: `hero-${id}`,
    components: [],
    table,
    blended: inShell,
    sweet: words.sweet,
    construction: { kind: 'hero', base: `a ${hero.name} shell`, hero: parts[0]?.part ?? hero.name, binder: 'its filling', finish: words.sweet ? '' : 'herbs' },
    world: world ? { id: world.id, cuisine: world.cuisine, region: world.region } : undefined,
    hero: pick,
  };
}
