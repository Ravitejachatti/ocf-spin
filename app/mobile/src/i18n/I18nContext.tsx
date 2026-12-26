import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getItemAsync, setItemAsync } from '../storage/secureStore';

type Language = 'en' | 'te';
interface I18nValue {
  language: Language;
  toggle: () => void;
  t: (english: string, telugu: string) => string;
}
const Ctx = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('te');
  useEffect(() => {
    getItemAsync('preferred-language').then((saved) => {
      if (saved === 'en' || saved === 'te') setLanguage(saved);
    });
  }, []);
  const value = useMemo<I18nValue>(() => ({
    language,
    toggle: () => {
      const next = language === 'en' ? 'te' : 'en';
      setLanguage(next);
      setItemAsync('preferred-language', next);
    },
    t: (english, telugu) => language === 'en' ? english : telugu,
  }), [language]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useI18n() {
  const value = useContext(Ctx);
  if (!value) throw new Error('I18nProvider required');
  return value;
}
