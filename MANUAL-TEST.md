# Manual test in Obsidian

The unit tests cover the text rules, folder matching, settings and the look's classes and variables. They
cannot prove that Obsidian's Chromium honors `spellcheck="false"` on the marked ranges, or that the
`::spelling-error` rules restyle the squiggle, so run this once in a real vault.

## Install

1. `npm install && npm run build`
2. Copy `main.js`, `manifest.json` and `styles.css` into `<your vault>/.obsidian/plugins/squiggle-prime/`
3. Obsidian → Settings → Community plugins → turn off Restricted mode → enable **Squiggle Prime**
4. Make sure spellcheck is on: Settings → Editor → **Spellcheck**
5. Settings → Squiggle Prime → Folders → add a folder, e.g. `Hinglish`
6. Same page → Marker characters → type `/`

## Checklist

Create `Hinglish/test.md` and type (or paste) this on separate lines:

```
mujhe /kal subah office jana hai/ aur wahan Rahul se milna hai
**bhai** kya haal hai
*yaar* aur _dost_ aaye
teh quick brown fox
```

- [ ] `kal subah office jana hai`, `Rahul`, `bhai`, `yaar` and `dost` have **no** red squiggles.
- [ ] `**bhai**` is still bold and `*yaar*` / `_dost_` are still italic: in the editor once the cursor leaves the word, and in Reading view.
- [ ] The plain typo `teh` **does** keep its squiggle, and so do unmarked Hinglish words like `mujhe`, `aur`, `wahan`, `milna`.
- [ ] Same result in **Live Preview** and in **Source mode**.
- [ ] Type a new unmarked word (`bhaiya`) and it gets a squiggle; wrap it as `/bhaiya/` and the squiggle disappears (this checks that an already-existing squiggle is cleared).
- [ ] Put the same text in a note **outside** the folder: squiggles stay everywhere.
- [ ] Settings toggles take effect immediately, with no reload: turn off Capitalized / Bold / Italic and the matching squiggles come back; turn on "Still spellcheck the first word of a sentence" and `Rahul` at the start of a line gets a squiggle again if misspelled (e.g. `Rahull`).
- [ ] Empty the Folders box: no squiggles are removed anywhere. Enter `/`: they are removed in every note.
- [ ] No default marker: on a fresh install the **Marker characters** field is empty and `/kal/` keeps its squiggles. Set it to `/`, then `/kal office/` loses its squiggles; `and/or` is unaffected. Clear the field and they come back. Try an invalid marker (a letter), click away, and confirm the field reverts with a notice.
- [ ] Several markers: set it to `/~|`, then `/a/`, `~b~` and `|c|` all lose their squiggles.
- [ ] Hide markers (Live Preview): with the cursor elsewhere, `/kal office/` shows as plain `kal office` with no slashes and no italics; click into the word and the slashes reappear; move away and they hide again. 
- [ ] Source mode: the markers are always visible.
- [ ] Reading view: `/kal office/` shows `kal office` without slashes; `https://example.com/a/b` and code blocks are unchanged.
- [ ] Turn **Hide markers** off: markers stay visible everywhere (re-open the note for Reading view).
- [ ] Warning: set **Marker characters** to `_` and a warning appears under the field (and a notice once). The marked word shows plain in the editor; in Reading view Obsidian may still show italics. Set it to `/` and the warning goes away.
- [ ] Fresh settings: Prime does not read Squiggle Remover's settings. On first enable, Folders and Marker characters are empty and the look is off.
- [ ] Settings search (Obsidian 1.13+): searching "italic", "marker" or "underline" in Settings finds this plugin's options.
- [ ] Reload Obsidian: settings (including the marker) persist.

## Squiggle look

Use the same `Hinglish/test.md`, with Capitalized, Bold and Italic on and the marker `/`. The typo `teh` and
words like `mujhe` keep a squiggle; those are the marks to watch.

- [ ] With **Change squiggle look** off (the default), every squiggle looks exactly as it did before the plugin was installed.
- [ ] Turn it on: with the default settings the mark is still a red wavy line (close to the native one).
- [ ] Each option changes the mark, with no reload:
  - [ ] Underline style: dotted, dashed, solid and double each show; None removes the line.
  - [ ] Underline color: pick blue and the line turns blue.
  - [ ] Underline thickness: 1 to 4 px visibly changes the line (not much difference may show for wavy).
  - [ ] Color the misspelled word: `teh` turns the text color; turn it off and it goes back.
  - [ ] Highlight the misspelled word: `teh` gets a see-through background in the highlight color, readable in light and dark themes.
- [ ] Same result in **Live Preview** and in **Source mode**.
- [ ] A note **outside** the folders keeps the native red squiggle, also in a second editor opened side by side.
- [ ] Suppressed words (`kal subah office jana hai`, `Rahul`, `bhai`, `yaar`, `dost`) show **no** mark at all.
- [ ] `**bhai**` is still bold and `*yaar*` / `_dost_` are still italic.
- [ ] A misspelled word inside bold text (with Bold text off, e.g. `**tehh**`) shows the custom mark and stays bold.
- [ ] Changing settings updates every open editor without a reload, including one in a popout window (drag a tab out of the main window).
- [ ] Turn the plugin off under Community plugins: every squiggle goes back to the native look. Turn it on again: the look returns.
- [ ] Reload Obsidian: the look settings persist.

## Mobile (experimental)

Install the three files into the vault's `.obsidian/plugins/squiggle-prime/` on the device (or sync them), enable the plugin, add a folder and a marker, then repeat the squiggle checks above in the mobile editor, and the Squiggle look checks (iOS needs 17.4 or later). Note whether squiggles disappear on marked, capitalized, bold and italic text (the system keyboard does the spellchecking, so this is the main thing to learn) and whether the settings screen is usable.

## If squiggles do not disappear

Open the developer console (Ctrl+Shift+I) → Elements, inspect a marked word, and check it sits inside a
`<span spellcheck="false">`. If it does and the squiggle still shows, Chromium is not honoring the attribute
on inline spans in this Obsidian version; tell me and we will pick another approach.

## If the squiggle look does not change

1. Developer console → Elements: the note's `.cm-editor` element should have the class `squiggle-prime-look`
   (and `squiggle-prime-text-color` / `squiggle-prime-highlight` when those are on), and `<body>` should
   have the `--squiggle-prime-…` variables in its `style` attribute.
2. If the classes and variables are there but the mark does not change, test the CSS on its own: turn the
   plugin's look off, and add this snippet under Settings → Appearance → CSS snippets:

   ```css
   body { --sp-test: blue; }
   .markdown-source-view ::spelling-error {
     text-decoration: underline dotted 2px var(--sp-test);
     background-color: rgba(255, 0, 0, 0.15);
   }
   ```

   - Blue dotted line on a pink background: the CSS works, so the problem is in the plugin.
   - Dotted and pink, but not blue: variables set on `<body>` do not reach the squiggle. The fix is preset
     colors instead of color pickers (see the design's fallback).
   - No change: this Obsidian version cannot restyle the squiggle with CSS.

