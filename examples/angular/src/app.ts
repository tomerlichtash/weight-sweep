import { Component, signal } from '@angular/core';
import type { Lens, Wave } from 'weight-sweep';
import { WeightSweep } from './weight-sweep';

@Component({
  selector: 'app-root',
  imports: [WeightSweep],
  template: `
    <h1 id="default" weightSweep>The weight moves, <a href="#">the line</a> stays</h1>
    <h2 id="pass" [weightSweep]="{ wave: 'pass' }">There and back again</h2>
    <h2 id="aura" [weightSweep]="{ lens: 'aura' }">A ring around the pointer</h2>
    <h2 id="own" [weightSweep]="{ wave: wave, lens: lens }">A wave and a lens of your own</h2>
    <label>Name <input #field id="name" [value]="name()" (input)="name.set(field.value)" /></label>
    <button id="toggle" (click)="shown.set(!shown())">Toggle</button>
    @if (shown()) {
      <h2 id="live" weightSweep>Hello {{ name() }}!</h2>
    }
  `,
})
export class App {
  name = signal('Ada');
  shown = signal(true);
  // Your own motion and pointer shape: how far a letter is from rest (0) to peak (1).
  wave: Wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3);
  lens: Lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);
}
