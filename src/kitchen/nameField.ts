import { cleanName, NAME_MAX } from './keep';

/**
 * A dish's name with a pencil beside it: press either and the name turns into a line to write on, right
 * where it stood. Enter or leaving keeps what is written, Escape does not. Used under a cooked dish
 * (dishScreen.ts) and on the recipe of one of your own (room/words.ts); looks in kitchen.css.
 */
export interface NameField {
  element: HTMLElement;
  /** The name shown; `own` is the one it goes back to when it is emptied; `fixed` takes the pencil away. */
  set(name: string, own: string, fixed: boolean): void;
  /** Put the pencil after the last word again (the letters changed size). */
  follow(): void;
  /** Stop typing now, keeping what is written (or not). */
  done(keep?: boolean): void;
  readonly value: string;
}

const PENCIL = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/><path d="M13 20h7"/></svg>`;

export function createNameField(options: { id?: string; onName?: (name: string) => void } = {}): NameField {
  const element = document.createElement('div');
  element.className = 'dish-name';
  const title = document.createElement('h2');
  if (options.id) title.id = options.id;
  title.setAttribute('aria-live', 'polite');
  const pencil = document.createElement('button');
  Object.assign(pencil, { type: 'button', className: 'dish-rename', innerHTML: PENCIL });
  pencil.setAttribute('aria-label', 'Rename this dish');
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', className: 'dish-input', maxLength: NAME_MAX, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', hidden: true });
  input.setAttribute('aria-label', 'Name this dish');
  element.append(title, pencil, input);

  let name = '';
  let own = '';
  let fixed = false;
  /** The pencil goes right after the last word, wherever the name breaks. */
  const follow = () => {
    const words = document.createRange();
    words.selectNodeContents(title);
    const lines = words.getClientRects();
    const last = lines[lines.length - 1];
    if (!last) return;
    const box = element.getBoundingClientRect();
    pencil.style.left = `${last.right - box.left + 4}px`;
    pencil.style.top = `${(last.top + last.bottom) / 2 - box.top}px`;
  };
  window.addEventListener('resize', follow);
  document.fonts?.addEventListener('loadingdone', follow);
  const start = () => {
    if (fixed || !input.hidden) return;
    input.value = name;
    input.hidden = false;
    element.dataset.editing = '';
    input.focus();
    input.select();
  };
  const done = (keep = true) => {
    if (input.hidden) return;
    const next = keep ? cleanName(input.value) || own : name;
    input.hidden = true;
    delete element.dataset.editing;
    if (next === name) return;
    name = title.textContent = next;
    follow();
    options.onName?.(name);
  };
  pencil.addEventListener('click', start);
  // (The name itself is the bigger target, for a finger.)
  title.addEventListener('click', start);
  input.addEventListener('blur', () => done());
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    done(event.key === 'Enter');
    pencil.focus({ preventScroll: true });
  });
  return {
    element,
    set(next, itsOwn, isFixed) {
      input.hidden = true;
      delete element.dataset.editing;
      name = title.textContent = next;
      own = itsOwn;
      fixed = isFixed;
      element.toggleAttribute('data-fixed', fixed);
      follow();
    },
    follow,
    done,
    get value() {
      return name;
    },
  };
}
