import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/nunito";
import "./theme/primitives.css";
import "./theme/themes.css";
import "./app.css";
import { App } from "./App";
import { DEFAULT_THEME, isThemeId } from "./theme/presets";

// Only curated presets may ever be applied (URL param > saved > default). Anything else is discarded.
const fromUrl = new URLSearchParams(location.search).get("theme");
const saved = localStorage.getItem("atelier-theme");
const theme = isThemeId(fromUrl) ? fromUrl : isThemeId(saved) ? saved : DEFAULT_THEME;
if (!isThemeId(saved)) localStorage.removeItem("atelier-theme");
document.documentElement.dataset.theme = theme;

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
