import { cleanName, NAME_MAX } from './keep';

/**
 * A dish's name: press it and it turns into a line to write on, right
 * where it stood. Enter or leaving keeps what is written, Escape does not. Used under a cooked dish
 * (dishScreen.ts) and on the recipe of one of your own (room/words.ts); looks in kitchen.css.
 */
export interface NameField {
  element: HTMLElement;
  /** The name shown; `own` is the one it goes back to when it is emptied; `fixed`: not yours to change. */
  set(name: string, own: string, fixed: boolean): void;
  /** Stop typing now, keeping what is written (or not). */
  done(keep?: boolean): void;
  readonly value: string;
}

export function createNameField(options: { id?: string; onName?: (name: string) => void } = {}): NameField {
  const element = document.createElement('div');
  element.className = 'dish-name';
  const title = document.createElement('h2');
  if (options.id) title.id = options.id;
  title.setAttribute('aria-live', 'polite');
  // (No pencil: the user, 2026-12-25, "just tapping it again should be able to edit it".)
  const word = document.createElement('button');
  word.type = 'button';
  word.setAttribute('aria-description', 'Press to rename');
  title.append(word);
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', className: 'dish-input', maxLength: NAME_MAX, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', hidden: true });
  input.setAttribute('aria-label', 'Name this dish');
  element.append(title, input);

  let name = '';
  let own = '';
  let fixed = false;
  const start = () => {
    if (fixed || !input.hidden) return;
    input.value = name;
    input.hidden = false;
    element.dataset.editing = '';
    input.focus();
    // (All of it, with the line at its beginning: a long name showed only its end.)
    input.setSelectionRange(0, input.value.length, 'backward');
    input.scrollLeft = 0;
  };
  const done = (keep = true) => {
    if (input.hidden) return;
    const next = keep ? cleanName(input.value) || own : name;
    input.hidden = true;
    delete element.dataset.editing;
    if (next === name) return;
    name = word.textContent = next;
    options.onName?.(name);
  };
  word.addEventListener('click', start);
  input.addEventListener('blur', () => done());
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    done(event.key === 'Enter');
    word.focus({ preventScroll: true });
  });
  return {
    element,
    set(next, itsOwn, isFixed) {
      input.hidden = true;
      delete element.dataset.editing;
      name = word.textContent = next;
      own = itsOwn;
      fixed = word.disabled = isFixed;
      element.toggleAttribute('data-fixed', fixed);
      },
    done,
    get value() {
      return name;
    },
  };
}
