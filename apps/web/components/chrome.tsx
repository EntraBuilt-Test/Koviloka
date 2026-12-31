'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Select } from './select';
import { useAuth } from '@/lib/api';
import { usePrefs } from '@/lib/preferences';
import { INDIAN_LANGUAGES, WORLD_LANGUAGES } from '@/lib/languages';

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3 text-charcoal">
      <img src="/logo.svg" alt="" className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">Koviloka</span>
        <span className="mt-1 font-tamil text-xs text-charcoal-muted">கோவிலோகா</span>
      </span>
    </Link>
  );
}

export function LanguagePicker({ id = 'kvl-lang', full = false, compact = false }: { id?: string; full?: boolean; compact?: boolean }) {
  const { lang, setLang } = usePrefs();
  const opt = (l: { code: string; name: string; native: string }) => ({ value: l.code, label: l.native, hint: l.native === l.name ? undefined : l.name });
  return (
    <Select id={id} size="sm" align="right" value={lang} onChange={setLang} searchable
      className={full ? 'w-full' : compact ? 'w-[130px]' : 'w-[170px]'}
      options={[...INDIAN_LANGUAGES.map(opt), ...WORLD_LANGUAGES.map(opt)]} />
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
  const { tr, lang } = usePrefs();
  // Other languages have longer words: use the full width, smaller text, and let a long label wrap.
  const wide = lang === 'en';
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]); // close the mobile menu after navigating

  const links = (
    <>
      <Link href="/temples">{tr('Temples')}</Link>
      <Link href="/#needs">{tr('Pray for')}</Link>
      <Link href="/#how">{tr('How it works')}</Link>
      <Link href="/offers">{tr('Offers & Festivals')}</Link>
      {user && <Link href="/bookings">{tr('My bookings')}</Link>}
      {user && <Link href="/account">{tr('My profiles')}</Link>}
      {user && <Link href="/partner">{tr('Temple partner')}</Link>}
      {hasRole('SUPER_ADMIN') && <Link href="/admin">{tr('Admin')}</Link>}
    </>
  );
  const auth = user ? (
    <button className="btn-ghost whitespace-nowrap !py-2" onClick={async () => { await logout(); router.push('/'); }}>{tr('Sign out')}</button>
  ) : (
    <Link href="/login" className="btn-primary whitespace-nowrap !px-4 !py-2">{tr('Sign in')}</Link>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-maroon/15 bg-ivory/95 backdrop-blur">
      <div className={`mx-auto flex items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-8 sm:py-3 ${wide ? 'max-w-6xl' : 'max-w-none'}`}>
        <Logo />
        <nav aria-label="Main" className={`hidden items-center xl:flex [&>a]:rounded-full [&>a]:py-2 [&>a]:text-charcoal [&>a:hover]:bg-maroon-soft ${wide
          ? 'ml-auto gap-0.5 whitespace-nowrap text-[15px] [&>a]:px-3'
          : 'min-w-0 flex-1 justify-center text-center text-[13px] leading-tight [&>a]:px-3'}`}>
          {links}
        </nav>
        <div className={`ml-auto flex shrink-0 items-center gap-2 ${wide ? 'xl:ml-0' : ''}`}>
          <span className="hidden sm:inline-flex"><LanguagePicker compact={!wide} /></span>
          <ThemeToggle />
          <span className="hidden sm:inline-flex">{auth}</span>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className={`grid h-11 w-11 place-items-center rounded-full border border-maroon/30 bg-surface text-charcoal xl:hidden`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Mobile" className={`max-h-[75vh] overflow-y-auto border-t border-maroon/15 bg-ivory px-4 pb-5 pt-2 xl:hidden`}>
          <div className="flex flex-col text-lg [&>a]:border-b [&>a]:border-maroon/10 [&>a]:py-3.5 [&>a]:text-charcoal">{links}</div>
          <div className="mt-4 flex flex-col gap-3 sm:hidden">
            <LanguagePicker id="kvl-lang-m" full />
            {auth}
          </div>
        </nav>
      )}
    </header>
  );
}

/** Small Back button shown on every inner page. */
export function BackButton() {
  const { tr } = usePrefs();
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
        {tr('← Back')}
      </button>
    </div>
  );
}

export function Footer() {
  const { tr } = usePrefs();
  return (
    <footer className="mt-24 border-t border-maroon/15">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-8 px-5 py-10 text-[15px] text-charcoal-muted sm:px-8">
        <div className="flex flex-col gap-1">
          <span className="font-display text-xl font-bold text-charcoal">Koviloka</span>
          <span>{tr('A product of Entraiot Solutions Pvt Ltd, Chennai')}</span>
          <span>{tr('We are not the official website of any temple.')}</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-maroon">
          <Link href="/#how">{tr('How it works')}</Link>
          <Link href="/offers">{tr('Offers & Festivals')}</Link>
          <Link href="/#faq">{tr('FAQ')}</Link>
          <Link href="/partner/register">{tr('List your temple')}</Link>
          <Link href="/temples">{tr('Temples')}</Link>
        </nav>
      </div>
    </footer>
  );
}

export function RequireLogin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { tr } = usePrefs();
  const path = usePathname();
  if (loading) return <p className="py-20 text-center text-charcoal-muted">{tr('Loading…')}</p>;
  if (!user)
    return (
      <div className="card mx-auto mt-10 max-w-md text-center">
        <h2 className="text-2xl">{tr('Please sign in')}</h2>
        <p className="mt-2 text-charcoal-muted">{tr('You need an account to continue.')}</p>
        <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn-primary mt-6">{tr('Sign in')}</Link>
      </div>
    );
  return <>{children}</>;
}
