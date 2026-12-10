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
    nombre: "Santuario Pino",
    descripcion: "Bosque obsidiana, salvia y oro cobre bruñido (firma SIGFAF)",
    primaryHex: "#4ea886",
    warmHex: "#d69e54",
    bgHex: "#0b120f"
  },
  {
    id: "oceano",
    nombre: "Costa Nórdica",
    descripcion: "Pizarra petróleo y ámbar dorado de alta calma",
    primaryHex: "#e0b063",
    warmHex: "#5f949b",
    bgHex: "#0e1517"
  },
  {
    id: "terracota",
    nombre: "Tierra y Cobre",
    descripcion: "Obsidiana espresso y terracota cálido editorial",
    primaryHex: "#d86928",
    warmHex: "#e5a962",
    bgHex: "#100d0a"
  },
  {
    id: "lavanda",
    nombre: "Velvet Ciruela",
    descripcion: "Ciruela nocturna suave y durazno dorado",
    primaryHex: "#9b72cf",
    warmHex: "#dc8a58",
    bgHex: "#120d17"
  },
  {
    id: "oliva",
    nombre: "Jardín Oliva",
    descripcion: "Madera oscura, hoja de olivo y miel tostada",
    primaryHex: "#7db35d",
    warmHex: "#d49446",
    bgHex: "#15120e"
  },
  {
    id: "grafito",
    nombre: "Obsidiana Suiza",
    descripcion: "Minimalismo negro puro y contraste blanco nítido",
    primaryHex: "#fafafa",
    warmHex: "#d99a4e",
    bgHex: "#050608"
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
