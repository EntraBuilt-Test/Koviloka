/** Price after a percentage discount, in paise. Never below ₹1, the smallest payable amount. */
export function discounted(priceMinor: number, percentOff: number): number {
  if (percentOff <= 0) return priceMinor;
  return Math.max(Math.round((priceMinor * (100 - Math.min(percentOff, 90))) / 100), Math.min(priceMinor, 100));
}

/** Today's date in India, as YYYY-MM-DD. */
export const todayIST = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);