import Quill from "quill";
import type Delta from "quill-delta";
import "./styles.css";

type QuillInstance = InstanceType<typeof Quill>;

const EmbedBlot = Quill.import("blots/embed") as any;

export type InlineReferenceData = {
  id: string;
  title: string;
  meta?: string;
};

export type InlineReferenceModuleOptions = {
  onSearchChange: (query: string) => Promise<InlineReferenceData[]>;
  onReferenceClick?: (reference: InlineReferenceData) => void;
};

export function encodeInlineReferenceDataset(data: InlineReferenceData) {
  return {
    id: data.id,
    title: data.title,
    meta: data.meta ?? "",
  };
}

export function decodeInlineReferenceDataset(
  dataset: DOMStringMap,
): InlineReferenceData {
  return {
    id: dataset.id ?? "",
    title: dataset.title ?? "Untitled",
    meta: dataset.meta || undefined,
  };
}

export class InlineReferenceBlot extends EmbedBlot {
  static blotName = "inlineReference";
  static tagName = "span";
  static className = "ql-inline-reference";

  static create(data: InlineReferenceData) {
    const node = super.create() as HTMLElement;
    Object.assign(node.dataset, encodeInlineReferenceDataset(data));
    node.textContent = data.title || "Untitled";
    return node;
  }

  static value(domNode: HTMLElement) {
    return decodeInlineReferenceDataset(domNode.dataset);
  }
}

export class InlineReferenceModule {
  private quill: QuillInstance;
  private options: InlineReferenceModuleOptions;
  private triggerIndex: number | null = null;
  private query = "";
  private menu: HTMLElement;
  private results: InlineReferenceData[] = [];
  private activeIndex = 0;
  private requestId = 0;

  constructor(quill: QuillInstance, options: InlineReferenceModuleOptions) {
    this.quill = quill;
    this.options = options;

    this.quill.container.classList.add("ql-inline-reference-container");
    this.menu = document.createElement("div");
    this.menu.className = "ql-inline-reference-menu";
    this.menu.hidden = true;
    this.quill.container.append(this.menu);

    this.quill.on("text-change", this.handleTextChange);
    this.quill.on("selection-change", this.handleSelectionChange);
    this.quill.root.addEventListener("keydown", this.handleKeydown);
    this.quill.container.addEventListener("click", this.handleClick);
    document.addEventListener("mousedown", this.handleDocumentMouseDown, true);
  }

  destroy() {
    this.quill.off("text-change", this.handleTextChange);
    this.quill.off("selection-change", this.handleSelectionChange);
    this.quill.root.removeEventListener("keydown", this.handleKeydown);
    this.quill.container.removeEventListener("click", this.handleClick);
    document.removeEventListener("mousedown", this.handleDocumentMouseDown, true);
    this.menu.remove();
  }

  private select(reference: InlineReferenceData) {
    const range = this.quill.getSelection();
    const cursor = range?.index ?? this.triggerIndex;
    if (cursor == null || this.triggerIndex == null) return;
    const deleteLength = cursor - this.triggerIndex;
    this.quill.deleteText(this.triggerIndex, deleteLength, "user");
    this.quill.insertEmbed(
      this.triggerIndex,
      "inlineReference",
      reference,
      "user",
    );
    this.quill.insertText(this.triggerIndex + 1, " ", "user");
    this.quill.setSelection(this.triggerIndex + 2, 0, "user");
    this.resetTrigger();
  }

  private handleTextChange = (
    delta: Delta,
    _oldDelta: Delta,
    source: string,
  ) => {
    if (source !== "user") return;
    const insert = delta.ops.find(
      (op) => typeof op.insert === "string",
    )?.insert;
    if (insert === "#") {
      const range = this.quill.getSelection();
      this.triggerIndex = range ? range.index - 1 : 0;
      this.query = "";
      void this.updateSearchResults();
      return;
    }

    if (this.triggerIndex == null) return;
    const range = this.quill.getSelection();
    if (!range || range.index < this.triggerIndex) {
      this.resetTrigger();
      return;
    }

    this.query = this.quill
      .getText(this.triggerIndex + 1, range.index - this.triggerIndex - 1)
      .trim();
    if (this.query.includes(" ")) {
      this.resetTrigger();
      return;
    }
    void this.updateSearchResults();
  };

  private handleSelectionChange = (
    range: { index: number; length: number } | null,
  ) => {
    if (this.triggerIndex == null || !range) return;
    if (range.index < this.triggerIndex) {
      this.resetTrigger();
    } else {
      this.positionMenu();
    }
  };

  private handleClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const element = target.closest<HTMLElement>(".ql-inline-reference");
    if (!element) return;
    this.options.onReferenceClick?.(
      decodeInlineReferenceDataset(element.dataset),
    );
  };

  private handleDocumentMouseDown = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (this.menu.contains(target) || this.quill.container.contains(target)) {
      return;
    }
    this.resetTrigger();
  };

  private handleKeydown = (event: KeyboardEvent) => {
    if (this.menu.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      this.resetTrigger();
      return;
    }

    if (!this.results.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.activeIndex = (this.activeIndex + 1) % this.results.length;
      this.renderMenu();
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      this.activeIndex =
        (this.activeIndex - 1 + this.results.length) % this.results.length;
      this.renderMenu();
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      this.select(this.results[this.activeIndex]);
    }
  };

  private async updateSearchResults() {
    if (this.triggerIndex == null) return;
    const currentRequestId = ++this.requestId;
    this.showLoading();

    try {
      const results = await this.options.onSearchChange(this.query);
      if (currentRequestId !== this.requestId || this.triggerIndex == null) {
        return;
      }
      this.results = results;
      this.activeIndex = 0;
      this.renderMenu();
    } catch {
      if (currentRequestId !== this.requestId || this.triggerIndex == null) {
        return;
      }
      this.results = [];
      this.renderMenu("Search failed");
    }
  }

  private showLoading() {
    this.menu.hidden = false;
    this.menu.innerHTML = `<div class="ql-inline-reference-empty">Searching...</div>`;
    this.positionMenu();
  }

  private renderMenu(emptyText = "No references found") {
    this.menu.hidden = false;
    this.menu.replaceChildren();

    if (!this.results.length) {
      const empty = document.createElement("div");
      empty.className = "ql-inline-reference-empty";
      empty.textContent = emptyText;
      this.menu.append(empty);
      this.positionMenu();
      return;
    }

    this.results.forEach((reference, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className =
        index === this.activeIndex
          ? "ql-inline-reference-option is-active"
          : "ql-inline-reference-option";

      const title = document.createElement("span");
      title.className = "ql-inline-reference-option-title";
      title.textContent = reference.title;
      item.append(title);

      if (reference.meta) {
        const meta = document.createElement("small");
        meta.className = "ql-inline-reference-option-meta";
        meta.textContent = reference.meta;
        item.append(meta);
      }

      item.addEventListener("mousedown", (event) => {
        event.preventDefault();
        this.select(reference);
      });
      this.menu.append(item);
    });

    this.positionMenu();
  }

  private positionMenu() {
    if (this.triggerIndex == null || this.menu.hidden) return;
    const range = this.quill.getSelection();
    const index = range?.index ?? this.triggerIndex + this.query.length + 1;
    const bounds = this.quill.getBounds(index, 0);
    if (!bounds) return;
    this.menu.style.left = `${bounds.left}px`;
    this.menu.style.top = `${bounds.top + bounds.height + 8}px`;
  }

  private resetTrigger() {
    this.triggerIndex = null;
    this.query = "";
    this.results = [];
    this.activeIndex = 0;
    this.requestId += 1;
    this.menu.hidden = true;
    this.menu.replaceChildren();
  }
}
