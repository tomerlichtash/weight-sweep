import { afterRenderEffect, Directive, ElementRef, inject, input } from '@angular/core';
import { sweep, type SweepOptions } from 'weight-sweep';

/** Copy this into your app. It runs in the browser only, once the element is rendered, and again
 *  when an option changes. */
@Directive({ selector: '[weightSweep]' })
export class WeightSweep {
  weightSweep = input<SweepOptions | ''>('');

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => onCleanup(sweep(el, this.weightSweep() || {}).destroy));
  }
}
