import { beforeEach, describe, expect, it, vi } from "vitest";

const notices = vi.hoisted(() => [] as string[]);
vi.mock("obsidian", () => ({
  Notice: class {
    constructor(message: string) {
      notices.push(message);
    }
  },
  PluginSettingTab: class {
    containerEl = {};
    refreshDomState(): void {}
    constructor(
      public app: unknown,
      public plugin: unknown,
    ) {}
  },
  Setting: class {},
  Plugin: class {},
}));

import { DEFAULT_SETTINGS } from "../src/config";
import { SettingsHost, SquiggleSettingTab } from "../src/settings";

type Control = {
  type: string;
  key: string;
  validate?: (v: string) => string | void;
  options?: Record<string, string>;
  min?: number;
  max?: number;
  step?: number;
  displayFormat?: (v: number) => string;
};
type Def = { name: string; control?: Control; render?: (s: unknown, g: unknown) => void; visible?: unknown };
type Group = { type: "group"; heading?: string; items: Def[]; visible?: unknown };

function setup() {
  const host = { app: {}, settings: structuredClone(DEFAULT_SETTINGS), saveSettings: vi.fn(async () => {}) };
  const tab = new SquiggleSettingTab(host as unknown as SettingsHost);
  const top = tab.getSettingDefinitions() as unknown as (Def | Group)[];
  const defs = top.flatMap((d) => ("type" in d && d.type === "group" ? d.items : [d as Def]));
  const byName = (name: string): Def => defs.find((d) => d.name === name) as Def;
  const lookGroup = top.find((d): d is Group => "type" in d && d.type === "group" && d.heading === "Squiggle look");
  return { host, tab, defs, byName, lookGroup };
}

const LOOK_ROWS: [string, string, string][] = [
  ["Change squiggle look", "toggle", "lookEnabled"],
  ["Underline style", "dropdown", "underlineStyle"],
  ["Underline color", "color", "underlineColor"],
  ["Underline thickness", "slider", "underlineThickness"],
  ["Color the misspelled word", "toggle", "textColorEnabled"],
  ["Text color", "color", "textColor"],
  ["Highlight the misspelled word", "toggle", "highlightEnabled"],
  ["Highlight color", "color", "highlightColor"],
];

beforeEach(() => {
  notices.length = 0;
});

describe("getSettingDefinitions", () => {
  it("lists every setting by name", () => {
    const { defs } = setup();
    const names = defs.map((d) => d.name);
    for (const n of ["Folders", "Marker characters", "Hide markers", "Capitalized words", "Bold text", "Italic text"]) {
      expect(names).toContain(n);
    }
    expect(names.some((n) => /first word of a sentence/i.test(n))).toBe(true);
  });
  it("uses the right control type and key for each setting", () => {
    const { byName } = setup();
    expect(byName("Folders").control).toMatchObject({ type: "textarea", key: "folders" });
    expect(byName("Marker characters").control).toMatchObject({ type: "text", key: "markers" });
    expect(byName("Italic text").control).toMatchObject({ type: "toggle", key: "italic" });
    expect(byName("Bold text").control).toMatchObject({ type: "toggle", key: "bold" });
    expect(byName("Capitalized words").control).toMatchObject({ type: "toggle", key: "capitalized" });
    expect(byName("Hide markers").control).toMatchObject({ type: "toggle", key: "hideMarkers" });
  });
  it("validates the markers field: letters are rejected, symbols and empty are accepted", () => {
    const { byName } = setup();
    const validate = byName("Marker characters").control?.validate as (v: string) => string | void;
    expect(validate("a/")).toEqual(expect.stringContaining("Markers must be"));
    expect(validate("/~")).toBeFalsy();
    expect(validate("")).toBeFalsy();
  });
});

describe("getControlValue / setControlValue", () => {
  it("reads settings as control values", () => {
    const { host, tab } = setup();
    host.settings.folders = ["A", "B"];
    host.settings.markers = ["/", "~"];
    expect(tab.getControlValue("folders")).toBe("A\nB");
    expect(tab.getControlValue("markers")).toBe("/~");
    expect(tab.getControlValue("italic")).toBe(true);
  });
  it("saves folders, markers and toggles through the host", async () => {
    const { host, tab } = setup();
    await tab.setControlValue("folders", "A\n\n B/c ");
    expect(host.settings.folders).toEqual(["A", "B/c"]);
    await tab.setControlValue("markers", "/~");
    expect(host.settings.markers).toEqual(["/", "~"]);
    await tab.setControlValue("markers", "");
    expect(host.settings.markers).toEqual([]);
    await tab.setControlValue("bold", false);
    expect(host.settings.bold).toBe(false);
    expect(host.saveSettings).toHaveBeenCalledTimes(4);
  });
  it("ignores invalid markers and unknown keys without saving", async () => {
    const { host, tab } = setup();
    await tab.setControlValue("markers", "ab");
    await tab.setControlValue("nonsense", true);
    expect(host.settings.markers).toEqual([]);
    expect(host.saveSettings).not.toHaveBeenCalled();
  });
  it("shows a notice once when a native marker is newly added", async () => {
    const { tab } = setup();
    await tab.setControlValue("markers", "_");
    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain("_");
    await tab.setControlValue("markers", "_/");
    expect(notices).toHaveLength(1);
  });
});

describe("marker warning row", () => {
  it("is visible only while there is a warning", async () => {
    const { tab } = setup();
    const row = tab.getSettingDefinitions().find((d) => (d as Def).render && (d as Def).name === "Marker warning") as unknown as Def & { visible?: () => boolean };
    expect(row.visible?.()).toBe(false);
    await tab.setControlValue("markers", "_");
    expect(row.visible?.()).toBe(true);
  });
  it("updates in place and hides again when the native marker is removed", async () => {
    const { tab } = setup();
    const row = tab.getSettingDefinitions().find((d) => (d as Def).render && (d as Def).name === "Marker warning") as unknown as Def;
    expect(row).toBeDefined();
    const stub = { setName: vi.fn().mockReturnThis(), setDesc: vi.fn().mockReturnThis(), settingEl: { toggleClass: vi.fn(), addClass: vi.fn() } };
    (row.render as (s: unknown, g: unknown) => void)(stub, {});

    await tab.setControlValue("markers", "_");
    expect(String(stub.setDesc.mock.lastCall?.[0])).toContain("_");
    expect(stub.settingEl.toggleClass).toHaveBeenLastCalledWith("squiggle-prime-hidden", false);

    await tab.setControlValue("markers", "/");
    expect(stub.settingEl.toggleClass).toHaveBeenLastCalledWith("squiggle-prime-hidden", true);
  });
});

describe("Squiggle look section", () => {
  it("is a group headed Squiggle look, holding every look row in order", () => {
    const { lookGroup } = setup();
    expect(lookGroup).toBeDefined();
    expect(lookGroup?.items.map((d) => d.name)).toEqual(["Compatibility note", ...LOOK_ROWS.map(([name]) => name)]);
  });
  it("uses the right control type and key for each look row", () => {
    const { byName } = setup();
    for (const [name, type, key] of LOOK_ROWS) expect(byName(name).control, name).toMatchObject({ type, key });
  });
  it("offers the six underline styles and a 1 to 4 px slider", () => {
    const { byName } = setup();
    expect(Object.keys(byName("Underline style").control?.options ?? {})).toEqual(["wavy", "dotted", "dashed", "solid", "double", "none"]);
    expect(byName("Underline thickness").control).toMatchObject({ min: 1, max: 4, step: 1 });
    expect(byName("Underline thickness").control?.displayFormat?.(3)).toBe("3 px");
  });
  it("always renders every look row (no visible predicate)", () => {
    const { lookGroup } = setup();
    expect(lookGroup?.visible).toBeUndefined();
    for (const d of lookGroup?.items ?? []) expect(d.visible, d.name).toBeUndefined();
  });
  it("reads the look settings as control values", () => {
    const { tab } = setup();
    expect(tab.getControlValue("lookEnabled")).toBe(false);
    expect(tab.getControlValue("underlineStyle")).toBe("wavy");
    expect(tab.getControlValue("underlineColor")).toBe(DEFAULT_SETTINGS.underlineColor);
    expect(tab.getControlValue("underlineThickness")).toBe(1);
    expect(tab.getControlValue("highlightColor")).toBe(DEFAULT_SETTINGS.highlightColor);
  });
  it("saves valid look values through the host", async () => {
    const { host, tab } = setup();
    await tab.setControlValue("lookEnabled", true);
    await tab.setControlValue("underlineStyle", "dotted");
    await tab.setControlValue("underlineColor", "#3366FF");
    await tab.setControlValue("underlineThickness", 3);
    await tab.setControlValue("textColorEnabled", true);
    await tab.setControlValue("textColor", "#112233");
    await tab.setControlValue("highlightEnabled", true);
    await tab.setControlValue("highlightColor", "#ffee00");
    expect(host.settings).toMatchObject({
      lookEnabled: true,
      underlineStyle: "dotted",
      underlineColor: "#3366ff",
      underlineThickness: 3,
      textColorEnabled: true,
      textColor: "#112233",
      highlightEnabled: true,
      highlightColor: "#ffee00",
    });
    expect(host.saveSettings).toHaveBeenCalledTimes(8);
  });
  it("ignores invalid look values without saving", async () => {
    const { host, tab } = setup();
    await tab.setControlValue("lookEnabled", "yes");
    await tab.setControlValue("underlineStyle", "groove");
    await tab.setControlValue("underlineColor", "red");
    await tab.setControlValue("textColor", "#abc");
    await tab.setControlValue("underlineThickness", 5);
    await tab.setControlValue("underlineThickness", 2.5);
    expect(host.settings).toEqual(DEFAULT_SETTINGS);
    expect(host.saveSettings).not.toHaveBeenCalled();
  });
});
