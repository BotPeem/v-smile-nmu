import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type AppLang = 'th' | 'en';

interface LanguageContextValue {
  lang: AppLang;
  isEn: boolean;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  t: (th: string, en: string) => string;
}

const STORAGE_KEY = 'nmu_smile_lang';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'th',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (th) => th,
});

function readInitialLang(): AppLang {
  if (typeof window === 'undefined') return 'th';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'th') return saved;
  } catch {
    // ignore storage errors
  }
  return 'th';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(readInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'th' ? 'en' : 'th'));
  }, []);

  const t = useCallback(
    (th: string, en: string) => (lang === 'en' ? en : th),
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isEn: lang === 'en',
        setLang,
        toggleLang,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
