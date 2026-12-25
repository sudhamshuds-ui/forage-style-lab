import { EASE, gsap, prefersReducedMotion, shakeNo } from '../motion';
import { cleanName, cleanNickname, goodNickname, NICKNAME_MAX, type KeptDish, type Shelf } from './keep';
import type { NotShared } from './shared';
import type { Community } from './community';
import { createNameField } from './nameField';
import { shortLine } from './shortLine';

/**
 * The dish's own words and buttons, centred under its painting (the user, 2026-12-24, picked "Centre
 * stage" in the Paper file "Forage", then its variation with sharing):
 *
 *   its name: press it to call it something else
 *   one line of what it is
 *   [Save recipe] [Cook it differently] (share). Saved, it is straight back to the table (the user, 2026-12-25).
 *   One that was kept before: [See My dishes] [Cook something new]
 *   Share is one round button: pressed in, a line for your nickname comes up and Save says Share
 *
 * This file is only the words: main.ts paints the dish, keep.ts remembers it.
 */
export type ServedDish = Omit<KeptDish, 'id' | 'at' | 'sharedAs' | 'shareId'>;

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

/** (Phosphor Icons, MIT.) */
const PEOPLE = `<svg viewBox="0 0 256 256" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M244.8,150.4a8,8,0,0,1-11.2-1.6A51.6,51.6,0,0,0,192,128a8,8,0,0,1-7.37-4.89,8,8,0,0,1,0-6.22A8,8,0,0,1,192,112a24,24,0,1,0-23.24-30,8,8,0,1,1-15.5-4A40,40,0,1,1,219,117.51a67.94,67.94,0,0,1,27.43,21.68A8,8,0,0,1,244.8,150.4ZM190.92,212a8,8,0,1,1-13.84,8,57,57,0,0,0-98.16,0,8,8,0,1,1-13.84-8,72.06,72.06,0,0,1,33.74-29.92,48,48,0,1,1,58.36,0A72.06,72.06,0,0,1,190.92,212ZM128,176a32,32,0,1,0-32-32A32,32,0,0,0,128,176ZM72,120a8,8,0,0,0-8-8A24,24,0,1,1,87.24,82a8,8,0,1,0,15.5-4A40,40,0,1,0,37,117.51,67.94,67.94,0,0,0,9.6,139.19a8,8,0,1,0,12.8,9.61A51.6,51.6,0,0,1,64,128,8,8,0,0,0,72,120Z"/></svg>`;
const TICK = `<svg class="tick" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;

export function mountDishScreen(
  root: HTMLElement,
  options: {
    shelf: Shelf;
    /** Share a dish with everybody (community.ts). */
    share: Community['share'];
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
      <button type="button" class="soft share-button" role="switch" aria-checked="false" aria-label="Share with the community">${PEOPLE}</button>
    </div>
    <label class="dish-share">Share as <span class="nickname"><span class="nickname-size" aria-hidden="true"></span><input type="text" maxlength="${NICKNAME_MAX}" aria-label="Your nickname" placeholder="nickname" autocomplete="nickname" autocapitalize="off" spellcheck="false" enterkeyhint="done" /></span></label>
    <p class="dish-note" role="status"></p>`;
  const $ = <T extends HTMLElement>(q: string) => root.querySelector(q) as T;
  const name = createNameField({ id: 'dish-name', onName: () => settle() });
  root.prepend(name.element);
  const text = $('.dish-text'), buttons = $('.dish-buttons'), main = $<HTMLButtonElement>('.go'), other = $<HTMLButtonElement>('.soft');
  const share = $('.dish-share'), toggle = $<HTMLButtonElement>('.share-button'), nickname = $<HTMLInputElement>('.nickname input'), size = $('.nickname-size'), note = $('.dish-note');

  /** In steps (kitchen.css): smaller letters and less air, and only at the very last a shorter text. */
  function settle(): void {
    for (let step = 0; step <= 3; step++) {
      if (step) root.dataset.tight = String(step);
      else delete root.dataset.tight;
      const end = Math.max(...[buttons, share, note].map((part) => part.offsetTop + part.offsetHeight));
      if (end <= Math.min(root.clientHeight, window.innerHeight - 24) + 1) break;
    }
  }
  document.fonts?.addEventListener('loadingdone', settle);

  let dish: ServedDish | null = null;
  let kept: KeptDish | null = null;
  let sharing = false;

  /* ---------- Sharing ---------- */

  /** Its box is as wide as the nickname. */
  const fit = () => void (size.textContent = nickname.value || nickname.placeholder);
  function setSharing(on: boolean, focus = false): void {
    sharing = on;
    toggle.setAttribute('aria-checked', String(on));
    share.hidden = !on;
    main.textContent = kept ? 'See My dishes' : on ? 'Share recipe' : 'Save recipe';
    fit();
    settle();
    // (A nickname is asked for once; after that it is remembered, and still there to change.)
    if (on && focus && !goodNickname(nickname.value)) nickname.focus();
  }
  toggle.addEventListener('click', () => ((note.textContent = ''), setSharing(!sharing, true)));
  nickname.addEventListener('input', fit);
  nickname.addEventListener('blur', () => ((nickname.value = cleanNickname(nickname.value)), fit()));
  nickname.addEventListener('keydown', (event) => event.key === 'Enter' && (event.preventDefault(), main.click()));

  /* ---------- Keeping it ---------- */

  function draw(): void {
    other.textContent = kept ? 'Cook something new' : 'Cook it differently';
    toggle.hidden = !!kept;
    setSharing(false);
    if (kept) name.set(kept.name, kept.title, true);
    note.innerHTML = '';
    if (!kept) return;
    const words = !shelf.remembers ? 'Saved for now, but this browser will not remember it' : kept.sharedAs ? `Saved, and shared as ${kept.sharedAs}` : 'Saved to My dishes';
    note.innerHTML = TICK;
    note.append(words);
  }
  /** What to do when a dish could not be shared. (It is not saved either: you are still here to choose.) */
  const NOT: Record<NotShared, string> = {
    words: 'Try another name or nickname',
    limit: 'Enough sharing for today, but you can still save it',
    away: 'Could not reach the community. Try again, or just save it',
  };
  /** Waiting for an answer: nothing else can be pressed meanwhile. */
  function wait(on: boolean): void {
    root.toggleAttribute('data-waiting', on);
    for (const button of [main, other, toggle]) button.disabled = on;
    // (As wide as it was: a shorter word does not move the others.)
    main.style.minWidth = on ? `${main.offsetWidth}px` : '';
    if (on) main.textContent = 'Sharing';
  }
  main.addEventListener('click', async () => {
    if (!dish) return;
    if (kept) return options.onSeeDishes();
    name.done();
    let shareId: string | undefined;
    const sharedAs = sharing ? cleanNickname(nickname.value) : undefined;
    if (sharedAs !== undefined) {
      if (!goodNickname(sharedAs)) {
        nickname.focus();
        shakeNo(share);
        return;
      }
      shelf.nickname = sharedAs;
      nickname.blur();
      note.textContent = '';
      const asked = dish;
      const called = cleanName(name.value) || dish.title;
      wait(true);
      const said = await options.share({ ...dish, name: called }, sharedAs);
      wait(false);
      main.textContent = 'Share recipe';
      if ('not' in said) {
        if (dish !== asked) return;
        note.textContent = NOT[said.not];
        settle();
        return;
      }
      // (Another dish is here by now: this one is kept all the same, it is out there.)
      if (dish !== asked) return void shelf.keep({ ...asked, name: called, sharedAs, shareId: said.id || undefined });
      shareId = said.id || undefined;
    }
    kept = shelf.keep({ ...dish, name: name.value, sharedAs, shareId });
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
