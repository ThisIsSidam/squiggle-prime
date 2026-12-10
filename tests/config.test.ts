import { describe, it, expect } from "vitest";
import { DEFAULT_SETTINGS, sanitizeSettings } from "../src/config";

describe("sanitizeSettings", () => {
  it("returns defaults for missing data, without sharing the folders array", () => {
    const s = sanitizeSettings(null);
    expect(s).toEqual(DEFAULT_SETTINGS);
    s.folders.push("x");
    expect(DEFAULT_SETTINGS.folders).toEqual([]);
  });
  it("keeps valid saved values", () => {
    const saved = {
      folders: ["A", "B/C"],
      markers: ["/", "~"],
      hideMarkers: false,
      bold: false,
      italic: false,
      capitalized: false,
      spellcheckSentenceStart: true,
      lookEnabled: true,
      underlineStyle: "dotted",
      underlineColor: "#3366ff",
      underlineThickness: 3,
      textColorEnabled: true,
      textColor: "#112233",
      highlightEnabled: true,
      highlightColor: "#ffee00",
    };
    expect(sanitizeSettings(saved)).toEqual(saved);
  });
  it("falls back to defaults for invalid values", () => {
    const s = sanitizeSettings({ markers: ["ab"], hideMarkers: "no", folders: "Hinglish", bold: "yes", italic: "yes" });
    expect(s.markers).toEqual([]);
    expect(s.hideMarkers).toBe(true);
    expect(s.folders).toEqual([]);
    expect(s.bold).toBe(true);
    expect(s.italic).toBe(true);
  });
  it("drops non-string folder entries", () => {
    expect(sanitizeSettings({ folders: ["A", 3, null, "B"] }).folders).toEqual(["A", "B"]);
  });
  it("defaults to no markers", () => {
    expect(DEFAULT_SETTINGS.markers).toEqual([]);
    expect(sanitizeSettings(null).markers).toEqual([]);
  });
  it("keeps a saved _ marker: there is no legacy default to reset", () => {
    expect(sanitizeSettings({ markers: ["_"] }).markers).toEqual(["_"]);
  });
  it("does not migrate Squiggle Remover's 0.1.0 keys", () => {
    const s = sanitizeSettings({ marker: "/", marked: false, underscore: false, markers: ["~"] });
    expect(s.markers).toEqual(["~"]);
    expect(sanitizeSettings({ marker: "/" }).markers).toEqual([]);
    for (const k of ["marker", "marked", "underscore"]) expect(k in s).toBe(false);
  });
  it("keeps only valid, unique marker characters", () => {
    expect(sanitizeSettings({ markers: ["/", "ab", 5, "/", "~"] }).markers).toEqual(["/", "~"]);
    expect(sanitizeSettings({ markers: [] }).markers).toEqual([]);
    expect(sanitizeSettings({ markers: "/" }).markers).toEqual([]);
    expect(sanitizeSettings({ markers: ["ab"] }).markers).toEqual([]);
  });
  it("turns the italic rule on by default", () => {
    expect(DEFAULT_SETTINGS.italic).toBe(true);
  });
  it("hides markers by default", () => {
    expect(DEFAULT_SETTINGS.hideMarkers).toBe(true);
  });
  it("leaves the squiggle look off by default", () => {
    expect(DEFAULT_SETTINGS.lookEnabled).toBe(false);
    expect(DEFAULT_SETTINGS.textColorEnabled).toBe(false);
    expect(DEFAULT_SETTINGS.highlightEnabled).toBe(false);
    expect(DEFAULT_SETTINGS.underlineStyle).toBe("wavy");
    expect(DEFAULT_SETTINGS.underlineThickness).toBe(1);
  });
  it("uses #rrggbb defaults for every color", () => {
    for (const c of [DEFAULT_SETTINGS.underlineColor, DEFAULT_SETTINGS.textColor, DEFAULT_SETTINGS.highlightColor]) {
      expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  it("keeps valid colors and stores them in lower case", () => {
    const s = sanitizeSettings({ underlineColor: "#AABBCC", textColor: "#010203", highlightColor: "#fFfFfF" });
    expect(s.underlineColor).toBe("#aabbcc");
    expect(s.textColor).toBe("#010203");
    expect(s.highlightColor).toBe("#ffffff");
  });
  it("falls back to the default for colors that are not #rrggbb", () => {
    for (const bad of ["red", "#abc", "#aabbccdd", "aabbcc", "#gggggg", " #aabbcc", 0xaabbcc, null]) {
      const s = sanitizeSettings({ underlineColor: bad, textColor: bad, highlightColor: bad });
      expect(s.underlineColor).toBe(DEFAULT_SETTINGS.underlineColor);
      expect(s.textColor).toBe(DEFAULT_SETTINGS.textColor);
      expect(s.highlightColor).toBe(DEFAULT_SETTINGS.highlightColor);
    }
  });
  it("accepts the six underline styles only", () => {
    for (const style of ["wavy", "dotted", "dashed", "solid", "double", "none"]) {
      expect(sanitizeSettings({ underlineStyle: style }).underlineStyle).toBe(style);
    }
    for (const bad of ["Wavy", "groove", "", 1, null]) {
      expect(sanitizeSettings({ underlineStyle: bad }).underlineStyle).toBe("wavy");
    }
  });
  it("accepts a whole-number thickness from 1 to 4 only", () => {
    for (const n of [1, 2, 3, 4]) expect(sanitizeSettings({ underlineThickness: n }).underlineThickness).toBe(n);
    for (const bad of [0, 5, 2.5, -1, "2", NaN, Infinity, null]) {
      expect(sanitizeSettings({ underlineThickness: bad }).underlineThickness).toBe(1);
    }
  });
  it("falls back to defaults for look toggles that are not booleans", () => {
    const s = sanitizeSettings({ lookEnabled: "yes", textColorEnabled: 1, highlightEnabled: null });
    expect(s.lookEnabled).toBe(false);
    expect(s.textColorEnabled).toBe(false);
    expect(s.highlightEnabled).toBe(false);
  });
});
