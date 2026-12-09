import { useEffect, useRef, useState } from "react";
import { useTheme } from "../theme/ThemeContext";
import { THEMES } from "../theme/themes";

/** 🎨 button in the navbar: pick a colour theme (or night mode) and toggle soft sounds. */
function ThemeSwitcher() {
  const { theme, setTheme, sound, setSound } = useTheme();
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !box.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="theme-switcher" ref={box}>
      <button className="theme-switcher__button" type="button" aria-label="Change theme" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        🎨
      </button>
      {open && (
        <div className="theme-switcher__menu" role="menu">
          <strong>Pick your vibe</strong>
          <div className="theme-switcher__swatches">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === t.id}
                className={`theme-swatch ${theme === t.id ? "theme-swatch--active" : ""}`}
                onClick={() => setTheme(t.id)}
              >
                <span style={{ background: t.swatch }} />
                {t.label}
              </button>
            ))}
          </div>
          <label className="theme-switcher__sound">
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
            Soft sounds &amp; vibration
          </label>
        </div>
      )}
    </div>
  );
}

export default ThemeSwitcher;
