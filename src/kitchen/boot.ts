/* The page's first script, and a small one: the opening starts painting while the kitchen itself is still on its way. */
import '../style.css';
import '../ui/styleBar.css';
import './kitchen.css';
import { open } from './opening/opening';

open();
void import('./main');
