# Squiggle Prime (release 0.1.0)

## Intent

Squiggle Prime replaces Squiggle Remover. It keeps every Remover feature: it removes spellcheck squiggles from
marked, capitalized, bold and italic text in chosen folders. It adds one thing: the user can change how the
remaining squiggles look. For example, a misspelled word can get a blue dotted underline, a coloured text or a
highlight instead of the red wavy line.

The plugin never changes how Markdown formatting renders. `**bold**` stays bold and `*italic*` stays italic.
Custom markers keep Remover's behaviour: the text is shown plain and the markers are hidden.

## Goals

- **Everything in Squiggle Remover 0.1.1, unchanged:** folders, custom markers (opt-in, plain, hidden in Live
  Preview and stripped in Reading view), the Bold, Italic and Capitalized rules, the sentence-start option, the
  native-marker warning, declarative settings (Obsidian 1.13+) with the `display()` fallback, no regex
  lookbehind, and mobile (experimental).
- **New "Squiggle look" settings** that restyle the spellchecker's error mark in the editor, in Live Preview
  and Source mode.
- **When "Change squiggle look" is off, Obsidian's squiggle is left untouched.** Off is the default.
- **Same folder scope as the removal rules.** The look applies only in the chosen folders, and `/` means the
  whole vault.

## Non-goals

- **Fonts** (family, size, weight, italic). The CSS pseudo-elements this design uses do not allow them. The only
  route to fonts is the plugin running its own word check through Electron (see Approaches, 2). That route is
  parked and may never be built.
- **Reading view.** It has no spellcheck, so there is nothing to restyle.
- **Separate grammar styling.** One look applies to both spelling and grammar marks. Obsidian has no grammar
  checker, and the system spellchecker rarely reports grammar (Hunspell on Linux and Windows never does).
- **Underlines drawn by other plugins**, such as LanguageTool's.
- **Importing Squiggle Remover's settings.** Prime has its own id and starts with fresh settings.
- **Submitting to the community plugin list.** Not for now.
- **Squiggle Remover.** Its repo and its unreleased 0.1.1 branch are left as they are.

## Design

### Repo

- **Location.** New repo at `/home/anshu-ks/Documents/code/tools/squiggle-prime`, with fresh git history and
  `main` as the default branch.
- **Starting point.** Start from Squiggle Remover commit `335c79a` (the tip of `release/0.1.1`, which includes the
  iOS lookbehind fix). Take only the tracked files, using `git archive`.
- **What to drop:**
  - Remover's `docs/superpowers` specs and plans. They stay in Remover's repo.
  - `release-notes/0.1.1.md`.
- **What to keep as is:** `.github/workflows/release.yml`, `esbuild.config.mjs`, `tsconfig.json` and the tests.
- **Rename:**
  - Plugin id `squiggle-prime`, name "Squiggle Prime", version `0.1.0`.
  - `versions.json` becomes `{"0.1.0": "1.4.0"}`. `package.json` and `package-lock.json` take the new name and
    version.
  - The plugin class, and the CSS prefix `squiggle-remover-` → `squiggle-prime-`.
  - Rewrite the README, `MANUAL-TEST.md` and `release-notes/0.1.0.md` for Prime. The README's install section
    describes the community-plugins route only.
- **Creating the GitHub repo and pushing** are outward-facing steps. They need the user's go-ahead.

### Settings cleanup

Remove Remover's 0.1.0 migration from `config.ts` (`isLegacyData`, the legacy `marked`, `underscore` and `marker`
keys, and resetting the old `_` default), along with its tests. Prime has no legacy data. `sanitizeSettings`
still type-checks every key.

### New settings ("Squiggle look" section)

| Key | Control | Default | Meaning |
|---|---|---|---|
| `lookEnabled` | toggle | off | Change squiggle look. Off leaves Obsidian's squiggle alone. |
| `underlineStyle` | dropdown | `wavy` | `wavy`, `dotted`, `dashed`, `solid`, `double` or `none` (no underline). |
| `underlineColor` | color | a red hex | Underline colour. |
| `underlineThickness` | slider, 1–4 px | 1 | Underline thickness. |
| `textColorEnabled` | toggle | off | Colour the misspelled text. |
| `textColor` | color | a hex | Text colour. |
| `highlightEnabled` | toggle | off | Highlight the misspelled text. |
| `highlightColor` | color | a hex | Highlight colour. |

- **Sanitizing.** Colours must be `#rrggbb`. `underlineStyle` must be one of the six values, and
  `underlineThickness` an integer from 1 to 4. Anything else falls back to the default.
- **Rows stay visible.** Every row is always rendered, with no `visible` predicate. Remover found it unverified
  whether Obsidian ever renders a row that starts out hidden.
- **Two settings paths.** In the declarative path, the rows use the `toggle`, `dropdown`, `color` and `slider`
  controls (all 1.13+). In the `display()` fallback, they use `addToggle`, `addDropdown`, `addColorPicker` and
  `addSlider`.

### How the look is applied

The squiggle is drawn by the browser engine. It is not an element on the page, so the only way to style it is
the CSS `::spelling-error` and `::grammar-error` pseudo-elements. Obsidian 1.15.1 runs on Electron 43 / Chrome
150, which supports both. Only a few properties work inside them: `color`, `background-color`,
`text-decoration` and its parts, `text-shadow`, `outline`, `cursor`, `caret-color` and `text-emphasis-color`.

- **Editor classes.** The editor extension adds classes to each editor's root through
  `EditorView.editorAttributes`, using the function form so the classes are recomputed on every update. When
  the look is on and the file is in the chosen folders, it adds `squiggle-prime-look`. It also adds
  `squiggle-prime-text-color` and `squiggle-prime-highlight` when those toggles are on. The existing
  `refreshEffect` already updates every open editor when settings change. A pure function
  `lookClasses(settings, path)` builds the class list.
- **CSS variables.** The plugin sets them on `document.body` with Obsidian's `setCssProps`:
  `--squiggle-prime-underline-line` (`underline` or `none`), `--squiggle-prime-underline-style`,
  `--squiggle-prime-underline-color`, `--squiggle-prime-underline-thickness`, `--squiggle-prime-text-color` and
  `--squiggle-prime-highlight-color`. A pure function `lookVariables(settings)` builds the record. The plugin
  sets the variables on load and on every save, and clears them on unload.
- **Rules.** `styles.css` holds every rule and reads the variables:

  ```css
  .squiggle-prime-look ::spelling-error,
  .squiggle-prime-look ::grammar-error {
    text-decoration-line: var(--squiggle-prime-underline-line);
    text-decoration-style: var(--squiggle-prime-underline-style);
    text-decoration-color: var(--squiggle-prime-underline-color);
    text-decoration-thickness: var(--squiggle-prime-underline-thickness);
  }
  .squiggle-prime-look.squiggle-prime-text-color ::spelling-error, … { color: var(--squiggle-prime-text-color); }
  .squiggle-prime-look.squiggle-prime-highlight ::spelling-error, … { background-color: var(--squiggle-prime-highlight-color); }
  ```

- **Interaction with the removal rules.** Words those rules cover have `spellcheck="false"`. The spellchecker
  never flags them, so they never get the look. Native formatting is untouched, because these pseudo-elements
  cannot change font weight or style.

### Assumptions to verify first (spike, before any code)

The user checks these in Obsidian with a CSS snippet (Settings → Appearance → CSS snippets):

```css
body { --sp-test: blue; }
.markdown-source-view ::spelling-error {
  text-decoration: underline dotted 2px var(--sp-test);
  background-color: rgba(255, 0, 0, 0.15);
}
```

Each result tests one assumption:

1. **The pseudo-element styles the squiggle in Obsidian's editor.** True if the line turns dotted and the word
   gets a pink background.
2. **An ancestor class (`.markdown-source-view`) scopes the rule.** True if the line changes at all.
3. **A `var()` set on `body` resolves inside the pseudo-element.** True if the dotted line is blue, not the text
   colour.
4. **Mobile (optional).** The same checks on Android or iOS through a synced vault.

**If check 3 fails:** use preset colour classes instead of colour pickers, with a dropdown of theme colours
mapped to classes such as `squiggle-prime-underline-blue`.

**If check 1 or 2 fails:** stop and rethink before building.

Also check during implementation that `setCssProps` exists in Obsidian 1.4.0 (the `minAppVersion`). If it does
not, raise `minAppVersion`.

### Tests

- **Unit tests** (TDD) for `sanitizeSettings` on the new keys, for `lookClasses`, and for `lookVariables`. The
  look logic is kept in pure functions so it needs no DOM.
- **All Remover tests stay**, except the 0.1.0 migration tests. `tests/compat.test.ts` keeps guarding against
  lookbehind.
- **`MANUAL-TEST.md`** gets a "Squiggle look" section:
  - Toggling the look off restores the native squiggle.
  - Each option changes the mark.
  - Files outside the chosen folders keep the native squiggle.
  - Suppressed words show no mark.
  - Bold and italic still render as bold and italic.
  - Changing settings updates open editors without a reload.

## Approaches considered

1. **CSS `::spelling-error` / `::grammar-error`, with classes on the editor and variables on `body`
   (chosen).** It styles exactly the words the spellchecker flags, updates live, keeps the right-click
   suggestions working, should work on mobile, and is small. Its cost: no fonts.
2. **The plugin finds misspelled words itself** through `require("electron").webFrame.isWordMisspelled` and wraps
   them in spans. Obsidian runs with `contextIsolation: false`, so this is possible. It gives full styling,
   fonts included. Its costs: desktop only, word splitting must match Chromium's (Hinglish, apostrophes,
   hyphens), one check per visible word while typing, a possible review flag, and it is unverified that the call
   returns real results in Obsidian. Parked.
3. **Preset theme-colour classes and no colour pickers.** No values are set from JS, and the colours follow the
   theme. Kept as the fallback if spike check 3 fails.

## Left to the builder

- The default hex values.
- Setting names, descriptions and section headings.
- Whether the declarative settings use a `group` for the look section.
- How the variables are cleared on unload.
- Exact CSS variable names.
