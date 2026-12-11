# Meaningful Embed IDs

Obsidian's block IDs look like `^a1b2c3`. They work, but they tell you nothing when you meet one later in an embed or a link.

This plugin makes the ID from the block's own words instead:

```markdown
- The best design is invisible ^the-best-design-k3x9
```

So an embed reads like what it points to:

```markdown
![[Design notes#^the-best-design-k3x9]]
```

## Commands

| Command | What it does |
| --- | --- |
| **Copy block embed** | Adds an ID to the block under the cursor and copies `![[Note#^id]]` |
| **Copy block link** | Adds an ID to the block under the cursor and copies `[[Note#^id]]` |
| **Add block ID** | Adds the ID and copies nothing |

If the block already has an ID, the plugin reuses it.

No hotkeys are set by default. Assign your own in **Settings → Hotkeys**.

## How the ID is made

The first three words of the block, lowercased and joined with dashes, followed by four random characters so two similar blocks never clash. List markers, checkboxes, heading hashes, quote markers and link syntax are ignored.

Obsidian only allows Latin letters, digits and dashes in a block ID. Text in other scripts gets the four random characters on their own.

## Good to know

- In a paragraph that runs over several lines, the ID goes at the end of the last line, where Obsidian expects it.
- Links follow your vault's link format settings, and stay unambiguous when two notes share a name.
- Code blocks and tables are skipped. The plugin tells you when it skips one.
- Nothing runs in the background. The plugin does nothing until you run a command.

## Install

Search for **Meaningful Embed IDs** in **Settings → Community plugins**.

## License

[MIT](LICENSE)
