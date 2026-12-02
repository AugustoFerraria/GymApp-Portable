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
import { darkColors, lightColors } from './design';

export const ThemeContext = createContext({
  isDark: true,
  colors: darkColors,
  loadingTheme: true,
  toggleTheme: () => {},
  setDark: (_bool) => {},
});

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);
  const [loadingTheme, setLoadingTheme] = useState(true);
  const currentTheme = useRef(true);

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
    () => ({ isDark, colors: isDark ? darkColors : lightColors, loadingTheme, toggleTheme, setDark }),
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
