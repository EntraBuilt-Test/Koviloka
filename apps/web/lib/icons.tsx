/** Small line icons (24×24, stroke = currentColor). One place so every page looks the same. */
const P: Record<string, string> = {
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.6 3.1 2.4 3.5 5.2',
  paw: 'M8 18c0-3 2-6 4.5-6S17 15 17 18c0 2-2 3-4.5 2S8 20 8 18zM6 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  car: 'M3 16v-4l2-5h14l2 5v4H3zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  home: 'M3 11l9-7 9 7v10H3V11zM10 21v-6h4v6',
  shop: 'M3 9l2-5h14l2 5M3 9h18v11H3zM9 20v-6h6v6',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  sunrise: 'M4 18h16M7 14a5 5 0 0 1 10 0M12 4v4M5.6 7.6l1.4 1.4M18.4 7.6 17 9',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  note: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z M8.5 12l2.5 2.5 4.5-5',
  refund: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4M12 8v8M9.5 10.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.6-1 1.4-2.5 1.4-2.5.5-2.5 1.5 1 1.5 2.5 1.5 2.5-.5 2.5-1.5',
  flame: 'M12 3c3 4 5 6.5 5 10a5 5 0 0 1-10 0c0-3.5 2-6 5-10z',
  check: 'M5 12.5l4.5 4.5L19 7',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  temple: 'M12 2l2 3h-4zM8 7h8l1 3H7zM6 12h12l1 4H5zM4 18h16v3H4z',
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 20, className = '', strokeWidth = 1.8 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}

export const KIND_ICON: Record<string, IconName> = {
  PERSON: 'user', PET: 'paw', VEHICLE: 'car', PROPERTY: 'home', BUSINESS: 'shop', OTHER: 'star',
};
export const KIND_LABEL: Record<string, string> = {
  PERSON: 'Person', PET: 'Pet', VEHICLE: 'Vehicle', PROPERTY: 'Home / land', BUSINESS: 'Business', OTHER: 'Other',
};
