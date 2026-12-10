import { DEFAULT_LOOK, LookSettings, sanitizeLook } from "./look";
import { isValidMarker, MAX_MARKERS, SpanOptions } from "./spans";

export interface SquiggleSettings extends SpanOptions, LookSettings {
  folders: string[];
  /** Hide marker characters in Live Preview and Reading view (Live Preview shows them while the cursor is on them). */
  hideMarkers: boolean;
}

export const DEFAULT_SETTINGS: SquiggleSettings = {
  folders: [],
  markers: [],
  hideMarkers: true,
  bold: true,
  italic: true,
  capitalized: true,
  spellcheckSentenceStart: false,
  ...DEFAULT_LOOK,
};

function sanitizeMarkers(value: unknown): string[] {
  const list: unknown[] = Array.isArray(value) ? value : [];
  return [...new Set(list.filter((m): m is string => typeof m === "string" && isValidMarker(m)))].slice(0, MAX_MARKERS);
}

/** Turns whatever was saved in data.json into valid settings: wrong types and invalid values fall back to defaults. */
export function sanitizeSettings(raw: unknown): SquiggleSettings {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const bool = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);

  return {
    folders: Array.isArray(r.folders) ? r.folders.filter((f): f is string => typeof f === "string") : [],
    markers: sanitizeMarkers(r.markers),
    hideMarkers: bool(r.hideMarkers, DEFAULT_SETTINGS.hideMarkers),
    bold: bool(r.bold, DEFAULT_SETTINGS.bold),
    italic: bool(r.italic, DEFAULT_SETTINGS.italic),
    capitalized: bool(r.capitalized, DEFAULT_SETTINGS.capitalized),
    spellcheckSentenceStart: bool(r.spellcheckSentenceStart, DEFAULT_SETTINGS.spellcheckSentenceStart),
    ...sanitizeLook(r),
  };
}
