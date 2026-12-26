import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getItemAsync, setItemAsync } from '../storage/secureStore';

type Language = 'en' | 'te';
interface I18nValue {
  language: Language;
  toggle: () => void;
  t: (english: string, telugu: string) => string;
}
const Ctx = createContext<I18nValue | null>(null);
const LANG_KEY = 'staff.preferred-language';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // Internal staff/ops tooling defaults to English, switchable to Telugu at any time.
  const [language, setLanguage] = useState<Language>('en');
  useEffect(() => {
    getItemAsync(LANG_KEY).then((saved) => {
      if (saved === 'en' || saved === 'te') setLanguage(saved);
    });
  }, []);
  const value = useMemo<I18nValue>(
    () => ({
      language,
      toggle: () => {
        const next = language === 'en' ? 'te' : 'en';
        setLanguage(next);
        setItemAsync(LANG_KEY, next);
      },
      t: (english, telugu) => (language === 'en' ? english : telugu),
    }),
    [language],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const value = useContext(Ctx);
  if (!value) throw new Error('I18nProvider required');
  return value;
}
