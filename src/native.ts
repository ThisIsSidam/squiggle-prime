/** Single characters Markdown already gives a meaning: italics (`_`, `*`), inline code and inline math. */
export const NATIVE_MARKERS: readonly string[] = ["_", "*", "`", "$"];

/** The markers in `markers` that Markdown already uses, in input order. */
export function nativeMarkersIn(markers: readonly string[]): string[] {
  return markers.filter((m) => NATIVE_MARKERS.includes(m));
}

/** Warning for markers that override Markdown's own meaning, or null when none of them do. */
export function nativeMarkerWarning(markers: readonly string[]): string | null {
  const native = nativeMarkersIn(markers);
  if (native.length === 0) return null;
  const list = native.map((m) => `“${m}”`).join(", ");
  const plural = native.length > 1;
  return (
    `Heads up: ${list} already ${plural ? "have meanings" : "has a meaning"} in Markdown, and using ${plural ? "them" : "it"} ` +
    "as a marker overrides that. Marked text is shown without that formatting in the editor, but Reading view may still " +
    "show Obsidian's own formatting, which the plugin cannot undo."
  );
}

/** The warning to show when `next` adds a native marker that `previous` did not have, else null. */
export function newNativeMarkerWarning(previous: readonly string[], next: readonly string[]): string | null {
  const before = nativeMarkersIn(previous);
  return nativeMarkersIn(next).some((m) => !before.includes(m)) ? nativeMarkerWarning(next) : null;
}
