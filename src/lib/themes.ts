export type ThemePaletteId =
  | "bosque"
  | "oceano"
  | "terracota"
  | "lavanda"
  | "oliva"
  | "grafito";

export interface ThemePaletteOption {
  id: ThemePaletteId;
  nombre: string;
  descripcion: string;
  primaryHex: string;
  warmHex: string;
  bgHex: string;
}

export const SIGFAF_THEMES: ThemePaletteOption[] = [
  {
    id: "bosque",
    nombre: "Hogar Pino",
    descripcion: "Verde pino y terracota sobre lino cálido (clásico)",
    primaryHex: "#2d6a57",
    warmHex: "#c2653c",
    bgHex: "#faf7f2"
  },
  {
    id: "oceano",
    nombre: "Costa Azul",
    descripcion: "Azul marino calmo y coral cálido sobre brisa clara",
    primaryHex: "#1d5d7a",
    warmHex: "#d96b43",
    bgHex: "#f4f8fb"
  },
  {
    id: "terracota",
    nombre: "Otoño Cálido",
    descripcion: "Terracota hogareño y verde salvia sobre arena",
    primaryHex: "#b8522d",
    warmHex: "#4a6b48",
    bgHex: "#fbf7f2"
  },
  {
    id: "lavanda",
    nombre: "Lavanda Suave",
    descripcion: "Ciruela suave y durazno sobre marfil claro",
    primaryHex: "#63468a",
    warmHex: "#c86d51",
    bgHex: "#faf8fc"
  },
  {
    id: "oliva",
    nombre: "Jardín Oliva",
    descripcion: "Verde oliva natural y miel tostada sobre pergamino",
    primaryHex: "#4d6b3c",
    warmHex: "#c47b2b",
    bgHex: "#f8f8f2"
  },
  {
    id: "grafito",
    nombre: "Grafito Clásico",
    descripcion: "Pizarra elegante y ámbar sobre gris perla",
    primaryHex: "#334155",
    warmHex: "#c97a2b",
    bgHex: "#f8fafc"
  }
];

export const PALETTE_STORAGE_KEY = "sigfaf_palette";
export const MODE_STORAGE_KEY = "sigfaf_theme";
export const THEME_CHANGE_EVENT = "sigfaf:theme-change";

export function isValidPaletteId(value: string | null): value is ThemePaletteId {
  return SIGFAF_THEMES.some((t) => t.id === value);
}

export function getStoredPalette(): ThemePaletteId {
  if (typeof window === "undefined") return "bosque";
  const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY);
  return isValidPaletteId(saved) ? saved : "bosque";
}

export function getStoredDarkMode(): boolean {
  if (typeof window === "undefined") return true;
  const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
  if (saved === "light") return false;
  return true;
}

export function applyThemePalette(palette: ThemePaletteId): void {
  if (typeof window === "undefined") return;
  if (palette === "bosque") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", palette);
  }
  window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function applyDarkMode(isDark: boolean): void {
  if (typeof window === "undefined") return;
  document.documentElement.classList.toggle("dark", isDark);
  window.localStorage.setItem(MODE_STORAGE_KEY, isDark ? "dark" : "light");
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}
