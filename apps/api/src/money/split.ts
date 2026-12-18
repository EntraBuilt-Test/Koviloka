/**
 * How one payment is shared. Pure maths, no database: easy to test and to explain.
 *
 *   gross ─┬─ Koviloka fee   = gross × platformBps / 10 000
 *          ├─ Priest dakshina = gross × priestBps   / 10 000   (bookings only)
 *          └─ Temple          = everything else (never less than zero)
 *
 * bps = basis points: 100 bps = 1 %. All amounts are in paise (₹1 = 100).
 * Rounding: fee and dakshina round down, so any leftover paisa goes to the temple.
 */
export interface SplitRule { platformBps: number; priestBps: number }
export interface SplitResult { temple: number; priest: number; platform: number }

export function computeSplit(grossMinor: number, rule: SplitRule): SplitResult {
  if (!Number.isInteger(grossMinor) || grossMinor < 0) throw new Error('Amount must be whole paise.');
  const clamp = (b: number) => Math.min(Math.max(Math.trunc(b || 0), 0), 10_000);
  const platform = Math.floor((grossMinor * clamp(rule.platformBps)) / 10_000);
  const priest = Math.min(Math.floor((grossMinor * clamp(rule.priestBps)) / 10_000), grossMinor - platform);
  return { platform, priest, temple: grossMinor - platform - priest };
}

/** Default fees when a temple's agreement doesn't set one (can be changed in the server's environment). */
export const DEFAULT_BOOKING_FEE_BPS = () => Number(process.env.DEFAULT_BOOKING_FEE_BPS ?? 1000); // 10 %
export const DEFAULT_DONATION_FEE_BPS = () => Number(process.env.DEFAULT_DONATION_FEE_BPS ?? 300); // 3 %
export const DEFAULT_PRIEST_SHARE_BPS = () => Number(process.env.DEFAULT_PRIEST_SHARE_BPS ?? 0);
