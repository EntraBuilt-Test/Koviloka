import { newReference } from './bookings.service';

describe('booking reference', () => {
  it('looks like KVL-YYYY-XXXXXX with no confusable letters', () => {
    const r = newReference();
    expect(r).toMatch(/^KVL-\d{4}-[A-HJ-NP-Z2-9]{6}$/);
  });

  it('is practically unique', () => {
    const set = new Set(Array.from({ length: 5000 }, newReference));
    expect(set.size).toBeGreaterThan(4990);
  });
});
