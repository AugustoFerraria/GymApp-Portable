import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getThemePreference,
  saveThemePreference,
} from './themePreferenceRepository';

export const ThemeContext = createContext({
  isDark: false,
  loadingTheme: true,
  toggleTheme: () => {},
  setDark: (_bool) => {},
});

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);
  const [loadingTheme, setLoadingTheme] = useState(true);
  const currentTheme = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await getThemePreference();
        if (active && saved !== null) {
          currentTheme.current = saved;
          setIsDark(saved);
        }
      } catch (error) {
        console.warn('No se pudo leer la preferencia de tema.', error);
      } finally {
        if (active) setLoadingTheme(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const setDark = useCallback((bool) => {
    const desired = Boolean(bool);
    if (currentTheme.current === desired) return;
    currentTheme.current = desired;
    setIsDark(desired);
    saveThemePreference(desired).catch(error => {
      console.warn('No se pudo guardar la preferencia de tema.', error);
    });
  }, []);

  const toggleTheme = useCallback(() => setDark(!currentTheme.current), [setDark]);

  const value = useMemo(
    () => ({ isDark, loadingTheme, toggleTheme, setDark }),
    [isDark, loadingTheme, toggleTheme, setDark]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
