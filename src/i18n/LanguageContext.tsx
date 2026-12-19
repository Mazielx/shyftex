/**
 * The app is Spanish-only.
 *
 * This used to be an ES/EN i18n layer with a persisted preference and a visible
 * toggle. The product decided the phone app does not mix languages: the website
 * keeps its own ES/EN toggle, the app does not. So there is no dictionary, no
 * `language`, no `setLanguage` and no `AsyncStorage` read anymore:
 * `translate()` always returns the Spanish already written in the screens.
 *
 * `t()` is kept (and therefore `LocalizedText`) so twenty screens do not have to
 * be rewritten: the text still flows through here, it is just now the identity
 * function.
 */

import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Platform } from 'react-native';

/**
 * Interpolates `{placeholders}` without touching the rest of the string.
 *
 * A missing value returns the original `{placeholder}` rather than "undefined",
 * and data coming from the user or from a provider is never translated.
 */
export function translate(value: string, values?: Record<string, string | number>): string {
  if (!values) return value;
  return value.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}

type LanguageContextValue = {
  t: (value: string, values?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  t: (value) => value,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // `t` is stable: depending on no state, the screens that consume it do not
  // re-render because of the context.
  const value = useMemo(() => ({ t: translate }), []);

  useEffect(() => {
    // Web build only: declare the document as Spanish for screen readers. No
    // preference is persisted anywhere.
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = 'es';
    }
  }, []);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
