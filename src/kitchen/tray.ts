import { carried, landing, remember, speedOf, type Moment } from './fling';
import { CURVE, EASE, gsap, prefersReducedMotion, shakeNo } from '../motion';
import { foodAssetsOn } from '../dishes/assets/foodAssets';
import { TEST_CHECKS, type TestCheck } from './testSheet';

/**
 * The ingredient tray: a row of small paintings under the card. Drag one onto the card to put
 * it on the table (or just click it). While it is on the table its tile stays in the row,
 * greyed out. The shuffle button deals new ingredients into every tile that is not in use (as on main).
 *
 * The drag, step by step (like dragging a layer out of a bin):
 *   1. Press a tile and move a few pixels: a copy of the tile (the "ghost") lifts off and
 *      follows the pointer exactly; the tile underneath dims.
 *   2. Once the ghost has left the row, the tile greys out.
 *   3. Over the card the ghost grows a little and the card shows it is ready to take it.
 *   4. Let go over the card: the ghost shrinks into the table and the ingredient appears.
 *      Let go anywhere else: the ghost flies back to its tile.
 */

/** The cards on show, by ingredient id: painted from the Blender ingredients (and today's rooms). In the page itself, so a tile never waits for its picture. */
const RAW_THUMBS = import.meta.glob('./thumbs/raw/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** The two that have no Blender form keep their first card. */
const KEPT_THUMBS = import.meta.glob(['./thumbs/apple.webp', './thumbs/tomato.webp'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Every first card (small paintings made from the approved ones), for `?assets=0`, which shows the coded ingredients: read only there. */
const THUMBS = import.meta.glob('./thumbs/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
export const thumb = (id: string) => (foodAssetsOn() ? RAW_THUMBS[`./thumbs/raw/${id}.webp`] : undefined) ?? KEPT_THUMBS[`./thumbs/${id}.webp`] ?? THUMBS[`./thumbs/${id}.webp`] ?? '';

/** How many tiles the row shows. */
const TILES = 5;
/** How far the pointer moves before a press becomes a drag (px). */
const DRAG_START = 6;
/** The way home, on the drawer curve (as --ease-drawer), and how many times its average speed that sets off with. */
const HOME_MS = 460;
const DRAWER_START = 2.25;

export interface TrayOptions {
  /** The ingredient in the first tile (the one the page opens with); else any. */
  first?: string;
  pantry: { id: string; name: string }[];
  /** The card: a drop anywhere on it adds the ingredient. */
  card: HTMLElement;
  canAdd: (id: string) => boolean;
  add: (id: string) => boolean;
  /** True while this ingredient is on the table (its tile is greyed out). */
  isUsed: (id: string) => boolean;
  onDragState: (dragging: boolean) => void;
  /** A tile is held down, or let go: nothing heavy may run meanwhile (it would freeze the picture in the hand). */
  onPress?: (held: boolean) => void;
  /** A greyed tile was clicked: point at that ingredient on the table. */
  onUsedClick: (id: string) => void;
  /** The tiles changed (at the start and after each shuffle): the ids now showing, and the next
   * Shuffle's deal (to be made ready ahead). */
  onDeal: (ids: string[], upcoming: string[]) => void;
  /** The preview's test tools (an ingredient search, the test sheet): only with ?test=1. */
  testTools?: boolean;
  /** The ingredients on the table now. */
  tableIds: () => string[];
  /** Just before a shuffle changes anything (for Undo). */
  beforeShuffle?: () => void;
  /** A test-sheet check picked in the ingredients panel: set its table and controls and cook it. */
  onTestCheck?: (check: TestCheck) => void;
}

export interface Tray {
  /** Re-read which tiles are in use (call after the table changes). */
  refresh(): void;
  /** The ingredients showing in the tiles, left to right. */
  ids(): string[];
  /** The next deal, picked ahead and being made ready: none of it is in the tray or on the table. */
  upcoming(): string[];
  /** Deal exactly these into the tiles (Undo), with the shuffle's motion. */
  setTiles(ids: string[]): void;
  /** The tray's own box (a table item dragged back here is removed). */
  element: HTMLElement;
}

const MORE_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>`;
const SHUFFLE_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/></svg>`;

export function mountTray(root: HTMLElement, options: TrayOptions): Tray {
  const names = new Map(options.pantry.map((entry) => [entry.id, entry.name]));
  /** A random pick of ids that are not in `taken`. */
  const deal = (count: number, taken: Set<string>): string[] => {
    const pool = options.pantry.map((entry) => entry.id).filter((id) => !taken.has(id));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count);
  };

  const list = document.createElement('ul');
  list.className = 'tray-list';
  const shuffle = document.createElement('button');
  shuffle.type = 'button';
  shuffle.className = 'tray-shuffle';
  shuffle.setAttribute('aria-label', 'New ingredients');
  shuffle.title = 'New ingredients';
  shuffle.innerHTML = SHUFFLE_ICON;
  // Every pantry ingredient, not only the five dealt (R7: a test table like spinach and cheese
  // rarely turns up together in five random tiles): a search box over all of them.
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'tray-more';
  more.setAttribute('aria-label', 'All ingredients');
  more.setAttribute('aria-expanded', 'false');
  more.title = 'All ingredients';
  more.innerHTML = MORE_ICON;
  const panel = document.createElement('div');
  panel.className = 'tray-panel';
  panel.hidden = true;
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'tray-search';
  search.placeholder = 'Find an ingredient';
  search.setAttribute('aria-label', 'Find an ingredient');
  const grid = document.createElement('ul');
  grid.className = 'tray-grid';
  const choices = [...options.pantry].sort((a, b) => a.name.localeCompare(b.name));
  const picks: HTMLButtonElement[] = [];
  for (const entry of choices) {
    const li = document.createElement('li');
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'tray-pick';
    pick.dataset.id = entry.id;
    const img = document.createElement('img');
    img.src = thumb(entry.id);
    img.alt = '';
    img.draggable = false;
    const label = document.createElement('span');
    label.textContent = entry.name;
    pick.append(img, label);
    pick.addEventListener('click', () => {
      if (options.isUsed(entry.id) || !options.add(entry.id)) {
        shakeNo(pick);
        return;
      }
      refresh();
    });
    li.append(pick);
    grid.append(li);
    picks.push(pick);
  }
  // The preview's test sheet (R7): pick a check to set its table and controls and cook it.
  const checks = document.createElement('select');
  checks.className = 'tray-checks';
  checks.setAttribute('aria-label', 'Test sheet check');
  checks.append(new Option('Test sheet: set up a check', ''));
  for (const check of TEST_CHECKS) checks.append(new Option(`${check.n}. ${check.name}`, String(check.n)));
  checks.addEventListener('change', () => {
    const check = TEST_CHECKS.find((c) => String(c.n) === checks.value);
    checks.value = '';
    if (!check) return;
    open(false);
    options.onTestCheck?.(check);
  });
  panel.append(search, grid, checks);
  const filter = () => {
    const q = search.value.trim().toLowerCase();
    for (const pick of picks) (pick.parentElement as HTMLElement).hidden = !!q && !`${pick.dataset.id} ${pick.textContent}`.toLowerCase().includes(q);
  };
  search.addEventListener('input', filter);
  const open = (on: boolean) => {
    panel.hidden = !on;
    more.setAttribute('aria-expanded', String(on));
    if (on) {
      refresh();
      search.value = '';
      filter();
      search.focus();
    }
  };
  more.addEventListener('click', () => open(panel.hidden !== false));
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') open(false);
    if (event.key === 'Enter') (picks.find((pick) => !(pick.parentElement as HTMLElement).hidden && !pick.disabled))?.click();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!panel.hidden && !panel.contains(event.target as Node) && !more.contains(event.target as Node)) open(false);
  });
  root.append(list, shuffle);
  if (options.testTools) root.append(more, panel);

  const tiles: HTMLButtonElement[] = [];
  const setTile = (tile: HTMLButtonElement, id: string) => {
    tile.dataset.id = id;
    const name = names.get(id) ?? id;
    tile.setAttribute('aria-label', name);
    tile.title = name;
    (tile.firstElementChild as HTMLImageElement).src = thumb(id);
  };
  const start = deal(TILES, new Set(options.first ? [options.first] : []));
  if (options.first) start.splice(0, start.length, options.first, ...start.slice(0, TILES - 1));
  for (const id of start) {
    const item = document.createElement('li');
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    const image = document.createElement('img');
    image.alt = '';
    image.draggable = false;
    tile.append(image);
    setTile(tile, id);
    item.append(tile);
    list.append(item);
    tiles.push(tile);
    wireDrag(tile);
  }

  function refresh(): void {
    for (const pick of picks) {
      const id = pick.dataset.id ?? '';
      pick.toggleAttribute('data-used', options.isUsed(id));
      pick.disabled = !options.isUsed(id) && !options.canAdd(id);
    }
    for (const tile of tiles) {
      const id = tile.dataset.id ?? '';
      tile.toggleAttribute('data-used', options.isUsed(id));
      tile.toggleAttribute('data-blocked', !options.isUsed(id) && !options.canAdd(id));
    }
  }

  const ids = () => tiles.map((tile) => tile.dataset.id ?? '');

  /** The next Shuffle's deal, picked ahead so its ingredients are ready before the click. */
  let upcoming: string[] = [];
  const dealAhead = (taken: string[]) => (upcoming = deal(TILES, new Set(taken)));

  /**
   * Deal these ids into the tiles: each tile's picture dissolves into the next one (a soft blur
   * and fade, rising a few pixels), one tile after another, like cards being re-dealt. The live
   * kitchen's Shuffle exactly (main). The button only presses in; its icon does not spin (it "felt
   * weird", the user, 2026-11-16).
   */
  const dealInto = (next: string[]) => {
    const changing = tiles.filter((tile, index) => next[index] && next[index] !== tile.dataset.id);
    changing.forEach((tile, index) => {
      const id = next[tiles.indexOf(tile)];
      // (The tile reads as the new ingredient at once, for Undo; its picture changes as on main.)
      tile.dataset.id = id;
      const image = tile.firstElementChild as HTMLElement;
      if (prefersReducedMotion()) return setTile(tile, id);
      gsap.killTweensOf(image);
      gsap
        .timeline({ delay: index * 0.045 })
        .to(image, { opacity: 0, filter: 'blur(4px)', y: 4, duration: 0.12, ease: EASE.out })
        .call(() => setTile(tile, id))
        .fromTo(image, { opacity: 0, filter: 'blur(4px)', y: -6 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.26, ease: EASE.out, clearProps: 'transform,opacity,filter' });
    });
    window.setTimeout(() => {
      refresh();
      dealAhead([...ids(), ...options.tableIds()]);
      options.onDeal(ids(), upcoming);
    }, 120 + changing.length * 45);
  };

  shuffle.addEventListener('click', () => {
    // As on main: only the tiles not on the table are dealt again; the table and its greyed-out
    // tiles stay as they are. (Group 4's whole-kitchen shuffle is undone, R8.) Never deal one that
    // is already showing or on the table; the deal was picked ahead.
    const free = tiles.filter((tile) => !options.isUsed(tile.dataset.id ?? ''));
    if (free.length === 0) return;
    options.beforeShuffle?.();
    const taken = new Set([...ids(), ...options.tableIds()]);
    const fresh = upcoming.filter((id) => !taken.has(id)).slice(0, free.length);
    fresh.push(...deal(free.length - fresh.length, new Set([...taken, ...fresh])));
    const next = tiles.map((tile) => (free.includes(tile) ? fresh[free.indexOf(tile)] : tile.dataset.id ?? ''));
    dealInto(next);
  });

  function wireDrag(tile: HTMLButtonElement): void {
    let start: { x: number; y: number; id: number; mouse: boolean } | null = null;
    /** Where the pointer last was with its button down. */
    let held = { clientX: 0, clientY: 0 };
    let ghost: HTMLElement | null = null;
    let offset = { x: 0, y: 0 };
    let lastX = 0;
    let tilt = 0;
    /** Its last few places, to know how fast it was let go. */
    let trail: Moment[] = [];
    /** A real drag just ended: swallow the click the browser sends after it. */
    let dragged = false;

    const overCard = (x: number, y: number) => {
      const rect = options.card.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    };
    const overTray = (x: number, y: number) => {
      const rect = root.getBoundingClientRect();
      return x >= rect.left - 8 && x <= rect.right + 8 && y >= rect.top - 8 && y <= rect.bottom + 8;
    };

    const lift = (event: PointerEvent) => {
      const rect = tile.getBoundingClientRect();
      ghost = document.createElement('div');
      ghost.className = 'tile-ghost';
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      const image = document.createElement('img');
      image.src = thumb(tile.dataset.id ?? '');
      image.alt = '';
      ghost.append(image);
      document.body.append(ghost);
      offset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      lastX = event.clientX;
      trail = [];
      tile.setAttribute('data-lifted', '');
      document.documentElement.classList.add('is-tray-dragging');
      options.onDragState(true);
      // It starts at the tile's own place and size, then eases up a little (CSS, kitchen.css).
      ghost.setAttribute('data-fresh', '');
      ghost.style.translate = `${rect.left}px ${rect.top}px`;
      const lifted = ghost;
      requestAnimationFrame(() => lifted.removeAttribute('data-fresh'));
    };

    const follow = (event: PointerEvent) => {
      if (!ghost) return;
      // Exactly under the pointer (no lag), leaning a little into the direction it moves.
      tilt += (Math.max(-8, Math.min(8, (event.clientX - lastX) * 0.6)) - tilt) * 0.25;
      lastX = event.clientX;
      ghost.style.translate = `${event.clientX - offset.x}px ${event.clientY - offset.y}px`;
      ghost.style.rotate = `${tilt.toFixed(2)}deg`;
      remember(trail, { t: event.timeStamp, x: event.clientX, y: event.clientY });
      const ready = overCard(event.clientX, event.clientY) && options.canAdd(tile.dataset.id ?? '');
      ghost.toggleAttribute('data-ready', ready);
      options.card.toggleAttribute('data-drop', ready);
      // Greyed out once it has left the row.
      tile.toggleAttribute('data-out', !overTray(event.clientX, event.clientY));
    };

    /** Put it on the table. If that goes wrong the picture still goes home, never left hanging. */
    const added = (id: string): boolean => {
      try {
        return options.add(id);
      } catch (error) {
        console.error('Could not add', id, error);
        return false;
      }
    };

    /** Let go at `event`'s place; without one (the drag was broken off) it goes home. */
    const settle = (event: { clientX: number; clientY: number; timeStamp?: number } | null) => {
      if (!ghost) return;
      const flying = ghost;
      ghost = null;
      const id = tile.dataset.id ?? '';
      options.card.removeAttribute('data-drop');
      document.documentElement.classList.remove('is-tray-dragging');
      options.onDragState(false);
      const cleanUp = () => {
        flying.remove();
        // (Picked up again before this one was home: it is in the air still.)
        if (!ghost) {
          tile.removeAttribute('data-lifted');
          tile.removeAttribute('data-out');
        }
        refresh();
      };
      flying.removeAttribute('data-ready');
      if (event && overCard(event.clientX, event.clientY) && added(id)) {
        // Dropped on the table: the ghost melts into it while the ingredient fades in.
        refresh();
        flying.setAttribute('data-dropped', '');
        window.setTimeout(cleanUp, prefersReducedMotion() ? 0 : 200);
        return;
      }
      const speed = event ? speedOf(trail, event.timeStamp ?? Infinity) : { x: 0, y: 0 };
      const now = getComputedStyle(flying);
      const from = { rotate: now.rotate === 'none' ? '0deg' : now.rotate, scale: now.scale === 'none' ? '1' : now.scale };
      const at = event && { x: event.clientX - offset.x, y: event.clientY - offset.y };
      // Thrown at the table: it goes on as it was going, comes down on it and melts in.
      const spot = event && landing({ x: event.clientX, y: event.clientY }, speed, options.card.getBoundingClientRect(), 56);
      if (event && at && spot && added(id)) {
        refresh();
        if (prefersReducedMotion()) return cleanUp();
        const to = { x: at.x + spot.x - event.clientX, y: at.y + spot.y - event.clientY };
        // (As long as the curve needs to set off at the finger's speed.)
        const ms = Math.round(Math.max(180, Math.min(380, (DRAWER_START * Math.hypot(to.x - at.x, to.y - at.y)) / Math.hypot(speed.x, speed.y))));
        flying.animate([{ translate: `${at.x}px ${at.y}px`, rotate: from.rotate }, { translate: `${to.x}px ${to.y}px`, rotate: '0deg' }], { duration: ms, easing: CURVE.drawer, fill: 'forwards' });
        window.setTimeout(() => flying.setAttribute('data-dropped', ''), ms * 0.55);
        window.setTimeout(cleanUp, ms * 0.55 + 200);
        return;
      }
      // Anywhere else (or a full table): one smooth move home. Its place, lean, size and shadow
      // all ease back together (CSS transitions on the ghost, kitchen.css) and it lands exactly
      // as the tile, which then takes over with no fade or jump of its own. (Before, two
      // animations fought over its size and lean, and it landed with a jolt; the user, 2026-11-16.)
      // One animation takes it from exactly where and how it is now (its place, its lean, its
      // size, read from the screen) to the tile, slowing gently as it arrives: 460 ms on the
      // drawer curve, which starts quickly and takes its time to settle.
      // The tile's resting place, without its hover lift: measured while the pointer is over it, the
      // ghost landed 3 px high and the tile then snapped down (the user, 2026-11-16: "they sort of
      // snap/bounce back"). The tile also keeps still under the pointer until it is left.
      tile.setAttribute('data-homing', '');
      const lifted = new DOMMatrixReadOnly(getComputedStyle(tile).transform === 'none' ? undefined : getComputedStyle(tile).transform);
      const rect = tile.getBoundingClientRect();
      const home = { left: rect.left - lifted.m41, top: rect.top - lifted.m42 };
      flying.setAttribute('data-landing', '');
      const land = () => {
        tile.style.transition = 'none';
        cleanUp();
        // Still under the pointer: stay put until it leaves (no lift right after landing).
        if (tile.matches(':hover')) tile.addEventListener('pointerleave', () => tile.removeAttribute('data-homing'), { once: true });
        else tile.removeAttribute('data-homing');
        // Let the tile's own transitions (hover, greying) work again from the next frame.
        requestAnimationFrame(() => requestAnimationFrame(() => (tile.style.transition = '')));
      };
      if (prefersReducedMotion()) return land();
      // (It starts at the speed it was let go at: flung, it swings out a little before it comes back.)
      const start = at ?? { x: held.clientX - offset.x, y: held.clientY - offset.y };
      const way = carried(start, { x: home.left, y: home.top }, speed, HOME_MS, EASE.drawer, DRAWER_START);
      const flight = flying.animate(
        way.map((place) => ({ translate: `${place.x.toFixed(1)}px ${place.y.toFixed(1)}px` })),
        { duration: HOME_MS, fill: 'forwards' },
      );
      flying.animate([from, { rotate: '0deg', scale: '1' }], { duration: HOME_MS, easing: CURVE.drawer, fill: 'forwards' });
      // (Whatever becomes of the animation, it lands: in a window put away meanwhile it may never finish.)
      let landed = false;
      const once = () => {
        if (!landed) (landed = true), land();
      };
      flight.finished.then(once, once);
      window.setTimeout(once, 700);
    };

    /** The press is over, however it ended. */
    const finish = (at: { clientX: number; clientY: number; timeStamp?: number } | null) => {
      start = null;
      watch(false);
      options.onPress?.(false);
      settle(at);
    };
    // A release can be missed (the user, 2026-12-23, in Chrome on a Mac: "it does get stuck sometimes"): let go
    // outside the window, in another app, or under a menu. So while a tile is held, the page watches for it too.
    const missed = (event: PointerEvent) => {
      if (start && event.pointerId === start.id && event.pointerType === 'mouse' && event.buttons === 0) finish(held);
    };
    const broken = () => {
      if (start) finish(null);
    };
    // (On a phone a long press asks for a menu too, and the finger is still dragging.)
    const menu = () => {
      if (start?.mouse) finish(null);
    };
    const hidden = () => {
      if (document.hidden) broken();
    };
    const watch = (on: boolean) => {
      const turn = on ? 'addEventListener' : 'removeEventListener';
      window[turn]('pointermove', missed as EventListener, true);
      window[turn]('blur', broken);
      window[turn]('contextmenu', menu, true);
      document[turn]('visibilitychange', hidden);
    };

    tile.addEventListener('pointerdown', (event) => {
      // (Control and click is a Mac's right click: its menu takes the pointer, and no release ever comes.)
      if (event.button !== 0 || event.ctrlKey || tile.hasAttribute('data-used')) return;
      if (start) finish(null);
      start = { x: event.clientX, y: event.clientY, id: event.pointerId, mouse: event.pointerType === 'mouse' };
      held = { clientX: event.clientX, clientY: event.clientY };
      watch(true);
      options.onPress?.(true);
      dragged = false;
      // Keep getting the pointer's moves even when it leaves the tile. (Some browsers refuse if
      // the pointer has already gone, a quick tap on a phone: the drag still works without it.)
      try {
        tile.setPointerCapture(event.pointerId);
      } catch {
        /* no capture: fine */
      }
    });
    tile.addEventListener('pointermove', (event) => {
      if (!start || event.pointerId !== start.id) return;
      if (event.pointerType === 'mouse' && event.buttons === 0) return finish(held);
      held = { clientX: event.clientX, clientY: event.clientY };
      if (!ghost && Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG_START) {
        dragged = true;
        lift(event);
      }
      follow(event);
    });
    tile.addEventListener('pointerup', (event) => {
      if (start && event.pointerId === start.id) finish(event);
    });
    tile.addEventListener('pointercancel', (event) => {
      if (start && event.pointerId === start.id) finish(null);
    });
    // (After a release it is already finished; before one, the browser took the pointer away.)
    tile.addEventListener('lostpointercapture', (event) => {
      if (start && event.pointerId === start.id) finish(null);
    });
    // A plain click (or Enter on the keyboard) adds it straight away.
    tile.addEventListener('click', () => {
      if (dragged) return void (dragged = false);
      const id = tile.dataset.id ?? '';
      if (options.isUsed(id)) return options.onUsedClick(id);
      if (!options.add(id)) {
        // A full table: a small shake says no.
        shakeNo(tile);
        return;
      }
      refresh();
    });
  }

  refresh();
  dealAhead(ids());
  options.onDeal(ids(), upcoming);
  return { refresh, ids, upcoming: () => [...upcoming], setTiles: dealInto, element: root };
}
