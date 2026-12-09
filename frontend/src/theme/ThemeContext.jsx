import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { THEMES } from "./themes";

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode - the choice just won't persist */
  }
};

const ThemeContext = createContext({ theme: "rose", setTheme: () => {}, sound: false, setSound: () => {} });

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = read("tt-theme", "rose");
    return THEMES.some((t) => t.id === saved) ? saved : "rose";
  });
  const [sound, setSoundState] = useState(() => read("tt-sound", "off") === "on");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const setTheme = useCallback((id) => {
    setThemeState(id);
    write("tt-theme", id);
  }, []);
  const setSound = useCallback((on) => {
    setSoundState(on);
    write("tt-sound", on ? "on" : "off");
  }, []);

  const value = useMemo(() => ({ theme, setTheme, sound, setSound }), [theme, setTheme, sound, setSound]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
