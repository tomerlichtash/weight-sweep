import '../../shared.css';
import 'weight-sweep/element';

// Your own motion and pointer shape: how far a letter is from rest (0) to peak (1).
const wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3);
const lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);

const $ = (id) => document.getElementById(id);
Object.assign($('own'), { wave, lens });

const live = $('live');
const heading = live.parentElement;
$('name').addEventListener('input', (e) => {
  live.textContent = `Hello ${e.target.value}!`;
});
$('toggle').addEventListener('click', () => {
  if (heading.isConnected) heading.remove();
  else $('slot').append(heading);
});
