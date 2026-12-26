import { EASE, gsap, prefersReducedMotion } from '../motion';
import { orderRows, wildBand, tasteWord, courseWord, type OrderPart } from './order';
import { createWildSlider } from './wildSlider';

/**
 * The side panel: the order, as one sentence beside the painting ("Turn spinach and lemon into a
 * savoury main, a little wild."). The underlined words are the choices: tap one to change it.
 * Under it, Cook, and Surprise me (a new table, a new list and new choices).
 *
 * One line of it leads and the rest is quieter, so the eye knows where to start (order.ts).
 *
 * It was a small form of chips and a slider until 2026-12-23 (the user chose the sentence, centred,
 * with underlines: Paper file "Forage", v1 B). The choices themselves are the same three as before,
 * kept few on purpose (the user, 2026-11-16: "less parameters"), as plain data (`CookChoices`),
 * ready to be handed to whatever makes the dish.
 */

export interface CookChoices {
  course: string;
  taste: string;
  /** 0 to 100: from a classic dish to something nobody has made before. */
  wild: number;
}

interface ChoiceGroup {
  key: 'course' | 'taste';
  label: string;
  options: string[];
}

export const GROUPS: ChoiceGroup[] = [
  { key: 'course', label: 'Course', options: ['Starter', 'Main', 'Dessert', 'Snack'] },
  { key: 'taste', label: 'Taste', options: ['Savoury', 'Sweet', 'Both'] },
];

export const DEFAULT_CHOICES: CookChoices = { course: 'Main', taste: 'Savoury', wild: 60 };

export interface CookPanel {
  choices(): CookChoices;
  /** Cook can be pressed only while something is on the table. */
  setCanCook(can: boolean): void;
  /** What is on the table now: the sentence names it. */
  setTable(names: string[]): void;
  /** While the dish is being plated (a few seconds of physics): Cook reads "Cooking" and waits. */
  setBusy(busy: boolean): void;
  /** A short line under Cook when a cook failed (never a silent click); empty clears it. */
  showError(text: string): void;
  /** Set the choices from outside (Undo; the test links: ?course=main&taste=savoury&wild=0). */
  setChoices(next: Partial<CookChoices>): void;
}

/** New choices at random, never the same course or taste twice running. */
export function randomChoices(now: CookChoices, random: () => number = Math.random): CookChoices {
  const other = (options: string[], current: string) => {
    const rest = options.filter((option) => option !== current);
    return rest[Math.floor(random() * rest.length)];
  };
  return {
    course: other(GROUPS[0].options, now.course),
    taste: other(GROUPS[1].options, now.taste),
    wild: Math.round(random() * 20) * 5,
  };
}

const LAST_KEY = 'forage:last-order';
/**
 * What the sentence says when you come in: something else every time (the user, 2026-12-26: "rn its always savoury
 * main lil wild"). Not the course, the taste or the mood it opened with last time in this browser.
 */
export function freshChoices(store: () => Pick<Storage, 'getItem' | 'setItem'>, random: () => number = Math.random): CookChoices {
  let last = DEFAULT_CHOICES;
  try {
    last = { ...DEFAULT_CHOICES, ...(JSON.parse(store().getItem(LAST_KEY) ?? 'null') as Partial<CookChoices> | null) };
  } catch {
    /* never been here, or not ours to read */
  }
  const moods = [0, 1, 2].filter((band) => band !== wildBand(Number(last.wild) || 0));
  const mood = moods[Math.floor(random() * moods.length)];
  // (Well inside its band, by fives: by the book, a little wild, unhinged.)
  const [least, most] = [[0, 25], [35, 65], [75, 100]][mood];
  const next = { ...randomChoices(last, random), wild: least + 5 * Math.floor((random() * (most - least + 5)) / 5) };
  try {
    store().setItem(LAST_KEY, JSON.stringify(next));
  } catch {
    /* fine: it is only for next time */
  }
  return next;
}

/** A serving dish: the lid and the plate are separate, so the lid can lift. */
const LID_ICON = `<svg class="lid" viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g class="lid-out" stroke="none"><circle cx="14" cy="18" r="2" fill="#f0553d"/><circle cx="14" cy="18" r="1.6" fill="#7d63ea"/><circle cx="14" cy="18" r="1.8" fill="#ffbc34"/></g>
  <g class="lid-top"><path d="M5.5 19.5a8.5 9 0 0 1 17 0z" fill="var(--lid-fill)"/><circle cx="14" cy="8.6" r="1.7"/></g>
  <path d="M3.5 23h21"/>
</svg>`;
const TICK = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;

type ChoiceKey = 'taste' | 'course' | 'wild';

export function mountCookPanel(
  root: HTMLElement,
  /** `onSheet`: on a phone the choices come up in a sheet over the painting; it opens, or it is on its way out. */
  options: { onCook: (choices: CookChoices) => void; onSurprise: () => void; onSheet?: (open: boolean) => void; first?: CookChoices },
): CookPanel {
  const choices: CookChoices = { ...(options.first ?? DEFAULT_CHOICES) };
  let names: string[] = [];

  /* ---------- The sentence ---------- */

  const order = document.createElement('p');
  order.className = 'order';
  const hint = document.createElement('p');
  hint.className = 'order-hint';
  // The three choices are buttons that stay (so focus and an open menu are never lost); the words
  // round them are written again when the table changes.
  const buttons = {} as Record<ChoiceKey, HTMLButtonElement>;
  const LABELS: Record<ChoiceKey, string> = { taste: 'Taste', course: 'Course', wild: 'How wild' };
  for (const key of ['taste', 'course', 'wild'] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'order-choice';
    button.dataset.key = key;
    button.setAttribute('aria-haspopup', key === 'wild' ? 'dialog' : 'listbox');
    button.setAttribute('aria-expanded', 'false');
    // (A click with no pointer behind it came from the keyboard: it opens at once, with no motion.)
    button.addEventListener('click', (event) => (open === key ? close() : show(key, event.detail === 0)));
    buttons[key] = button;
  }

  /** A word arriving: it rises into place out of a soft blur, like the page's title. */
  const arrive = (element: HTMLElement, delay = 0) => {
    if (prefersReducedMotion() || !ready) return;
    gsap.killTweensOf(element);
    gsap.fromTo(element, { opacity: 0, y: 5, filter: 'blur(2px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.26, delay, ease: EASE.out, clearProps: 'opacity,transform,filter' });
  };
  let ready = false;
  let wrote = '';
  const setWord = (button: HTMLButtonElement, text: string, delay: number) => {
    if (button.dataset.word === text) return;
    button.dataset.word = text;
    if (button.dataset.key === 'wild') button.dataset.band = String(wildBand(choices.wild));
    button.setAttribute('aria-label', `${LABELS[button.dataset.key as ChoiceKey]}: ${text}`);
    const word = document.createElement('span');
    word.className = 'order-word';
    // (Unhinged: its colours flow, see .order-choice[data-band='2'] in kitchen.css.)
    word.textContent = text;
    button.replaceChildren(word);
    arrive(word, delay);
  };

  function write(): void {
    const rows = orderRows(names, choices);
    order.dataset.both = String(choices.taste === 'Both');
    const table = names.join('|');
    let step = 0;
    // The words round the choices are only built again when the table changed.
    if (table !== wrote || !order.childNodes.length) {
      const before = new Set(wrote.toLowerCase().split('|'));
      const focused = document.activeElement;
      order.replaceChildren(
        ...rows.map((row) => {
          const line = document.createElement('span');
          line.className = 'order-row';
          line.dataset.size = row.size;
          line.append(
            ...row.parts.map((part: OrderPart) => {
              if (part.kind === 'choice') return buttons[part.key];
              const span = document.createElement('span');
              span.className = part.kind === 'ingredient' ? 'order-ingredient' : 'order-plain';
              span.textContent = part.text;
              if (part.kind === 'ingredient' && !before.has(part.text.toLowerCase())) arrive(span, 0.04 * step++);
              return span;
            }),
          );
          return line;
        }),
      );
      if (focused instanceof HTMLButtonElement && order.contains(focused)) focused.focus({ preventScroll: true });
      wrote = table;
      fitLead();
    }
    for (const row of rows) for (const part of row.parts) if (part.kind === 'choice') setWord(buttons[part.key], part.text, 0.04 * step++);
    hint.textContent = names.length ? 'Tap an underlined word to change it' : 'Add an ingredient to start';
  }

  /** On a phone the small first line keeps to one line: three long names make it a touch smaller. */
  const phone = window.matchMedia('(max-width: 640px)');
  function fitLead(): void {
    const lead = order.querySelector<HTMLElement>('.order-row[data-size="lead"]');
    if (!lead) return;
    lead.style.fontSize = '';
    if (phone.matches && lead.scrollWidth > lead.clientWidth) lead.style.fontSize = `${Math.max(12, (15 * lead.clientWidth) / (lead.scrollWidth + 1))}px`;
  }
  window.addEventListener('resize', fitLead);
  document.fonts?.addEventListener('loadingdone', fitLead);

  /* ---------- What opens under a word: a short list, or the wild slider ---------- */

  const pop = document.createElement('div');
  pop.className = 'order-pop';
  pop.hidden = true;
  // On a phone it is a sheet from the bottom of the screen, with a name of its own and the page dimmed
  // behind it (the sketch in Paper, 2026-12-23): a finger has room there, and never covers the word.
  const veil = document.createElement('div');
  veil.className = 'order-veil';
  veil.hidden = true;
  const head = document.createElement('p');
  head.className = 'order-sheet-head';
  let pulled: { from: number; y: number; at: number; speed: number; low: number } | null = null;
  pop.addEventListener('pointerdown', (event) => {
    // Pulled down by its top, it goes away. (The slider and the list keep their own touches.)
    if (!open || !('sheet' in pop.dataset) || event.clientY > pop.getBoundingClientRect().top + 64) return;
    // (Caught on its way up: it stops under the finger, right where it is.)
    const now = getComputedStyle(pop).transform;
    const low = now === 'none' ? 0 : new DOMMatrixReadOnly(now).m42;
    pulled = { from: event.clientY, y: event.clientY, at: event.timeStamp, speed: 0, low };
    pop.setPointerCapture(event.pointerId);
    pop.style.transitionDuration = '';
    pop.style.transform = `translateY(${low}px)`;
    pop.dataset.dragging = '';
  });
  pop.addEventListener('pointermove', (event) => {
    if (!pulled) return;
    const now = event.timeStamp;
    pulled.speed = pulled.speed * 0.6 + ((event.clientY - pulled.y) / Math.max(4, now - pulled.at)) * 0.4;
    Object.assign(pulled, { y: event.clientY, at: now });
    const by = pulled.low + event.clientY - pulled.from;
    // (Upwards it only gives a little.)
    pop.style.transform = `translateY(${by > 0 ? by : by * 0.12}px)`;
  });
  const letGo = (event: PointerEvent) => {
    if (!pulled) return;
    const { from, y, low } = pulled;
    // (Held still before letting go: that is not a flick.)
    const speed = event.timeStamp - pulled.at < 80 ? pulled.speed : 0;
    pulled = null;
    delete pop.dataset.dragging;
    pop.style.transform = '';
    // A light flick down is enough. It goes on at the finger's own speed: a quick flick, a quick way out.
    const down = low + y - from;
    if ((speed > 0.11 && y - from > 12) || (down > pop.offsetHeight * 0.35 && speed > -0.11)) {
      // (The drawer curve sets off 2.25 times as fast as its average.)
      if (speed > 0.11) pop.style.transitionDuration = `${Math.round(Math.max(120, Math.min(260, (2.25 * (pop.offsetHeight * 1.05 - down)) / speed)))}ms`;
      close();
    }
  };
  pop.addEventListener('pointerup', letGo);
  pop.addEventListener('pointercancel', letGo);
  let open: ChoiceKey | null = null;
  let hiding = 0;
  const slider = createWildSlider((value) => {
    choices.wild = value;
    write();
    place();
  });

  const list = document.createElement('ul');
  list.className = 'order-list';
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  const fill = (key: 'taste' | 'course') => {
    const group = GROUPS.find((entry) => entry.key === key)!;
    const current = choices[key] === 'Drink' ? 'Snack' : choices[key];
    list.setAttribute('aria-label', group.label);
    list.replaceChildren(
      ...group.options.map((option) => {
        const item = document.createElement('li');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(option === current));
        item.tabIndex = -1;
        item.dataset.option = option;
        item.innerHTML = `<span>${key === 'taste' ? tasteWord(option) : courseWord(option)}</span>${option === current ? TICK : ''}`;
        item.addEventListener('click', () => {
          choices[key] = option;
          write();
          close(true);
        });
        return item;
      }),
    );
  };
  list.addEventListener('keydown', (event) => {
    const items = [...list.children] as HTMLElement[];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (go !== undefined) {
      event.preventDefault();
      items[(go + items.length) % items.length].focus();
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      items[at]?.click();
    }
  });

  /** Under its word, kept on the page; above it when there is no room below. */
  function place(): void {
    if (!open) return;
    if ('sheet' in pop.dataset) return void Object.assign(pop.style, { left: '', top: '', transformOrigin: '' });
    const word = buttons[open].getBoundingClientRect();
    const box = root.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const left = Math.max(12, Math.min(word.left - 14, window.innerWidth - width - 12));
    const above = word.bottom + 12 + height > window.innerHeight - 8 && word.top - 12 - height > 8;
    pop.style.left = `${left - box.left}px`;
    pop.style.top = `${(above ? word.top - 12 - height : word.bottom + 12) - box.top}px`;
    // It grows out of the word it belongs to.
    pop.style.transformOrigin = `${Math.max(16, word.left + Math.min(word.width, 80) / 2 - left)}px ${above ? '100%' : '0'}`;
  }

  function show(key: ChoiceKey, instant = false): void {
    window.clearTimeout(hiding);
    if (open) buttons[open].setAttribute('aria-expanded', 'false');
    open = key;
    buttons[key].setAttribute('aria-expanded', 'true');
    pop.dataset.kind = key === 'wild' ? 'wild' : 'list';
    pop.setAttribute('role', key === 'wild' ? 'dialog' : 'presentation');
    if (key === 'wild') pop.setAttribute('aria-label', 'How wild');
    else pop.removeAttribute('aria-label');
    if (key !== 'wild') fill(key);
    head.textContent = { wild: 'How wild?', course: 'What is it?', taste: 'How does it taste?' }[key];
    pop.replaceChildren(head, key === 'wild' ? slider.element : list);
    pop.toggleAttribute('data-sheet', phone.matches);
    veil.hidden = !phone.matches;
    pop.hidden = false;
    delete pop.dataset.open;
    pop.style.transitionDuration = '';
    pop.toggleAttribute('data-instant', instant);
    place();
    void pop.offsetWidth; // it starts from its small, clear state
    pop.dataset.open = '';
    veil.dataset.open = '';
    options.onSheet?.(phone.matches);
    slider.run(key === 'wild');
    order.dataset.open = key;
    const first = key === 'wild' ? slider.element.querySelector('input') : (list.querySelector('[aria-selected="true"]') as HTMLElement | null);
    first?.focus({ preventScroll: true });
  }

  function close(refocus = false): void {
    if (!open) return;
    const button = buttons[open];
    button.setAttribute('aria-expanded', 'false');
    open = null;
    delete order.dataset.open;
    delete pop.dataset.open;
    delete veil.dataset.open;
    options.onSheet?.(false);
    hiding = window.setTimeout(() => {
      pop.hidden = veil.hidden = true;
      slider.run(false);
    }, 'sheet' in pop.dataset ? 270 : 160);
    if (refocus) button.focus({ preventScroll: true });
  }
  // Any press outside closes it: the painting, the tray, the page, and the plain words of the sentence
  // too. Only the pop-up itself and the underlined words are inside (those open and close it
  // themselves). Listened for on the way down, so nothing on the page can swallow the press first.
  window.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Node;
      if (open && !pop.contains(target) && !Object.values(buttons).some((button) => button.contains(target))) close();
    },
    true,
  );
  // Tabbing out of it, or leaving the window, closes it as well.
  pop.addEventListener('focusout', (event) => {
    const next = event.relatedTarget as Node | null;
    if (open && next && !pop.contains(next) && !buttons[open].contains(next)) close();
  });
  window.addEventListener('blur', () => close());
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      close(true);
    }
  });
  window.addEventListener('resize', place);

  /* ---------- Cook and Surprise me ---------- */

  const foot = document.createElement('div');
  foot.className = 'cook-foot';
  const cook = document.createElement('button');
  cook.type = 'button';
  cook.className = 'cook-go';
  cook.textContent = 'Cook';
  cook.disabled = true;
  cook.addEventListener('click', () => {
    close();
    options.onCook({ ...choices });
  });
  const surprise = document.createElement('button');
  surprise.type = 'button';
  surprise.className = 'surprise';
  surprise.innerHTML = `${LID_ICON}<span>Surprise me</span>`;
  const dots = [...surprise.querySelectorAll<SVGCircleElement>('.lid-out circle')];
  let landing = 0;
  surprise.addEventListener('click', () => {
    close();
    // The lid flies up and drops back on: two states in CSS (kitchen.css) with a transition between
    // them, so it can only ever come to rest on its plate, however fast it is pressed.
    surprise.dataset.lifted = '';
    window.clearTimeout(landing);
    landing = window.setTimeout(() => delete surprise.dataset.lifted, 260);
    // Three dabs of colour escape from under it.
    if (!prefersReducedMotion())
      dots.forEach((dot, i) => {
        for (const running of dot.getAnimations()) running.cancel();
        dot.animate(
          [
            { transform: 'translate(0, 0) scale(1)', opacity: 1 },
            { transform: `translate(${[-7, 1, 9][i]}px, ${[-15, -20, -14][i]}px) scale(0.6)`, opacity: 0 },
          ],
          { duration: 480, delay: 40 + i * 30, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
        );
      });
    options.onSurprise();
  });
  foot.append(cook, surprise);
  const error = document.createElement('p');
  error.className = 'cook-error';
  error.setAttribute('role', 'status');
  root.append(order, hint, foot, error, veil, pop);

  write();
  slider.set(choices.wild);
  ready = true;

  let canCook = false;
  let busy = false;
  const refresh = () => {
    cook.disabled = !canCook || busy;
    cook.textContent = busy ? 'Cooking' : 'Cook';
    cook.dataset.busy = String(busy);
    cook.setAttribute('aria-busy', String(busy));
  };
  return {
    choices: () => ({ ...choices }),
    setCanCook: (can) => ((canCook = can), refresh()),
    setTable: (next) => {
      names = next;
      write();
    },
    showError: (text) => {
      error.textContent = text;
      error.hidden = !text;
    },
    setBusy: (on) => ((busy = on), refresh()),
    setChoices: (next) => {
      Object.assign(choices, next);
      slider.set(choices.wild);
      write();
    },
  };
}
