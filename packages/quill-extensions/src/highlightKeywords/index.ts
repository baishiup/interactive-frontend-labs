import type Quill from "quill";
import "./styles.css";

type QuillInstance = InstanceType<typeof Quill>;

export function getKeywordIndices(text: string, keyword: string) {
  if (!keyword) return [];
  const indices: number[] = [];
  let cursor = text.indexOf(keyword);
  while (cursor !== -1) {
    indices.push(cursor);
    cursor = text.indexOf(keyword, cursor + keyword.length);
  }
  return indices;
}

export function getSearchableText(ops: Array<{ insert?: unknown }>) {
  return ops
    .map((op) => {
      if (typeof op.insert === "string") return op.insert;
      if (op.insert) return "\uFFFC";
      return "";
    })
    .join("");
}

export class HighlightKeywords {
  private quill: QuillInstance;
  private container: HTMLElement;
  private timer = 0;
  private keywords: string[] = [];

  constructor(quill: QuillInstance) {
    this.quill = quill;
    this.container = this.quill.addContainer("ql-highlight-keywords-layer");
    this.quill.on("editor-change", () => this.run(this.keywords));
  }

  run(words: string[]) {
    this.keywords = words.filter(Boolean);
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.renderHighlights(), 120);
  }

  clear() {
    this.keywords = [];
    this.container.replaceChildren();
  }

  private renderHighlights() {
    this.container.replaceChildren();
    const ops = (this.quill.getContents().ops ?? []) as Array<{
      insert?: unknown;
    }>;
    const text = getSearchableText(ops);

    for (const keyword of this.keywords) {
      for (const index of getKeywordIndices(text, keyword)) {
        const bounds = this.quill.getBounds(index, keyword.length);
        if (!bounds) continue;
        const marker = document.createElement("span");
        marker.className = "ql-highlight-keywords-marker";
        marker.style.left = `${bounds.left}px`;
        marker.style.top = `${bounds.top}px`;
        marker.style.width = `${Math.max(bounds.width, 2)}px`;
        marker.style.height = `${bounds.height}px`;
        this.container.append(marker);
      }
    }
  }
}
