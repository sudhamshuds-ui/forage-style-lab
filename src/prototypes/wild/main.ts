import '../../style.css';
import '../../kitchen/kitchen.css';
import './wild.css';
import { LOOKS } from '../../kitchen/wildLooks';
import { createWildSlider } from '../../kitchen/wildSlider';

/** The three looks of the wild slider, each live, to compare them. ?v=100 starts them all there. */
const root = document.getElementById('looks') as HTMLElement;
const start = Number(new URLSearchParams(location.search).get('v') ?? 60);
for (const { id, name } of LOOKS) {
  const cell = document.createElement('section');
  const title = document.createElement('h2');
  title.textContent = name;
  const slider = createWildSlider(() => undefined, id);
  cell.append(title, slider.element);
  root.append(cell);
  slider.set(start);
  slider.run(true);
}
