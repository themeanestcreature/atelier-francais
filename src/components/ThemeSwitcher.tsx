import { useEffect, useState } from "react";
import { THEME_PRESETS, DEFAULT_THEME, isThemeId, type ThemeId } from "../theme/presets";
import "../theme/primitives.css";
import "../theme/themes.css";
import "./ThemeSwitcher.css";

const STORAGE_KEY = "atelier-theme";

/** Read a stored theme, but only if it is one of the curated presets. */
function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  const active = document.documentElement.dataset.theme; // already validated in main.tsx
  if (isThemeId(active)) return active;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return isThemeId(stored) ? stored : DEFAULT_THEME;
}

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
}

/**
 * Theme picker restricted to the curated, WCAG-AA-verified presets.
 * There is intentionally no free-form colour input: every selectable theme
 * has passed scripts/build_themes.py (>= 4.5:1 for all text/background pairs).
 */
export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemeId>(readStoredTheme);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  return (
    <fieldset className="theme-switcher">
      <legend>Thème</legend>
      <div className="theme-switcher__grid" role="radiogroup">
        {THEME_PRESETS.map((p) => (
          <label key={p.id} className="theme-switcher__option" data-selected={p.id === theme}>
            <input
              type="radio"
              name="atelier-theme"
              value={p.id}
              checked={p.id === theme}
              onChange={() => setTheme(p.id)}
            />
            <span className="theme-switcher__swatch" aria-hidden="true">
              {p.swatch.map((c) => <span key={c} style={{ background: c }} />)}
            </span>
            <span className="theme-switcher__name">{p.name}</span>
            <span className="theme-switcher__mode">{p.mode === "dark" ? "Sombre" : "Clair"}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
