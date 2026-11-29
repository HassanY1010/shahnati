'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LOCALE, type SupportedLocale } from '@shahnati/shared';
import { dictionaries, getDirection, type AppDictionary } from '@/lib/i18n/dictionaries';

interface LocaleContextValue {
  locale: SupportedLocale;
  dir: 'rtl' | 'ltr';
  dict: AppDictionary;
  toggleLocale: () => void;
  setLocale: (next: SupportedLocale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<SupportedLocale>(DEFAULT_LOCALE);
  const dir = getDirection(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dir,
      dict: dictionaries[locale],
      toggleLocale: () => setLocale((prev) => (prev === 'ar' ? 'en' : 'ar')),
      setLocale,
    }),
    [locale, dir],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within LocaleProvider');
  }
  return ctx;
}
