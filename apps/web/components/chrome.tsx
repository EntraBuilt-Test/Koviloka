'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/api';
import { usePrefs } from '@/lib/preferences';
import { INDIAN_LANGUAGES, WORLD_LANGUAGES } from '@/lib/languages';

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3 text-charcoal">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <path className="flame" d="M20 4c4 6 6 9 6 13a6 6 0 0 1-12 0c0-4 2-7 6-13z" fill="rgb(var(--accent))" />
        <path d="M5 26h30c-2 6-8 10-15 10S7 32 5 26z" fill="rgb(var(--turmeric))" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display text-2xl font-extrabold tracking-tight">Koviloka</span>
        <span className="mt-1 font-tamil text-xs text-charcoal-muted">கோவிலோகா</span>
      </span>
    </Link>
  );
}

export function LanguagePicker() {
  const { lang, setLang } = usePrefs();
  return (
    <>
      <label htmlFor="kvl-lang" className="sr-only">Language</label>
      <select
        id="kvl-lang"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="max-w-[200px] cursor-pointer rounded-full border border-maroon/30 bg-surface px-3 py-2 text-sm text-charcoal"
      >
        <optgroup label="Indian languages">
          {INDIAN_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.native === l.name ? l.name : `${l.native} · ${l.name}`}</option>
          ))}
        </optgroup>
        <optgroup label="World languages">
          {WORLD_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.native === l.name ? l.name : `${l.native} · ${l.name}`}</option>
          ))}
        </optgroup>
      </select>
    </>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = usePrefs();
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="grid h-11 w-11 place-items-center rounded-full border border-maroon/30 bg-surface text-charcoal"
    >
      {theme === 'dark' ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  );
}

export function Header() {
  const { user, logout, hasRole } = useAuth();
  const { t } = usePrefs();
  const router = useRouter();
  const link = 'rounded-full px-3 py-2 text-charcoal hover:bg-maroon-soft';
  return (
    <header className="sticky top-0 z-30 border-b border-maroon/15 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-3 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="ml-auto flex flex-wrap items-center gap-1 text-[15px]">
          <Link href="/temples" className={link}>Temples</Link>
          <Link href="/#needs" className={link}>Pray for</Link>
          <Link href="/#how" className={link}>How it works</Link>
          {user && <Link href="/bookings" className={link}>My bookings</Link>}
          {user && <Link href="/account" className={link}>My profiles</Link>}
          {user && <Link href="/partner" className={link}>Temple partner</Link>}
          {hasRole('SUPER_ADMIN') && <Link href="/admin" className={link}>Admin</Link>}
        </nav>
        <div className="flex items-center gap-2">
          <LanguagePicker />
          <ThemeToggle />
          {user ? (
            <button className="btn-ghost !py-2" onClick={async () => { await logout(); router.push('/'); }}>Sign out</button>
          ) : (
            <Link href="/login" className="btn-primary !py-2">{t.signin}</Link>
          )}
        </div>
      </div>
    </header>
  );
}

/** Small Back button shown on every inner page. */
export function BackButton() {
  const router = useRouter();
  const path = usePathname();
  if (path === '/') return null;
  return (
    <div className="mx-auto max-w-6xl px-5 pt-4 sm:px-8">
      <button
        onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
        className="inline-flex items-center gap-1 rounded-full border border-maroon/30 px-4 py-1.5 text-sm text-maroon hover:bg-maroon-soft"
        aria-label="Go back"
      >
        ← Back
      </button>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-maroon/15">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-8 px-5 py-10 text-[15px] text-charcoal-muted sm:px-8">
        <div className="flex flex-col gap-1">
          <span className="font-display text-xl font-bold text-charcoal">Koviloka</span>
          <span>A product of Entraiot Solutions Pvt Ltd, Chennai</span>
          <span>We are not the official website of any temple.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-maroon">
          <Link href="/#how">How it works</Link>
          <Link href="/#faq">FAQ</Link>
          <Link href="/partner/register">List your temple</Link>
          <Link href="/temples">Temples</Link>
        </nav>
      </div>
    </footer>
  );
}

export function RequireLogin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const path = usePathname();
  if (loading) return <p className="py-20 text-center text-charcoal-muted">Loading…</p>;
  if (!user)
    return (
      <div className="card mx-auto mt-10 max-w-md text-center">
        <h2 className="text-2xl">Please sign in</h2>
        <p className="mt-2 text-charcoal-muted">You need an account to continue.</p>
        <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn-primary mt-6">Sign in</Link>
      </div>
    );
  return <>{children}</>;
}
