import { EASE, gsap, prefersReducedMotion } from '../../motion';
import { ingredientIcon, ingredientName } from '../../ingredients/icons';
import { createNameField } from '../nameField';
import { shortLine } from '../shortLine';
import type { RoomDish } from './places';

/**
 * Everything written in the endless room (looks in room.css). The room itself is room.ts; this file only
 * knows what to say and where the words end, so the dish and its recipe can be set as one group.
 *
 *   top left    the way out: back to the table, or, from a recipe, back to the dishes
 *   top right   My dishes | Community
 *   beside      My dishes: an arrow either side of the pair for the next dish (on a phone both under the words)
 *   below       before your first dish: what goes on the empty plate
 *   beside      the recipe of the dish you are locked on to (under it, on a phone): its name, a line about it, who
 *               cooked it and with what, and nothing else (the user's own frame in Paper, 2026-12-25). Press the name
 *               of one of yours to change it, or to remove the dish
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
    <div class="room-switch" role="group" aria-label="Whose dishes"><button type="button" data-mode="mine">My dishes</button><button type="button" data-mode="all">Community</button><div class="room-switch-on" aria-hidden="true"><div><span>My dishes</span><span>Community</span></div></div></div>
    <div class="room-label"><h2>Your first dish goes here</h2><p>Cook something you like, then save it</p><button type="button">Cook something</button></div>
    <article class="recipe" inert>
      <p class="recipe-made"></p>
      <div class="recipe-by"><p></p><ul class="recipe-from" aria-label="Made with"></ul><button type="button" class="recipe-remove">Remove</button></div>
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
  const by = $('.recipe-by p'), made = $('.recipe-made'), from = $('.recipe-from');
  const remove = $('.recipe-remove'), hint = $('.room-hint');

  $('.room-back').addEventListener('click', on.close);
  $('.room-out').addEventListener('click', on.out);
  remove.addEventListener('click', () => {
    // (What was being written goes with it.)
    name.done(false);
    on.remove();
  });
  // (It is only there while the name is being changed: pressing it does not end that first.)
  for (const press of ['pointerdown', 'mousedown']) remove.addEventListener(press, (event) => event.preventDefault());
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
    const ghost = recipe.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    recipe.after(ghost);
    gsap.to(ghost, { opacity: 0, duration: 0.14, ease: EASE.out, onComplete: () => ghost.remove() });
  }

  let telling = false;
  let tale: gsap.core.Tween | null = null;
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
      if (!telling && 'on' in recipe.dataset) {
        tale?.kill();
        gsap.set(recipe, { clearProps: 'opacity' });
        leaveBehind();
        gsap.set([...recipe.children], { clearProps: 'opacity,visibility,transform' });
        delete recipe.dataset.on;
      }
      name.set(dish.name, dish.title || dish.name, !yours);
      by.textContent = dish.by;
      made.textContent = shortLine(description);
      made.hidden = !description;
      from.replaceChildren(...dish.table.map((id) => item(picture(id))));
      remove.hidden = !yours;
    },
    tell() {
      if (telling) return;
      telling = true;
      recipe.inert = false;
      recipe.dataset.on = '';
      tale?.kill();
      const next = [...recipe.children].filter((line) => !(line as HTMLElement).hidden);
      gsap.set([recipe, ...recipe.children], { clearProps: 'opacity,visibility,transform' });
      // (With less motion asked for they only fade, together.)
      tale = calm()
        ? gsap.fromTo(next, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24, ease: EASE.fade, clearProps: 'opacity,visibility' })
        : gsap.fromTo(next, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.36, ease: EASE.out, stagger: 0.04, clearProps: 'opacity,visibility,transform' });
    },
    hush() {
      if (!telling) return;
      telling = false;
      name.done();
      recipe.inert = true;
      tale?.kill();
      const gone = () => void (telling || delete recipe.dataset.on);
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
      const reach = (node: Node) => {
        range.selectNodeContents(node);
        for (const box of range.getClientRects()) end = Math.max(end, box.right);
      };
      reach(name.element.querySelector('h2 button')!);
      for (const line of [by, made]) reach(line);
      // (To the end of the icons' tag, not of the last icon in it.)
      end = Math.max(end, from.getBoundingClientRect().right);
      return end - left;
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
