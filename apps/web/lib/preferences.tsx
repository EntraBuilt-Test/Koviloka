'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ALL_LANGUAGES, RTL_LANGUAGES } from './languages';
import { MESSAGES, type Messages } from './messages';

type Theme = 'light' | 'dark';
type Prefs = {
  theme: Theme;
  toggleTheme: () => void;
  lang: string;
  setLang: (code: string) => void;
  t: Messages;
  /** true when the chosen language has no translation yet (English is shown) */
  pending: boolean;
  langName: string;
};
const Ctx = createContext<Prefs | null>(null);

// Browser storage can be missing or blocked; never let that break the page.
const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { window.localStorage.setItem(k, v); } catch { /* ignore */ } };

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    const savedTheme = read('kvl_theme');
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    setTheme(savedTheme === 'dark' || (!savedTheme && prefersDark) ? 'dark' : 'light');
    const savedLang = read('kvl_lang');
    if (savedLang && ALL_LANGUAGES.some((l) => l.code === savedLang)) setLangState(savedLang);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const translated = !!MESSAGES[lang];
    document.documentElement.lang = translated ? lang : 'en';
    document.documentElement.dir = translated && RTL_LANGUAGES.has(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      write('kvl_theme', next);
      return next;
    });
  }, []);

  const setLang = useCallback((code: string) => {
    setLangState(code);
    write('kvl_lang', code);
  }, []);

  const found = ALL_LANGUAGES.find((l) => l.code === lang);
  return (
    <Ctx.Provider
      value={{
        theme, toggleTheme, lang, setLang,
        t: MESSAGES[lang] ?? MESSAGES.en,
        pending: !MESSAGES[lang],
        langName: found?.name ?? lang,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function usePrefs() {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePrefs must be inside PreferencesProvider');
  return c;
}

/** Runs before the page paints so dark mode doesn't flash white. */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem('kvl_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;
