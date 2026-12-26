import { describe, expect, it } from 'vitest';
import { aura, lens, shuffle, shuffled } from '../src/motion.js';

const letter = (order: number, count = 50) => ({ index: 0, count, order, x: 0, y: 0 });

describe('shuffled', () => {
  const wave = shuffled({ step: 100, rise: 900, fall: 2200 });
  const cycle = 49 * 100 + 900 + 2200;
  it('rests before the crest, peaks after the rise, rests again after the fall', () => {
    expect(wave(letter(10), 999)).toBe(0);
    expect(wave(letter(10), 1000 + 900)).toBeCloseTo(1);
    expect(wave(letter(10), 1000 + 900 + 2200)).toBe(0);
  });
  it('starts with every letter at rest', () => {
    for (let i = 0; i < 50; i++) expect(wave(letter(i), 0)).toBe(0);
  });
  it('repeats', () => {
    expect(wave(letter(49), cycle * 3 + 4900 + 450)).toBeCloseTo(0.5);
  });
});

describe('shapes', () => {
  it('lens peaks at the pointer and rests at its reach', () => {
    expect(lens(0, 100)).toBe(1);
    expect(lens(50, 100)).toBeCloseTo(0.5);
    expect(lens(200, 100)).toBe(0);
  });
  it('aura rests under the touch, peaks on the ring, rests beyond it', () => {
    expect(aura(0, 100)).toBe(0);
    expect(aura(50, 100)).toBeCloseTo(1);
    expect(aura(200, 100)).toBe(0);
  });
});

it('shuffle returns every place once', () => {
  expect(shuffle(50).sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
});
