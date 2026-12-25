import { EASE, gsap, prefersReducedMotion } from '../../motion';
import { ingredientIcon, ingredientName } from '../../ingredients/icons';
import { createNameField } from '../nameField';
import { shortLine } from '../shortLine';
import { orderTags } from '../order';
import type { RoomDish } from './places';

/**
 * Everything written in the endless room (looks in room.css). The room itself is room.ts; this file only
 * knows what to say and where the words end, so the dish and its recipe can be set as one group.
 *
 *   top left    the way out: back to the table, or, from a recipe, back to the dishes
 *   top right   My dishes | Community
 *   beside      My dishes: an arrow either side of the button (or of the window) for the next dish
 *   below       before your first dish: what goes on the empty plate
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
  /** My dishes: the arrows. Are there any, and does either lead somewhere? */
  steps(any: boolean, to: { before: boolean; after: boolean }): void;
  /** How far in from the window's sides the arrows come (0: there are none). */
  reach(): number;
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
    <div class="room-switch" role="group" aria-label="Whose dishes"><button type="button" data-mode="mine">My dishes</button><button type="button" data-mode="all">Community</button><div class="room-switch-on" aria-hidden="true"><span>My dishes</span><span>Community</span></div></div>
    <div class="room-label"><h2>Your first dish goes here</h2><p>Cook something you like, then save it</p><button type="button">Cook something</button></div>
    <article class="recipe" inert>
      <div class="recipe-by"><p></p><button type="button" class="recipe-remove">Remove</button></div>
      <p class="recipe-made"></p>
      <div class="recipe-tags"><ul class="recipe-facts" aria-label="What it is"></ul><ul class="recipe-from" aria-label="Made with"></ul></div>
      <div class="recipe-buttons"><button type="button" class="recipe-cook">Cook this</button></div>
    </article>
    <button type="button" class="room-arrow" data-by="-1" aria-label="Previous dish">${chevron(LEFT, 20)}</button>
    <button type="button" class="room-arrow" data-by="1" aria-label="Next dish">${chevron(RIGHT, 20)}</button>
    <p class="room-hint" role="status" data-gone></p>`;
  const $ = <T extends HTMLElement>(q: string) => element.querySelector(q) as T;
  const calm = prefersReducedMotion;
  const recipe = $('.recipe');
  const name = createNameField({ onName: on.rename });
  recipe.prepend(name.element);
  const [before, after] = element.querySelectorAll<HTMLButtonElement>('.room-arrow');
  const by = $('.recipe-by p'), made = $('.recipe-made'), tags = $('.recipe-tags'), facts = $('.recipe-facts'), from = $('.recipe-from');
  const buttons = $('.recipe-buttons'), remove = $('.recipe-remove'), hint = $('.room-hint');

  $('.room-back').addEventListener('click', on.close);
  $('.room-out').addEventListener('click', on.out);
  $('.recipe-cook').addEventListener('click', on.cook);
  remove.addEventListener('click', on.remove);
  $('.room-label button').addEventListener('click', on.close);
  for (const arrow of [before, after]) arrow.addEventListener('click', () => on.step(Number(arrow.dataset.by)));
  for (const side of element.querySelectorAll<HTMLButtonElement>('.room-switch button')) side.addEventListener('click', () => on.mode(side.dataset.mode as RoomMode));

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

  /** The words of the dish before: a copy that only fades, so the next one's can be measured straight away. */
  function leaveBehind(): void {
    if (calm()) return;
    const ghost = recipe.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    // (The button is the same for every dish: it stays, and does not blink.)
    if (turned) (ghost.querySelector('.recipe-buttons') as HTMLElement).style.visibility = 'hidden';
    recipe.after(ghost);
    gsap.to(ghost, { opacity: 0, duration: 0.14, ease: EASE.out, onComplete: () => ghost.remove() });
  }

  let telling = false;
  /** On the way from one dish to the next, on a tall window: only the button is there. */
  let turned = false;
  let tale: gsap.core.Tween | null = null;
  /** What comes in with a dish: all of it, or all but the button that is there already. */
  const lines = () => [...recipe.children].filter((line) => !(line as HTMLElement).hidden && !(turned && line === buttons));
  return {
    element,
    view: $('.room-view'),
    names: $('.room-names'),
    recipe,
    steps(any, to) {
      element.toggleAttribute('data-steps', any);
      before.disabled = !to.before;
      after.disabled = !to.after;
    },
    reach: () => (element.hasAttribute('data-steps') ? before.offsetLeft + before.offsetWidth : 0),
    write(dish, description, yours) {
      // (The last one is still fading: its words go by themselves, never seen with new ones in them.)
      if (!telling && !turned && 'on' in recipe.dataset) {
        tale?.kill();
        gsap.set(recipe, { clearProps: 'opacity' });
        turned = element.dataset.fit === 'stacked';
        leaveBehind();
        gsap.set([...recipe.children], { clearProps: 'opacity,visibility,transform' });
        if (turned) (gsap.set(lines(), { autoAlpha: 0 }), (recipe.inert = false));
        else delete recipe.dataset.on;
      }
      name.set(dish.name, dish.title || dish.name, !yours);
      by.textContent = dish.by;
      made.textContent = shortLine(description);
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
      const next = lines();
      turned = false;
      gsap.set([recipe, ...recipe.children], { clearProps: 'opacity,visibility,transform' });
      if (!calm()) tale = gsap.fromTo(next, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.36, ease: EASE.out, stagger: 0.04, clearProps: 'opacity,visibility,transform' });
    },
    hush() {
      if (!telling && !turned) return;
      telling = turned = false;
      name.done();
      recipe.inert = true;
      tale?.kill();
      const gone = () => void (telling || turned || delete recipe.dataset.on);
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
      for (const line of [by.parentElement!, made, ...tags.children, buttons]) reach(line, line === from ? parseFloat(getComputedStyle(from).paddingRight) : 0);
      return end - left;
    },
    oneLine(space) {
      tags.style.setProperty('--fit', '1');
      delete tags.dataset.tight;
      // (Air between the tags goes before the size of their words does.)
      if (tags.scrollWidth + 1 > space) tags.dataset.tight = '';
      // (Only the words and the icons shrink, not the air around them: so it takes a second look.)
      for (let k = 0, fit = 1; k < 3 && tags.scrollWidth > space; k++) {
        fit = Math.max(0.75, (fit * space) / (tags.scrollWidth + 2));
        tags.style.setProperty('--fit', fit.toFixed(3));
      }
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
