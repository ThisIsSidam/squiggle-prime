import { Notice, Plugin, PluginSettingTab, Setting, SettingControl, SettingDefinitionItem } from "obsidian";
import { SquiggleSettings } from "./config";
import { parseFolders } from "./folders";
import { isHexColor, isThickness, isUnderlineStyle, MAX_THICKNESS, MIN_THICKNESS, UnderlineStyle } from "./look";
import { nativeMarkerWarning, newNativeMarkerWarning } from "./native";
import { MAX_MARKERS, parseMarkers } from "./spans";

/** What the settings tab needs from the plugin (avoids a circular import of main.ts). */
export interface SettingsHost extends Plugin {
  settings: SquiggleSettings;
  saveSettings(): Promise<void>;
}

type ToggleKey = "hideMarkers" | "capitalized" | "bold" | "italic" | "spellcheckSentenceStart";

const FOLDERS_DESC =
  "Squiggles are only removed in notes inside these folders (subfolders included). " +
  "One folder per line, relative to the vault root. Leave empty to turn the plugin off; use / for the whole vault.";
const FOLDERS_PLACEHOLDER = "Hinglish\nJournal/Notes";

const MARKERS_DESC =
  `Optional. Wrap a word or phrase in one of these characters to remove its squiggles; the text is shown without formatting. ` +
  `Type up to ${MAX_MARKERS} together, e.g. /~| lets you write /word/, ~word~ and |word|. ` +
  "Each must be a punctuation or symbol character (not a letter, digit or space). Leave empty for none.";
const MARKERS_PLACEHOLDER = "None, e.g. /~|";
const MARKERS_ERROR = `Markers must be up to ${MAX_MARKERS} punctuation or symbol characters, such as / ~ or |.`;

/** The toggles, in the order they appear after the marker field. */
const TOGGLES: { key: ToggleKey; name: string; desc: string }[] = [
  {
    key: "hideMarkers",
    name: "Hide markers",
    desc:
      "Hide the marker characters around marked words, and show the word without formatting. In Live Preview they reappear " +
      "while your cursor is on the word; Source mode always shows the raw text. Reading view updates when a note is re-opened.",
  },
  { key: "capitalized", name: "Capitalized words", desc: "Remove squiggles from words that start with a capital letter (names, places)." },
  { key: "bold", name: "Bold text", desc: "Remove squiggles from **bold** text. The text stays bold; this only affects squiggles." },
  { key: "italic", name: "Italic text", desc: "Remove squiggles from *italic* text. The text stays italic; this only affects squiggles." },
  {
    key: "spellcheckSentenceStart",
    name: "Still spellcheck the first word of a sentence",
    desc: "Capitalized words are normally exempt everywhere. Turn this on to check them again at the start of a sentence, list item or heading.",
  },
];

const isToggleKey = (key: string): key is ToggleKey => TOGGLES.some((t) => t.key === key);

type LookToggleKey = "lookEnabled" | "textColorEnabled" | "highlightEnabled";
type LookColorKey = "underlineColor" | "textColor" | "highlightColor";

type LookRow = { name: string; desc: string } & (
  | { type: "toggle"; key: LookToggleKey }
  | { type: "color"; key: LookColorKey }
  | { type: "dropdown"; key: "underlineStyle" }
  | { type: "slider"; key: "underlineThickness" }
);
type LookKey = LookRow["key"];

const LOOK_HEADING = "Squiggle look";
const LOOK_NOTE =
  "This restyles the spellchecker's own squiggle, which relies on browser features that older Obsidian versions only partly support. If your version is unsupported, these settings may have no effect.";

const UNDERLINE_STYLE_LABELS: Record<UnderlineStyle, string> = {
  wavy: "Wavy",
  dotted: "Dotted",
  dashed: "Dashed",
  solid: "Solid",
  double: "Double",
  none: "None",
};

const formatThickness = (value: number): string => `${value} px`;

/** The "Squiggle look" rows, in order. Every row is always shown. */
const LOOK_ROWS: LookRow[] = [
  {
    type: "toggle",
    key: "lookEnabled",
    name: "Change squiggle look",
    desc:
      "Restyle the spellchecker's mark on misspelled words in the folders above, in Live Preview and Source mode. " +
      "Off leaves Obsidian's squiggle as it is. Words whose squiggles are removed never get a mark.",
  },
  {
    type: "dropdown",
    key: "underlineStyle",
    name: "Underline style",
    desc: "The line under a misspelled word. None removes the line, for use with a text color or a highlight.",
  },
  { type: "color", key: "underlineColor", name: "Underline color", desc: "The color of the line." },
  { type: "slider", key: "underlineThickness", name: "Underline thickness", desc: "The thickness of the line, in pixels." },
  { type: "toggle", key: "textColorEnabled", name: "Color the misspelled word", desc: "Show misspelled words in the text color below." },
  { type: "color", key: "textColor", name: "Text color", desc: "Used when Color the misspelled word is on." },
  {
    type: "toggle",
    key: "highlightEnabled",
    name: "Highlight the misspelled word",
    desc: "Give misspelled words a background in the highlight color below.",
  },
  {
    type: "color",
    key: "highlightColor",
    name: "Highlight color",
    desc: "Used when Highlight the misspelled word is on. It is shown semi-transparent so the text stays readable.",
  },
];

const isLookKey = (key: string): key is LookKey => LOOK_ROWS.some((r) => r.key === key);

function lookControl(row: LookRow): SettingControl {
  switch (row.type) {
    case "toggle":
      return { type: "toggle", key: row.key };
    case "color":
      return { type: "color", key: row.key };
    case "dropdown":
      return { type: "dropdown", key: row.key, options: UNDERLINE_STYLE_LABELS };
    case "slider":
      return { type: "slider", key: row.key, min: MIN_THICKNESS, max: MAX_THICKNESS, step: 1, displayFormat: formatThickness };
  }
}

export class SquiggleSettingTab extends PluginSettingTab {
  /** The warning row under the marker field; updated in place so typing never loses focus. */
  private warningSetting: Setting | null = null;

  constructor(private host: SettingsHost) {
    super(host.app, host);
  }

  // ---- Declarative settings (Obsidian 1.13+): searchable in the settings dialog ----

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: "Folders",
        desc: FOLDERS_DESC,
        control: { type: "textarea", key: "folders", placeholder: FOLDERS_PLACEHOLDER, rows: 5 },
      },
      {
        name: "Marker characters",
        desc: MARKERS_DESC,
        control: {
          type: "text",
          key: "markers",
          placeholder: MARKERS_PLACEHOLDER,
          validate: (value) => (parseMarkers(value) === null ? MARKERS_ERROR : undefined),
        },
      },
      {
        // Always rendered (hidden by updateWarning when there is nothing to warn about), so the row
        // exists to be shown in place when a native marker is typed, without re-rendering the tab.
        name: "Marker warning",
        searchable: false,
        visible: () => nativeMarkerWarning(this.host.settings.markers) !== null,
        render: (setting) => this.renderWarning(setting),
      },
      ...TOGGLES.map((t) => ({ name: t.name, desc: t.desc, control: { type: "toggle" as const, key: t.key } })),
      {
        type: "group",
        heading: LOOK_HEADING,
        items: [
          { name: "Compatibility note", searchable: false, render: (setting: Setting) => void setting.setDesc(LOOK_NOTE) },
          ...LOOK_ROWS.map((row) => ({ name: row.name, desc: row.desc, control: lookControl(row) })),
        ],
      },
    ];
  }

  getControlValue(key: string): unknown {
    const settings = this.host.settings;
    if (key === "folders") return settings.folders.join("\n");
    if (key === "markers") return settings.markers.join("");
    return isToggleKey(key) || isLookKey(key) ? settings[key] : undefined;
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const settings = this.host.settings;
    if (key === "folders" && typeof value === "string") {
      settings.folders = parseFolders(value);
    } else if (key === "markers" && typeof value === "string") {
      const parsed = parseMarkers(value);
      if (parsed === null) return; // wait until the field holds valid markers (empty means none)
      // Notify once, when a native marker is newly added, not on every keystroke.
      const notice = newNativeMarkerWarning(settings.markers, parsed);
      if (notice) new Notice(notice);
      settings.markers = parsed;
      this.updateWarning();
    } else if (isToggleKey(key) && typeof value === "boolean") {
      settings[key] = value;
    } else if (!this.setLookValue(key, value)) {
      return;
    }
    await this.host.saveSettings();
  }

  /** Stores a valid look value and returns true; returns false for anything else. */
  private setLookValue(key: string, value: unknown): boolean {
    const settings = this.host.settings;
    const row = LOOK_ROWS.find((r) => r.key === key);
    if (row?.type === "toggle" && typeof value === "boolean") {
      settings[row.key] = value;
    } else if (row?.type === "color" && isHexColor(value)) {
      settings[row.key] = value.toLowerCase();
    } else if (row?.type === "dropdown" && isUnderlineStyle(value)) {
      settings[row.key] = value;
    } else if (row?.type === "slider" && isThickness(value)) {
      settings[row.key] = value;
    } else {
      return false;
    }
    return true;
  }

  private renderWarning(setting: Setting): void {
    this.warningSetting = setting;
    setting.setName("Marker warning");
    setting.settingEl.addClass("squiggle-prime-warning");
    this.updateWarning();
  }

  private updateWarning(): void {
    const setting = this.warningSetting;
    if (!setting) return;
    const text = nativeMarkerWarning(this.host.settings.markers);
    setting.setDesc(text ?? "");
    setting.settingEl.toggleClass("squiggle-prime-hidden", text === null);
    // Re-evaluates the row's `visible` predicate on the 1.13+ settings page. Feature-detected, because
    // the method does not exist on older versions that the manifest still supports.
    (this as { refreshDomState?: () => void }).refreshDomState?.();
  }

  // ---- Imperative fallback for Obsidian older than 1.13 ----

  display(): void {
    const { containerEl } = this;
    const settings = this.host.settings;
    containerEl.empty();
    this.warningSetting = null;

    new Setting(containerEl)
      .setName("Folders")
      .setDesc(FOLDERS_DESC)
      .addTextArea((text) => {
        text
          .setPlaceholder(FOLDERS_PLACEHOLDER)
          .setValue(settings.folders.join("\n"))
          .onChange((value) => this.setControlValue("folders", value));
        text.inputEl.rows = 5;
        text.inputEl.cols = 30;
      });

    new Setting(containerEl)
      .setName("Marker characters")
      .setDesc(MARKERS_DESC)
      .addText((text) => {
        text
          .setPlaceholder(MARKERS_PLACEHOLDER)
          .setValue(settings.markers.join(""))
          .onChange((value) => this.setControlValue("markers", value));
        text.inputEl.size = 10;
        text.inputEl.addEventListener("blur", () => {
          if (parseMarkers(text.inputEl.value) === null) new Notice(MARKERS_ERROR);
          text.inputEl.value = settings.markers.join(""); // revert if invalid, tidy if valid
        });
      });

    this.renderWarning(new Setting(containerEl));

    for (const t of TOGGLES) {
      new Setting(containerEl)
        .setName(t.name)
        .setDesc(t.desc)
        .addToggle((toggle) => toggle.setValue(settings[t.key]).onChange((value) => this.setControlValue(t.key, value)));
    }

    new Setting(containerEl).setName(LOOK_HEADING).setHeading();
    new Setting(containerEl).setDesc(LOOK_NOTE);
    for (const row of LOOK_ROWS) this.displayLookRow(new Setting(containerEl).setName(row.name).setDesc(row.desc), row);
  }

  private displayLookRow(setting: Setting, row: LookRow): void {
    const settings = this.host.settings;
    const save = (value: unknown): Promise<void> => this.setControlValue(row.key, value);
    switch (row.type) {
      case "toggle":
        setting.addToggle((toggle) => toggle.setValue(settings[row.key]).onChange(save));
        break;
      case "color":
        setting.addColorPicker((picker) => picker.setValue(settings[row.key]).onChange(save));
        break;
      case "dropdown":
        setting.addDropdown((dropdown) => dropdown.addOptions(UNDERLINE_STYLE_LABELS).setValue(settings[row.key]).onChange(save));
        break;
      case "slider":
        setting.addSlider((slider) =>
          slider.setLimits(MIN_THICKNESS, MAX_THICKNESS, 1).setValue(settings[row.key]).onChange(save),
        );
        break;
    }
  }
}
