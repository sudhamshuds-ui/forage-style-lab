/**
 * The brush on the card: the painted look, on or off. The same button as the Style Lab's control
 * (ui/styleBar.tsx, its looks are in ui/styleBar.css), alone: the kitchen has no painters' menu (the user,
 * 2026-12-23: "remove the artist styles, lets keep one"), and for one button the page need not carry all
 * that the menu is made with.
 */
export function mountBrush(root: HTMLElement, brush: { on: () => boolean; set: (on: boolean) => void }): void {
  root.innerHTML = `
    <div class="sb">
      <div class="sb-split">
        <button type="button" class="sb-brush" aria-label="Painted look">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08" /><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z" /></svg>
        </button>
      </div>
    </div>`;
  const split = root.querySelector('.sb-split') as HTMLElement;
  const button = root.querySelector('.sb-brush') as HTMLButtonElement;
  const show = (on: boolean) => {
    split.toggleAttribute('data-on', on);
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? 'Plain look' : 'Painted look';
  };
  button.addEventListener('click', () => {
    const on = !brush.on();
    brush.set(on);
    show(on);
  });
  show(brush.on());
}
