# Squiggle Prime

An Obsidian plugin that removes red spellcheck squiggles from words you choose, only in the folders you choose,
and lets you change how the remaining squiggles look. Useful when you write English mixed with Hinglish (or any
language the spellchecker doesn't know) and don't want every word underlined, while real typos in ordinary
English still get flagged.

Squiggle Prime replaces Squiggle Remover: it has all of Remover's features, plus the squiggle look.

Works on desktop, and (experimentally) on mobile; see [Limitations](#limitations).

## What it does

In notes inside the configured folders, it stops the spellchecker underlining:

| Rule | Example | Toggle |
|------|---------|--------|
| Marked text | `/kal office jana hai/`, with a marker character you choose | Marker characters |
| Capitalized words | `Rahul`, `Mumbai` | Capitalized words |
| Bold text | `**bhai**` | Bold text |
| Italic text | `*bhai*` or `_bhai_` | Italic text |

Bold and italic text always keep their normal formatting; those toggles only decide whether squiggles are
removed from them. Only text wrapped in a marker you add is shown without formatting.

Everything else is still spellchecked, so real typos in ordinary prose are still flagged.
Optionally, capitalized words at the start of a sentence can be spellchecked again.

Your notes are never modified; the plugin only tells the editor to skip spellchecking certain ranges.

## Squiggle look

Turn on **Change squiggle look** to restyle the spellchecker's mark on the misspelled words that remain, for
example a blue dotted underline, colored text or a highlight instead of the red wavy line. It applies in the
editor (Live Preview and Source mode), only in notes inside the configured folders. It is off by default, and
while it is off Obsidian's squiggle is left exactly as it is.

It never changes how Markdown renders: `**bold**` stays bold and `*italic*` stays italic. Words whose
squiggles are removed by the rules above get no mark at all.

## Settings

- **Folders**: one per line, relative to the vault root, subfolders included, case-insensitive.
  Empty means the plugin does nothing; `/` means the whole vault.
- **Marker characters**: optional, empty by default. The characters you wrap text in; type `/~|` to use `/word/`,
  `~word~` and `|word|` all at once (up to 8 markers, each used on its own). Each must be one punctuation or
  symbol character (not a letter, digit or space). A marker inside a word (`and/or`, `snake_case`) or in a
  URL is ignored. If you pick a character Markdown already uses (`_`, `*`, `` ` `` or `$`), the plugin warns
  you that it overrides Markdown's meaning for that character.
- **Hide markers** (on by default): the marker characters are hidden and the word is shown with no
  formatting of its own. In Live Preview they reappear while your cursor is on the word (like Obsidian's own
  `**bold**` markers); Source mode always shows the raw text; Reading view strips them when a note is
  opened. Only your marker characters are hidden; Markdown's own `**bold**` etc. are never touched.
- Toggles for capitalized, bold and italic text, plus "Still spellcheck the first word of a sentence".
- **Squiggle look** section:
  - **Change squiggle look** (off by default).
  - **Underline style**: wavy, dotted, dashed, solid, double, or none (no line).
  - **Underline color** and **Underline thickness** (1–4 px).
  - **Color the misspelled word**, with a **Text color**.
  - **Highlight the misspelled word**, with a **Highlight color**. The highlight is semi-transparent so the
    text stays readable in light and dark themes.

Spellcheck itself must be turned on in Obsidian (Settings → Editor → Spellcheck).

## Installation

From the community plugins list (once listed): Settings → Community plugins → Browse, search for
"Squiggle Prime", then Install and Enable.

## Privacy

The plugin runs entirely offline. It makes no network requests, collects no telemetry, needs no account, and
reads or writes nothing outside your vault (apart from its own settings file in the plugin folder).

## Limitations

- **Mobile is experimental.** The plugin loads on Obsidian mobile, but spellcheck there is done by the system
  keyboard, and it is untested whether the keyboard honors the plugin's `spellcheck="false"`.
- It works by telling the editor to skip spellchecking the marked ranges (`spellcheck="false"`). This was
  verified in Obsidian's Live Preview on desktop; it relies on the editor honoring that attribute.
- Prefer a marker Markdown doesn't use (`/`, `~`, `|`). With `_` or `*`, the plugin shows the marked word plain
  in the editor, but in Reading view Obsidian itself still renders it as italics, which the plugin cannot undo.
- In Reading view, markers are only hidden when the marked text sits in a single piece of text. A marked phrase
  that contains other formatting (e.g. `/Rahul **ji**/`) keeps its markers there; the editor handles it fine.
- Very long lines (over 10,000 characters) are skipped.
- **The squiggle look cannot change fonts** (family, size, weight or italics). The squiggle is drawn by the
  browser engine, and the CSS that restyles it (`::spelling-error`) only allows colors, backgrounds and the
  underline. One look applies to both spelling and grammar marks; in practice the system spellchecker rarely
  reports grammar.
- The look applies in the editor only. Reading view has no spellcheck, so there is nothing to restyle.
  Underlines drawn by other plugins (such as LanguageTool) are not changed.
- On mobile, whether the system keyboard's spellcheck marks can be restyled is untested. iOS needs 17.4 or later.

## Development

```
npm install
npm run build      # produces main.js
npm test           # unit tests (text rules, folder matching, settings, decoration planning, squiggle look)
npm run typecheck
npm run dev        # rebuild on change
```

See `MANUAL-TEST.md` for the in-Obsidian checklist, and
`docs/superpowers/specs/2026-12-02-squiggle-prime-design.md` for how it works.

## License

[MIT](LICENSE) © Anshu Kumar Singh
