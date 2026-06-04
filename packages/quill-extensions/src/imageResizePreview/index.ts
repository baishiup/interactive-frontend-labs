import Quill from "quill";
import "./styles.css";

type QuillInstance = InstanceType<typeof Quill>;

const EmbedBlot = Quill.import("blots/embed") as any;
const LinkFormat = Quill.import("formats/link") as any;

export type ImageResizePreviewOptions = {
  onPreview?: (src: string) => void;
  minWidth?: number;
  maxWidth?: number;
};

export class ResizableImageBlot extends EmbedBlot {
  static blotName = "image";
  static tagName = "img";

  static create(value: string) {
    const node = super.create(value) as HTMLImageElement;
    node.setAttribute("src", this.sanitize(value));
    node.setAttribute("contenteditable", "false");
    return node;
  }

  static formats(domNode: HTMLImageElement) {
    const formats: Record<string, string> = {};
    for (const attr of ["alt", "height", "width"]) {
      if (attr === "width" && domNode.style.width) {
        formats.width = domNode.style.width.replace("px", "");
      } else if (domNode.hasAttribute(attr)) {
        formats[attr] = domNode.getAttribute(attr) ?? "";
      }
    }
    return formats;
  }

  static sanitize(url: string) {
    return LinkFormat.sanitize(url, ["http", "https", "data"]) ? url : "//:0";
  }

  static value(domNode: HTMLImageElement) {
    return domNode.getAttribute("src");
  }

  format(name: string, value: string) {
    if (name === "width") {
      if (value) {
        (this.domNode as HTMLImageElement).style.width = `${value}px`;
      } else {
        (this.domNode as HTMLImageElement).style.removeProperty("width");
      }
      return;
    }

    if (["alt", "height"].includes(name)) {
      if (value) {
        (this.domNode as HTMLImageElement).setAttribute(name, value);
      } else {
        (this.domNode as HTMLImageElement).removeAttribute(name);
      }
      return;
    }

    super.format(name, value);
  }
}

export class ImageResizePreviewModule {
  private quill: QuillInstance;
  private options: Required<Pick<ImageResizePreviewOptions, "minWidth" | "maxWidth">> &
    ImageResizePreviewOptions;
  private image: HTMLImageElement | null = null;
  private overlay: HTMLButtonElement | null = null;
  private startX = 0;
  private startWidth = 0;

  constructor(quill: QuillInstance, options: ImageResizePreviewOptions = {}) {
    this.quill = quill;
    this.options = {
      minWidth: options.minWidth ?? 80,
      maxWidth: options.maxWidth ?? 960,
      ...options,
    };

    this.quill.container.classList.add("ql-image-resize-preview");
    document.addEventListener("click", this.handleDocumentClick, true);
    document.addEventListener("keydown", this.handleKeydown, true);
  }

  destroy() {
    document.removeEventListener("click", this.handleDocumentClick, true);
    document.removeEventListener("keydown", this.handleKeydown, true);
    this.hide();
  }

  private handleDocumentClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLImageElement) || !this.quill.root.contains(target)) {
      this.hide();
      return;
    }

    if (this.image === target) {
      this.options.onPreview?.(target.src);
      return;
    }

    this.show(target);
  };

  private handleKeydown = (event: KeyboardEvent) => {
    if (!this.image || event.key !== "Backspace") return;
    event.preventDefault();
    const blot = Quill.find(this.image);
    if (!blot) return;
    const index = this.quill.getIndex(blot as Parameters<QuillInstance["getIndex"]>[0]);
    this.quill.deleteText(index, 1, "user");
    this.hide();
  };

  private show(image: HTMLImageElement) {
    this.hide();
    this.image = image;
    this.image.classList.add("ql-image-focused");
    this.overlay = document.createElement("button");
    this.overlay.type = "button";
    this.overlay.className = "ql-image-resize-handle";
    this.overlay.addEventListener("mousedown", this.handleResizeStart);
    this.quill.root.parentElement?.append(this.overlay);
    this.positionOverlay();
  }

  private hide() {
    this.image?.classList.remove("ql-image-focused");
    this.overlay?.removeEventListener("mousedown", this.handleResizeStart);
    this.overlay?.remove();
    this.image = null;
    this.overlay = null;
  }

  private positionOverlay() {
    if (!this.image || !this.overlay || !this.quill.root.parentElement) return;
    const parent = this.quill.root.parentElement;
    const imageRect = this.image.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    this.overlay.style.left = `${imageRect.right - parentRect.left + parent.scrollLeft - 9}px`;
    this.overlay.style.top = `${imageRect.bottom - parentRect.top + parent.scrollTop - 9}px`;
  }

  private handleResizeStart = (event: MouseEvent) => {
    if (!this.image) return;
    event.preventDefault();
    event.stopPropagation();
    this.startX = event.clientX;
    this.startWidth = this.image.width || this.image.naturalWidth;
    document.addEventListener("mousemove", this.handleResizeMove);
    document.addEventListener("mouseup", this.handleResizeEnd);
  };

  private handleResizeMove = (event: MouseEvent) => {
    if (!this.image) return;
    const width = clamp(
      this.startWidth + event.clientX - this.startX,
      this.options.minWidth,
      this.options.maxWidth,
    );
    this.image.style.width = `${Math.round(width)}px`;
    this.positionOverlay();
  };

  private handleResizeEnd = () => {
    document.removeEventListener("mousemove", this.handleResizeMove);
    document.removeEventListener("mouseup", this.handleResizeEnd);
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
