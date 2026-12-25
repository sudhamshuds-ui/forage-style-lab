import { EASE, gsap, prefersReducedMotion } from '../../motion';
import { ingredientIcon, ingredientName } from '../../ingredients/icons';
import { createNameField } from '../nameField';
import { orderLine, orderTags } from '../order';
import type { RoomDish } from './places';
import { clamp } from './spring';

/**
 * Everything written in the endless room (looks in room.css). The room itself is room.ts; this file only
 * knows what to say and where the words end, so the dish and its recipe can be set as one group.
 *
 *   top left    the way out: back to the table, or, from a recipe, back to the dishes
 *   top right   My dishes | Community
 *   below       My dishes: the dish's name between two arrows. Press the name for its recipe
 *   beside      the recipe of the dish you are locked on to (under it, on a phone)
 *   hint        one quiet pill along the bottom; after Remove it offers Undo
 */
export type RoomMode = 'mine' | 'all';

export interface RoomWords {
  element: HTMLElement;
  /** The canvas goes in here. */
  view: HTMLElement;
  names: HTMLElement;
  recipe: HTMLElement;
  /** My dishes: this dish's name and its order, between the arrows. `ends`: which arrows lead nowhere. */
  say(dish: RoomDish, ends: { before: boolean; after: boolean }): void;
  /** Write a dish's recipe, unseen, so it can be measured. `yours`: it can be renamed and removed. */
  write(dish: RoomDish, description: string, yours: boolean): void;
  /** Let it be seen: the name first, the rest one after another. */
  tell(): void;
  hush(): void;
  readonly telling: boolean;
  /** How wide the words really are: to the end of the longest line you can see, not of the box they sit in. */
  width(): number;
  /** The tags keep to one line: a long one makes them all a touch smaller on a phone. */
  oneLine(space: number): void;
  hint(text: string, action?: { label: string; run: () => void }): void;
  noHint(): void;
}

const chevron = (d: string, size: number) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = 'm15 5-7 7 7 7';
const RIGHT = 'm9 5 7 7-7 7';

export function createWords(on: {
  close: () => void;
  out: () => void;
  mode: (mode: RoomMode) => void;
  step: (by: number) => void;
  open: () => void;
  cook: () => void;
  rename: (name: string) => void;
  remove: () => void;
}): RoomWords {
  const element = document.createElement('section');
  element.className = 'room';
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-modal', 'true');
  element.setAttribute('aria-label', 'My dishes');
  element.tabIndex = -1;
  element.hidden = true;
  element.innerHTML = `
    <div class="room-view"></div>
    <div class="room-names"></div>
    <button type="button" class="room-pill room-back" aria-label="Back to the table">${chevron(LEFT, 18)}<span>Back to the table</span></button>
    <button type="button" class="room-pill room-out">${chevron(LEFT, 18)}<span></span></button>
    <div class="room-switch" role="group" aria-label="Whose dishes"><button type="button" data-mode="mine">My dishes</button><button type="button" data-mode="all">Community</button></div>
    <div class="room-label">
      <button type="button" class="room-arrow" data-by="-1" aria-label="Previous dish">${chevron(LEFT, 20)}</button>
      <button type="button" class="room-name" aria-live="polite"><strong></strong><span></span></button>
      <button type="button" class="room-arrow" data-by="1" aria-label="Next dish">${chevron(RIGHT, 20)}</button>
    </div>
    <article class="recipe" inert>
      <p class="recipe-by"></p>
      <p class="recipe-made"></p>
      <div class="recipe-tags"><ul class="recipe-facts" aria-label="What it is"></ul><ul class="recipe-from" aria-label="Made with"></ul></div>
      <div class="recipe-buttons"><button type="button" class="recipe-cook">Cook this</button><button type="button" class="recipe-remove">Remove</button></div>
    </article>
    <p class="room-hint" role="status" data-gone></p>`;
  const $ = <T extends HTMLElement>(q: string) => element.querySelector(q) as T;
  const calm = prefersReducedMotion;
  const recipe = $('.recipe');
  const name = createNameField({ onName: on.rename });
  recipe.prepend(name.element);
  const label = $<HTMLButtonElement>('.room-name');
  const [before, after] = element.querySelectorAll<HTMLButtonElement>('.room-arrow');
  const by = $('.recipe-by'), made = $('.recipe-made'), tags = $('.recipe-tags'), facts = $('.recipe-facts'), from = $('.recipe-from');
  const buttons = $('.recipe-buttons'), remove = $('.recipe-remove'), hint = $('.room-hint');

  $('.room-back').addEventListener('click', on.close);
  $('.room-out').addEventListener('click', on.out);
  $('.recipe-cook').addEventListener('click', on.cook);
  remove.addEventListener('click', on.remove);
  label.addEventListener('click', on.open);
  for (const arrow of [before, after]) arrow.addEventListener('click', () => on.step(Number(arrow.dataset.by)));
  for (const side of element.querySelectorAll<HTMLButtonElement>('.room-switch button')) side.addEventListener('click', () => on.mode(side.dataset.mode as RoomMode));

  /* ---------- The name between the arrows ---------- */

  let said = '';
  let saying: gsap.core.Timeline | null = null;
  function say(dish: RoomDish, ends: { before: boolean; after: boolean }): void {
    before.disabled = ends.before;
    after.disabled = ends.after;
    // (One dish, or none: there is nowhere to go, so no arrows at all.)
    label.parentElement!.toggleAttribute('data-alone', ends.before && ends.after);
    const next = `${dish.key}|${dish.name}`;
    if (next === said) return;
    const put = () => {
      label.querySelector('strong')!.textContent = dish.empty ? 'Your first dish goes here' : dish.name;
      label.querySelector('span')!.textContent = dish.empty ? 'Cook something you like, then save it' : orderLine(dish.choices);
      label.disabled = !!dish.empty;
      if (dish.empty) label.removeAttribute('aria-label');
      else label.setAttribute('aria-label', `${dish.name}. ${orderLine(dish.choices)}. See its recipe`);
    };
    const first = !said;
    said = next;
    saying?.kill();
    gsap.set(label, { clearProps: 'opacity,transform' });
    if (first || calm()) return put();
    saying = gsap
      .timeline()
      .to(label, { opacity: 0, y: -3, duration: 0.12, ease: EASE.out })
      .call(put)
      .fromTo(label, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: 0.24, ease: EASE.out, clearProps: 'opacity,transform' });
  }

  /* ---------- The recipe ---------- */

  const item = (...what: (Node | string)[]) => {
    const li = document.createElement('li');
    li.append(...what);
    return li;
  };
  /** An ingredient's icon; its name is only there for a screen reader (the user, 2026-12-25: "dont name them"). */
  const picture = (id: string) => {
    const img = document.createElement('img');
    Object.assign(img, { src: ingredientIcon(id), alt: ingredientName(id), draggable: false });
    return img;
  };

  let telling = false;
  let tale: gsap.core.Tween | null = null;
  return {
    element,
    view: $('.room-view'),
    names: $('.room-names'),
    recipe,
    say,
    write(dish, description, yours) {
      // (The last one may still be fading: it is gone at once, never seen with new words in it.)
      if (!telling) (tale?.kill(), delete recipe.dataset.on);
      name.set(dish.name, dish.title || dish.name, !yours);
      by.textContent = dish.by;
      made.textContent = description;
      made.hidden = !description;
      facts.replaceChildren(...orderTags(dish.choices).map((tag) => item(tag)));
      from.replaceChildren(...dish.table.map((id) => item(picture(id))));
      remove.hidden = !yours;
    },
    tell() {
      if (telling) return;
      telling = true;
      recipe.inert = false;
      recipe.dataset.on = '';
      tale?.kill();
      const lines = [...recipe.children].filter((line) => !(line as HTMLElement).hidden);
      gsap.set([recipe, ...recipe.children], { clearProps: 'opacity,transform' });
      if (!calm()) tale = gsap.fromTo(lines, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE.out, stagger: 0.055, clearProps: 'opacity,transform' });
    },
    hush() {
      if (!telling) return;
      telling = false;
      name.done();
      recipe.inert = true;
      tale?.kill();
      const gone = () => void (telling || delete recipe.dataset.on);
      if (calm()) return gone();
      // (Leaving is quick, and all together.)
      tale = gsap.to(recipe, { opacity: 0, duration: 0.14, ease: EASE.out, onComplete: gone });
    },
    get telling() {
      return telling;
    },
    width() {
      const range = document.createRange();
      const left = recipe.getBoundingClientRect().left;
      let end = left;
      const reach = (node: Node, more = 0) => {
        range.selectNodeContents(node);
        for (const box of range.getClientRects()) end = Math.max(end, box.right + more);
      };
      // (The pencil after the name counts too.)
      reach(name.element.querySelector('h2')!, name.element.hasAttribute('data-fixed') ? 0 : 44);
      for (const line of [by, made, ...tags.children, buttons]) reach(line, line === from ? parseFloat(getComputedStyle(from).paddingRight) : 0);
      return end - left;
    },
    oneLine(space) {
      tags.style.setProperty('--fit', '1');
      tags.style.flexWrap = 'nowrap';
      const needs = tags.scrollWidth + 1;
      tags.style.flexWrap = '';
      tags.style.setProperty('--fit', String(clamp(space / needs, 0.84, 1)));
    },
    hint(text, action) {
      hint.replaceChildren(text);
      if (action) {
        const button = document.createElement('button');
        Object.assign(button, { type: 'button', textContent: action.label });
        button.addEventListener('click', action.run);
        hint.append(button);
      }
      delete hint.dataset.gone;
    },
    noHint: () => void (hint.dataset.gone = ''),
  };
}
