import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { cleanPath, isPublicPath, languageOfPath } from "../seo/site";

export type AppLanguage = "en" | "fr";

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  /** A visitor whose browser is not in French reads the French home page: the English one can be offered. */
  suggestEnglish: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "subwatch-language";

function savedLanguage(): AppLanguage | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "fr" || saved === "en" ? saved : null;
  } catch {
    return null;
  }
}

const browserLanguage = (): AppLanguage => (typeof navigator !== "undefined" && !navigator.language?.toLowerCase().startsWith("fr") ? "en" : "fr");

/**
 * A choice made by the visitor always wins. Without one, the app and the sign-in pages follow the browser. A public page
 * opens in French for everybody, so that its address always shows the same text, to people and to search engines alike.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState<AppLanguage | null>(savedLanguage);
  const isPublic = isPublicPath(pathname);
  const [current, setCurrent] = useState<AppLanguage>(() => languageOfPath(pathname) ?? (isPublic ? "fr" : browserLanguage()));
  const language = languageOfPath(pathname) ?? chosen ?? (isPublic ? current : browserLanguage());

  // Someone who has seen the app in English goes on in English on the public pages.
  useEffect(() => { if (!isPublic || cleanPath(pathname) === "/en") setCurrent(cleanPath(pathname) === "/en" ? "en" : browserLanguage()); }, [isPublic, pathname]);
  useEffect(() => { document.documentElement.lang = language; }, [language]);

  const setLanguage = useCallback((next: AppLanguage) => {
    setChosen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The preference still works for the current session when storage is unavailable.
    }
    // The home page has one address in each language.
    const path = cleanPath(window.location.pathname);
    if (path === "/en" && next === "fr") navigate("/", { replace: true, preventScrollReset: true });
    if (path === "/" && next === "en") navigate("/en", { replace: true, preventScrollReset: true });
  }, [navigate]);

  // Never in the pages written by the build: Node has a language of its own, and it is not the one of the visitor.
  const suggestEnglish = !import.meta.env.SSR && !chosen && language === "fr" && cleanPath(pathname) === "/" && browserLanguage() === "en";
  const value = useMemo(() => ({ language, setLanguage, suggestEnglish }), [language, setLanguage, suggestEnglish]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within a LanguageProvider");
  return context;
}
