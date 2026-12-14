// Colour themes and the seasonal look, both chosen in admin → Theme & season.
// The colours themselves live in globals.css under [data-palette="…"]; this file only names them.

export const paletteIds = ["blush", "peony", "frost", "classic"] as const;
export type PaletteId = (typeof paletteIds)[number];

export const snowAmounts = ["light", "medium", "heavy"] as const;
export type SnowAmount = (typeof snowAmounts)[number];

export type ThemeSettings = {
  palette: PaletteId;
  winter: {
    /** Master switch for the winter look. */
    on: boolean;
    /** Falling snow over the page (hidden for visitors who ask for reduced motion). */
    snow: boolean;
    snowAmount: SnowAmount;
    /** Frosted edge and icy tint on the home hero photo. */
    frost: boolean;
    /** Line shown in the top bar while winter is on. Empty hides it. */
    banner: string;
  };
};

export const palettes: { id: PaletteId; name: string; text: string; swatches: string[] }[] = [
  { id: "blush", name: "Rose blush", text: "Soft pink pages, rose buttons and a deep berry footer.", swatches: ["#fff6f7", "#fbe1e7", "#c43d68", "#5b1f3b"] },
  { id: "peony", name: "Peony pink", text: "Brighter and bolder: hot-pink buttons on blush, plum footer.", swatches: ["#fff5f9", "#ffdcea", "#d63a7f", "#4a1838"] },
  { id: "frost", name: "Frosted pink", text: "A wintry pink: icy lilac-pink pages, mauve buttons, midnight footer.", swatches: ["#fbf8fc", "#efe8f4", "#b4477c", "#2d2f4a"] },
  { id: "classic", name: "Classic garden", text: "The original Phool Ghor look: cream pages, rose buttons, forest-green footer.", swatches: ["#fffaf3", "#f8efe3", "#b63c58", "#30411b"] },
];

export const defaultTheme: ThemeSettings = {
  palette: "blush",
  winter: {
    on: true,
    snow: true,
    snowAmount: "light",
    frost: true,
    banner: "Winter blooms are here: warm someone's day",
  },
};

export function normalizeTheme(raw: Partial<ThemeSettings> | undefined): ThemeSettings {
  const palette = paletteIds.includes(raw?.palette as PaletteId) ? (raw!.palette as PaletteId) : defaultTheme.palette;
  const winter = { ...defaultTheme.winter, ...raw?.winter };
  if (!snowAmounts.includes(winter.snowAmount)) winter.snowAmount = defaultTheme.winter.snowAmount;
  return { palette, winter };
}
