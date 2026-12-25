import { EASE, gsap, prefersReducedMotion, shakeNo } from '../motion';
import { cleanNickname, goodNickname, NICKNAME_MAX, type KeptDish, type Shelf } from './keep';
import { createNameField } from './nameField';
import { shortLine } from './shortLine';

/**
 * The dish's own words and buttons, centred under its painting (the user, 2026-12-24, picked "Centre
 * stage" in the Paper file "Forage", then its variation with sharing):
 *
 *   its name, and a pencil to call it something else
 *   one line of what it is
 *   [Save to My dishes] [Cook it differently]. Saved, it is straight back to the table (the user, 2026-12-25).
 *   One that was kept before: [See My dishes] [Cook something new]
 *   a switch to share it with the community, under a nickname
 *
 * This file is only the words: main.ts paints the dish, keep.ts remembers it.
 */
export type ServedDish = Omit<KeptDish, 'id' | 'at' | 'sharedAs'>;

export interface DishScreen {
  /** The dish that has just been painted in. */
  show(dish: ServedDish): void;
  /** Its place under the painting is known, or changed: a long name or text draws in a little until it all fits. */
  settle(): void;
  /** It is leaving: stop typing. */
  hide(): void;
  /** A quiet line under the buttons (a cook that failed). */
  say(text: string): void;
}

const TICK = `<svg class="tick" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;

export function mountDishScreen(
  root: HTMLElement,
  options: {
    shelf: Shelf;
    /** False until sharing reaches anybody (community.ts): the switch is left out. */
    sharing: boolean;
    onDifferent: () => void;
    /** It has been kept. */
    onSaved: (dish: KeptDish) => void;
    onSeeDishes: () => void;
    onNew: () => void;
  },
): DishScreen {
  const { shelf } = options;
  root.innerHTML = `
    <p class="dish-text" id="dish-text"></p>
    <div class="dish-buttons">
      <button type="button" class="go" id="btn-save"></button>
      <button type="button" class="soft" id="btn-other"></button>
    </div>
    <div class="dish-share">
      <button type="button" class="toggle" role="switch" aria-checked="false" aria-labelledby="share-words"><span></span></button>
      <span id="share-words">Share <span class="share-with">with the community</span></span>
      <span class="share-as">as <span class="nickname"><span class="nickname-size" aria-hidden="true"></span><input type="text" maxlength="${NICKNAME_MAX}" aria-label="Your nickname" placeholder="nickname" autocomplete="nickname" autocapitalize="off" spellcheck="false" enterkeyhint="done" /></span></span>
    </div>
    <p class="dish-note" role="status"></p>`;
  const $ = <T extends HTMLElement>(q: string) => root.querySelector(q) as T;
  const name = createNameField({ id: 'dish-name', onName: () => settle() });
  root.prepend(name.element);
  const text = $('.dish-text'), buttons = $('.dish-buttons'), main = $<HTMLButtonElement>('.go'), other = $<HTMLButtonElement>('.soft');
  const share = $('.dish-share'), toggle = $<HTMLButtonElement>('.toggle'), nickname = $<HTMLInputElement>('.nickname input'), size = $('.nickname-size'), note = $('.dish-note');

  /** In steps (kitchen.css): smaller letters and less air, and only at the very last a shorter text. */
  function settle(): void {
    for (let step = 0; step <= 3; step++) {
      if (step) root.dataset.tight = String(step);
      else delete root.dataset.tight;
      const last = note.textContent ? note : buttons;
      if (last.offsetTop + last.offsetHeight <= Math.min(root.clientHeight, window.innerHeight - 24) + 1) break;
    }
    name.follow();
  }
  document.fonts?.addEventListener('loadingdone', settle);

  let dish: ServedDish | null = null;
  let kept: KeptDish | null = null;
  let sharing = false;

  /* ---------- Sharing ---------- */

  /** Its box is as wide as the nickname; if the line gets too long for the screen, the middle words step out. */
  const fit = () => {
    size.textContent = nickname.value || nickname.placeholder;
    delete share.dataset.short;
    if (share.scrollWidth > root.clientWidth + 1) share.dataset.short = '';
  };
  function setSharing(on: boolean, focus = false): void {
    sharing = on;
    toggle.setAttribute('aria-checked', String(on));
    share.toggleAttribute('data-on', on);
    fit();
    // (A nickname is asked for once; after that it is remembered, and still there to change.)
    if (on && focus && !goodNickname(nickname.value)) nickname.focus();
  }
  toggle.addEventListener('click', () => setSharing(!sharing, true));
  $('#share-words').addEventListener('click', () => setSharing(!sharing, true));
  nickname.addEventListener('input', fit);
  nickname.addEventListener('blur', () => ((nickname.value = cleanNickname(nickname.value)), fit()));
  nickname.addEventListener('keydown', (event) => event.key === 'Enter' && (event.preventDefault(), main.click()));

  /* ---------- Keeping it ---------- */

  function draw(): void {
    main.textContent = kept ? 'See My dishes' : 'Save to My dishes';
    other.textContent = kept ? 'Cook something new' : 'Cook it differently';
    if (kept) name.set(kept.name, kept.title, true);
    share.hidden = !options.sharing || !!kept;
    note.innerHTML = '';
    if (!kept) return;
    const words = !shelf.remembers ? 'Saved for now, but this browser will not remember it' : kept.sharedAs ? `Saved, and shared as ${kept.sharedAs}` : 'Saved to My dishes';
    note.innerHTML = TICK;
    note.append(words);
  }
  main.addEventListener('click', () => {
    if (!dish) return;
    if (kept) return options.onSeeDishes();
    name.done();
    if (options.sharing && sharing) {
      if (!goodNickname(nickname.value)) {
        nickname.focus();
        shakeNo(share);
        return;
      }
      shelf.nickname = nickname.value;
    }
    kept = shelf.keep({ ...dish, name: name.value, sharedAs: options.sharing && sharing ? shelf.nickname : undefined });
    if (shelf.remembers) return options.onSaved(kept);
    // (This browser will not remember it: that is said here, before anybody leaves. The two buttons and the line
    // under them turn into the next two, a short dissolve in place.)
    if (prefersReducedMotion()) return draw();
    gsap.killTweensOf([buttons, share, note]);
    gsap
      .timeline()
      .to([buttons, share], { opacity: 0, duration: 0.12, ease: EASE.fade })
      .call(draw)
      .fromTo(buttons, { opacity: 0, scale: 0.98 }, { opacity: 1, scale: 1, duration: 0.24, ease: EASE.out, clearProps: 'opacity,transform' })
      .fromTo(note, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.28, ease: EASE.out, clearProps: 'opacity,transform' }, '<0.05')
      .set(share, { clearProps: 'opacity' });
  });
  other.addEventListener('click', () => {
    name.done();
    if (kept) options.onNew();
    else options.onDifferent();
  });

  return {
    show(next) {
      dish = next;
      kept = shelf.find(next) ?? null;
      text.textContent = shortLine(next.description);
      nickname.value = shelf.nickname;
      fit();
      setSharing(false);
      gsap.killTweensOf([buttons, share, note]);
      gsap.set([buttons, share, note], { clearProps: 'opacity,transform' });
      // (Kept before: it comes back under the name you gave it.)
      name.set(kept?.name ?? (next.name || next.title), next.title, !!kept);
      draw();
    },
    settle,
    hide: () => name.done(),
    say(words) {
      note.textContent = words;
    },
  };
}
