import { Editor, MarkdownFileInfo, MarkdownView, Notice, Plugin, TFile } from "obsidian";
import { findTarget, makeBlockId } from "./block";

export default class MeaningfulEmbedIdsPlugin extends Plugin {
  async onload() {
    this.addCommand({
      id: "copy-block-embed",
      name: "Copy block embed",
      editorCallback: (editor: Editor, ctx: MarkdownView | MarkdownFileInfo) => {
        void this.copy(editor, ctx.file, true);
      },
    });

    this.addCommand({
      id: "copy-block-link",
      name: "Copy block link",
      editorCallback: (editor: Editor, ctx: MarkdownView | MarkdownFileInfo) => {
        void this.copy(editor, ctx.file, false);
      },
    });

    this.addCommand({
      id: "add-block-id",
      name: "Add block ID",
      editorCallback: (editor: Editor) => {
        const result = this.ensureBlockId(editor);
        if (result) {
          new Notice(
            result.created
              ? `Added ^${result.id}`
              : `Block already has ^${result.id}`
          );
        }
      },
    });
  }

  private async copy(editor: Editor, file: TFile | null, embed: boolean) {
    const result = this.ensureBlockId(editor);
    if (!result) return;

    if (!file) {
      new Notice(`Added ^${result.id}`);
      return;
    }

    // Lets Obsidian pick the link text, so it follows the vault's link format
    // settings and stays unambiguous when two notes share a name.
    const link = this.app.fileManager.generateMarkdownLink(
      file,
      "",
      `#^${result.id}`
    );
    await navigator.clipboard.writeText(embed ? `!${link}` : link);
    new Notice(embed ? "Block embed copied" : "Block link copied");
  }

  /**
   * Makes sure the block under the cursor has an ID, adding one if needed.
   * Returns null (after telling the user why) when the block can't take one.
   */
  private ensureBlockId(editor: Editor): { id: string; created: boolean } | null {
    const cursor = editor.getCursor();
    const lines = editor.getValue().split("\n");
    const target = findTarget(lines, cursor.line);

    if (!target.ok) {
      new Notice(target.reason);
      return null;
    }
    if (target.existingId) {
      return { id: target.existingId, created: false };
    }

    const text = editor.getValue();
    let id = makeBlockId(lines[target.firstLine]);
    while (text.includes(`^${id}`)) id = makeBlockId(lines[target.firstLine]);

    const line = lines[target.line];
    editor.replaceRange(
      ` ^${id}`,
      { line: target.line, ch: line.replace(/\s+$/, "").length },
      { line: target.line, ch: line.length }
    );
    // Keep the cursor where it was instead of letting it ride past the new ID.
    editor.setCursor(cursor);

    return { id, created: true };
  }
}
