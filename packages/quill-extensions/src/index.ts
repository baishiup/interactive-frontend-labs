import Quill from "quill";
import { HighlightKeywords } from "./highlightKeywords";
import { ImageResizePreviewModule, ResizableImageBlot } from "./imageResizePreview";
import { InlineReferenceBlot, InlineReferenceModule } from "./inlineReference";

export * from "./highlightKeywords";
export * from "./imageResizePreview";
export * from "./inlineReference";

export function registerQuillExtensions() {
  Quill.register("modules/highlightKeywords", HighlightKeywords);
  Quill.register("formats/image", ResizableImageBlot, true);
  Quill.register("modules/imageResizePreview", ImageResizePreviewModule);
  Quill.register("formats/inlineReference", InlineReferenceBlot);
  Quill.register("modules/inlineReference", InlineReferenceModule);
}
