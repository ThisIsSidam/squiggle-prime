import { MarkdownView, Plugin } from "obsidian";
import type { EditorView } from "@codemirror/view";
import { DEFAULT_SETTINGS, sanitizeSettings, SquiggleSettings } from "./config";
import { refreshEffect, squiggleExtension } from "./extension";
import { isInFolders } from "./folders";
import { LOOK_VARIABLES, lookVariables } from "./look";
import { stripMarkersInElement } from "./reading";
import { SettingsHost, SquiggleSettingTab } from "./settings";

export default class SquigglePrimePlugin extends Plugin implements SettingsHost {
  settings: SquiggleSettings = { ...DEFAULT_SETTINGS, folders: [], markers: [...DEFAULT_SETTINGS.markers] };

  async onload(): Promise<void> {
    this.settings = sanitizeSettings(await this.loadData());

    // Squiggle look: styles.css reads these variables. A popout window has its own <body>.
    this.applyLook();
    this.registerEvent(this.app.workspace.on("window-open", (_workspaceWindow, win) => this.applyLook(win.document)));
    this.register(() => this.clearLook());

    this.addSettingTab(new SquiggleSettingTab(this));
    this.registerEditorExtension(squiggleExtension(() => this.settings));

    // Reading view: hide the marker characters in the rendered text.
    this.registerMarkdownPostProcessor((el, ctx) => {
      const s = this.settings;
      if (s.markers.length === 0 || !s.hideMarkers || !isInFolders(ctx.sourcePath, s.folders)) return;
      stripMarkersInElement(el, s.markers);
    });
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.applyLook();
    this.refreshEditors();
  }

  /** Makes every open markdown editor re-read the settings. */
  refreshEditors(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView) {
        const cm = (leaf.view.editor as unknown as { cm?: EditorView }).cm;
        cm?.dispatch({ effects: refreshEffect.of(null) });
      }
    });
  }

  /** The main window's document and those of any open popout windows. */
  private openDocuments(): Set<Document> {
    const docs = new Set<Document>([this.app.workspace.containerEl.doc]);
    this.app.workspace.iterateAllLeaves((leaf) => docs.add(leaf.view.containerEl.doc));
    return docs;
  }

  /** Sets the look variables on the <body> of `doc`, or of every open window. */
  private applyLook(doc?: Document): void {
    const vars = lookVariables(this.settings);
    for (const d of doc ? [doc] : this.openDocuments()) d.body.setCssProps(vars);
  }

  /** Removes the look variables again (an empty value removes a CSS property). */
  private clearLook(): void {
    const cleared = Object.fromEntries(LOOK_VARIABLES.map((name) => [name, ""]));
    for (const d of this.openDocuments()) d.body.setCssProps(cleared);
  }
}
