import { isInFolders } from "./folders";

/**
 * The squiggle is drawn by the browser's spellchecker, not by an element on the page, so it can only
 * be restyled through the CSS `::spelling-error` and `::grammar-error` pseudo-elements. The rules live
 * in styles.css: the editor extension puts the classes below on each editor's root, and the plugin
 * passes the chosen values to those rules as CSS variables.
 */

export const UNDERLINE_STYLES = ["wavy", "dotted", "dashed", "solid", "double", "none"] as const;
export type UnderlineStyle = (typeof UNDERLINE_STYLES)[number];

export const MIN_THICKNESS = 1;
export const MAX_THICKNESS = 4;

export interface LookSettings {
  /** Off leaves Obsidian's squiggle untouched. */
  lookEnabled: boolean;
  underlineStyle: UnderlineStyle;
  underlineColor: string;
  /** Whole pixels, MIN_THICKNESS to MAX_THICKNESS. */
  underlineThickness: number;
  textColorEnabled: boolean;
  textColor: string;
  highlightEnabled: boolean;
  highlightColor: string;
}

export const DEFAULT_LOOK: LookSettings = {
  lookEnabled: false,
  underlineStyle: "wavy",
  underlineColor: "#e93147",
  underlineThickness: 1,
  textColorEnabled: false,
  textColor: "#e93147",
  highlightEnabled: false,
  highlightColor: "#ffd000",
};

export const isHexColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

export const isUnderlineStyle = (value: unknown): value is UnderlineStyle =>
  typeof value === "string" && (UNDERLINE_STYLES as readonly string[]).includes(value);

export const isThickness = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= MIN_THICKNESS && value <= MAX_THICKNESS;

/** The look keys of saved data, type-checked: anything invalid falls back to its default. */
export function sanitizeLook(r: Record<string, unknown>): LookSettings {
  const bool = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);
  const color = (value: unknown, fallback: string): string => (isHexColor(value) ? value.toLowerCase() : fallback);

  return {
    lookEnabled: bool(r.lookEnabled, DEFAULT_LOOK.lookEnabled),
    underlineStyle: isUnderlineStyle(r.underlineStyle) ? r.underlineStyle : DEFAULT_LOOK.underlineStyle,
    underlineColor: color(r.underlineColor, DEFAULT_LOOK.underlineColor),
    underlineThickness: isThickness(r.underlineThickness) ? r.underlineThickness : DEFAULT_LOOK.underlineThickness,
    textColorEnabled: bool(r.textColorEnabled, DEFAULT_LOOK.textColorEnabled),
    textColor: color(r.textColor, DEFAULT_LOOK.textColor),
    highlightEnabled: bool(r.highlightEnabled, DEFAULT_LOOK.highlightEnabled),
    highlightColor: color(r.highlightColor, DEFAULT_LOOK.highlightColor),
  };
}

export const LOOK_CLASS = "squiggle-prime-look";
export const TEXT_COLOR_CLASS = "squiggle-prime-text-color";
export const HIGHLIGHT_CLASS = "squiggle-prime-highlight";

/** The classes for the editor showing `path`: none while the look is off or the file is outside the folders. */
export function lookClasses(settings: LookSettings & { folders: string[] }, path: string | undefined): string[] {
  if (!settings.lookEnabled || !path || !isInFolders(path, settings.folders)) return [];
  const classes = [LOOK_CLASS];
  if (settings.textColorEnabled) classes.push(TEXT_COLOR_CLASS);
  if (settings.highlightEnabled) classes.push(HIGHLIGHT_CLASS);
  return classes;
}

export const LOOK_VARIABLES = [
  "--squiggle-prime-underline-line",
  "--squiggle-prime-underline-style",
  "--squiggle-prime-underline-color",
  "--squiggle-prime-underline-thickness",
  "--squiggle-prime-text-color",
  "--squiggle-prime-highlight-color",
] as const;
export type LookVariable = (typeof LOOK_VARIABLES)[number];

/** The CSS variables that styles.css reads. */
export function lookVariables(settings: LookSettings): Record<LookVariable, string> {
  const none = settings.underlineStyle === "none";
  return {
    "--squiggle-prime-underline-line": none ? "none" : "underline",
    // `none` is not a text-decoration-style; the line is off anyway, so any valid style will do.
    "--squiggle-prime-underline-style": none ? "solid" : settings.underlineStyle,
    "--squiggle-prime-underline-color": settings.underlineColor,
    "--squiggle-prime-underline-thickness": `${settings.underlineThickness}px`,
    "--squiggle-prime-text-color": settings.textColor,
    "--squiggle-prime-highlight-color": settings.highlightColor,
  };
}
