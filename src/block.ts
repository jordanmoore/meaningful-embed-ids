/**
 * Pure text logic: no Obsidian imports, so it can be tested on its own.
 */

const QUOTE_PREFIX = /^(?:\s*>)+\s?/;
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s/;
const HEADING = /^\s{0,3}#{1,6}\s/;
const FENCE = /^\s*(?:```|~~~)/;
const TABLE_ROW = /^\s*\|/;
// Obsidian block IDs are Latin letters, digits and dashes, at the end of a block.
const EXISTING_ID = /(?:^|\s)\^([A-Za-z0-9-]+)\s*$/;

export type Target =
  | { ok: true; line: number; firstLine: number; existingId: string | null }
  | { ok: false; reason: string };

function inner(line: string): string {
  return line.replace(QUOTE_PREFIX, "");
}

function isQuoted(line: string): boolean {
  return QUOTE_PREFIX.test(line);
}

function startsOwnBlock(line: string): boolean {
  const text = inner(line);
  return (
    LIST_ITEM.test(text) ||
    HEADING.test(text) ||
    FENCE.test(text) ||
    TABLE_ROW.test(text)
  );
}

/**
 * Works out which line the block ID belongs on. List items and headings are
 * one-line blocks. A paragraph can span several lines, and its ID has to sit
 * at the end of the last one.
 */
export function findTarget(lines: string[], cursorLine: number): Target {
  const current = lines[cursorLine] ?? "";

  if (inner(current).trim() === "") {
    return { ok: false, reason: "Nothing on this line to add a block ID to" };
  }

  let inFence = false;
  for (let i = 0; i < cursorLine; i++) {
    if (FENCE.test(inner(lines[i]))) inFence = !inFence;
  }
  if (inFence || FENCE.test(inner(current))) {
    return { ok: false, reason: "Block IDs can't be added inside a code block" };
  }

  if (TABLE_ROW.test(inner(current))) {
    return { ok: false, reason: "Block IDs can't be added inside a table" };
  }

  let first = cursorLine;
  let last = cursorLine;

  if (!startsOwnBlock(current)) {
    const quoted = isQuoted(current);
    const continues = (line: string | undefined): boolean =>
      line !== undefined &&
      inner(line).trim() !== "" &&
      isQuoted(line) === quoted &&
      !startsOwnBlock(line);

    while (continues(lines[last + 1])) last++;
    while (first > 0 && continues(lines[first - 1])) first--;
  }

  const match = lines[last].match(EXISTING_ID);
  return {
    ok: true,
    line: last,
    firstLine: first,
    existingId: match ? match[1] : null,
  };
}

/**
 * Derives a short, readable block ID from the block's text: the first three
 * words, slugified, plus a 4-character random suffix to avoid collisions.
 *
 *   "The best design is invisible" → "the-best-design-a3k9"
 *   "- [ ] Remember to check logs" → "remember-to-check-f2x1"
 *
 * Text with no Latin letters or digits falls back to the suffix alone,
 * because Obsidian block IDs only allow Latin letters, digits and dashes.
 */
export function makeBlockId(lineText: string, random: () => number = Math.random): string {
  const cleaned = lineText
    .replace(EXISTING_ID, "")
    .replace(/^[\s>]*(?:[-*+]|\d+[.)])\s*/, "") // list and blockquote markers
    .replace(/^[\s>]+/, "") // blockquote markers on a plain paragraph
    .replace(/^#+\s*/, "") // heading hashes
    .replace(/^\[.\]\s+/, "") // any single-character checkbox
    .replace(/!?\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, "$1") // wikilinks → text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // markdown links → text
    .replace(/[*_~`]+/g, "") // bold, italic, strikethrough, code
    .trim();

  const slug = cleaned
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .slice(0, 3)
    .join("-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 20)
    .replace(/-$/, "");

  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(random() * chars.length)];
  }

  return slug ? `${slug}-${suffix}` : suffix;
}
