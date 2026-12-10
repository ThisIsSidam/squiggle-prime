import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { DEFAULT_SETTINGS, SquiggleSettings } from "../src/config";
import { HIGHLIGHT_CLASS, LOOK_CLASS, LOOK_VARIABLES, lookClasses, lookVariables, TEXT_COLOR_CLASS } from "../src/look";

const settings = (o: Partial<SquiggleSettings>): SquiggleSettings => ({ ...structuredClone(DEFAULT_SETTINGS), ...o });
const on = (o: Partial<SquiggleSettings> = {}) => settings({ lookEnabled: true, folders: ["Hinglish"], ...o });

describe("lookClasses", () => {
  it("adds nothing while the look is off, so Obsidian's squiggle is left alone", () => {
    expect(lookClasses(on({ lookEnabled: false, textColorEnabled: true, highlightEnabled: true }), "Hinglish/a.md")).toEqual([]);
  });
  it("adds the look class to files in the chosen folders", () => {
    expect(lookClasses(on(), "Hinglish/a.md")).toEqual([LOOK_CLASS]);
    expect(lookClasses(on(), "hinglish/sub/b.md")).toEqual([LOOK_CLASS]);
  });
  it("adds nothing outside the chosen folders, with no folders, or without a file", () => {
    expect(lookClasses(on(), "Other/a.md")).toEqual([]);
    expect(lookClasses(on({ folders: [] }), "Hinglish/a.md")).toEqual([]);
    expect(lookClasses(on(), undefined)).toEqual([]);
  });
  it("treats / as the whole vault", () => {
    expect(lookClasses(on({ folders: ["/"] }), "anywhere/a.md")).toEqual([LOOK_CLASS]);
  });
  it("adds the text color and highlight classes when those toggles are on", () => {
    expect(lookClasses(on({ textColorEnabled: true }), "Hinglish/a.md")).toEqual([LOOK_CLASS, TEXT_COLOR_CLASS]);
    expect(lookClasses(on({ highlightEnabled: true }), "Hinglish/a.md")).toEqual([LOOK_CLASS, HIGHLIGHT_CLASS]);
    expect(lookClasses(on({ textColorEnabled: true, highlightEnabled: true }), "Hinglish/a.md")).toEqual([
      LOOK_CLASS,
      TEXT_COLOR_CLASS,
      HIGHLIGHT_CLASS,
    ]);
  });
  it("uses the plugin's CSS prefix", () => {
    for (const c of [LOOK_CLASS, TEXT_COLOR_CLASS, HIGHLIGHT_CLASS]) expect(c).toMatch(/^squiggle-prime-/);
  });
});

describe("lookVariables", () => {
  it("maps the settings to CSS values", () => {
    const vars = lookVariables(
      settings({ underlineStyle: "dotted", underlineColor: "#3366ff", underlineThickness: 3, textColor: "#112233", highlightColor: "#ffee00" }),
    );
    expect(vars).toEqual({
      "--squiggle-prime-underline-line": "underline",
      "--squiggle-prime-underline-style": "dotted",
      "--squiggle-prime-underline-color": "#3366ff",
      "--squiggle-prime-underline-thickness": "3px",
      "--squiggle-prime-text-color": "#112233",
      "--squiggle-prime-highlight-color": "#ffee00",
    });
  });
  it("turns the underline off for the none style, keeping a valid style value", () => {
    const vars = lookVariables(settings({ underlineStyle: "none" }));
    expect(vars["--squiggle-prime-underline-line"]).toBe("none");
    expect(vars["--squiggle-prime-underline-style"]).toBe("solid");
  });
  it("sets exactly the variables listed in LOOK_VARIABLES", () => {
    expect(Object.keys(lookVariables(DEFAULT_SETTINGS)).sort()).toEqual([...LOOK_VARIABLES].sort());
  });
});

describe("styles.css", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

  it("reads every look variable, with the default value as its fallback", () => {
    const defaults = lookVariables(DEFAULT_SETTINGS);
    for (const name of LOOK_VARIABLES) {
      const uses = [...css.matchAll(new RegExp(`var\\(${name},\\s*([^)]+)\\)`, "g"))].map((m) => m[1].trim());
      expect(uses.length, name).toBeGreaterThan(0);
      for (const fallback of uses) expect(fallback, name).toBe(defaults[name]);
    }
  });
  it("styles both spelling and grammar marks, scoped by the look classes", () => {
    for (const pseudo of ["::spelling-error", "::grammar-error"]) {
      expect(css).toContain(`.${LOOK_CLASS} ${pseudo}`);
      expect(css).toContain(`.${LOOK_CLASS}.${TEXT_COLOR_CLASS} ${pseudo}`);
      expect(css).toContain(`.${LOOK_CLASS}.${HIGHLIGHT_CLASS} ${pseudo}`);
    }
  });
  it("never uses !important, so themes and snippets can still override it", () => {
    expect(css).not.toContain("!important");
  });
});
