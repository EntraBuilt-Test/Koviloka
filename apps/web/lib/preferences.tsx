'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ALL_LANGUAGES, RTL_LANGUAGES } from './languages';
import { MESSAGES, type Messages } from './messages';
import { UI } from './ui';
type Theme = 'light' | 'dark';
type Prefs = {
  theme: Theme;
  toggleTheme: () => void;
  lang: string;
  setLang: (code: string) => void;
  t: Messages;
  tr: (english: string) => string;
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
    // The site ALWAYS opens in light. Dark lasts only for this tab's visit (sessionStorage),
    // so a new visit, a new tab or a shared link is light again.
    try { window.localStorage.removeItem('kvl_theme'); } catch { /* ignore */ }
    let savedTheme: string | null = null;
    try { savedTheme = window.sessionStorage.getItem('kvl_theme'); } catch { /* ignore */ }
    setTheme(savedTheme === 'dark' ? 'dark' : 'light');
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
      try { window.sessionStorage.setItem('kvl_theme', next); } catch { /* ignore */ }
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
        tr: (english: string) => UI[lang]?.[english] ?? english,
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
export const THEME_BOOT_SCRIPT = `try{var t=sessionStorage.getItem('kvl_theme');if(t==='dark')document.documentElement.classList.add('dark')}catch(e){}`;
