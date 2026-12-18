import { computeSplit } from './split';

describe('computeSplit', () => {
  it('splits a ₹101 booking: 10% Koviloka, 10% priest, rest temple', () => {
    expect(computeSplit(10100, { platformBps: 1000, priestBps: 1000 })).toEqual({ platform: 1010, priest: 1010, temple: 8080 });
  });
  it('gives the leftover paisa to the temple', () => {
    const r = computeSplit(10001, { platformBps: 333, priestBps: 0 });
    expect(r.platform + r.priest + r.temple).toBe(10001);
    expect(r.platform).toBe(333);
  });
  it('never goes below zero', () => {
    const r = computeSplit(100, { platformBps: 9000, priestBps: 9000 });
    expect(r.temple).toBe(0);
    expect(r.platform + r.priest).toBe(100);
  });
  it('rejects fractions of a paisa', () => {
    expect(() => computeSplit(10.5, { platformBps: 0, priestBps: 0 })).toThrow();
  });
});
