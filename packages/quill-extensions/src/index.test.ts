// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import {
  decodeInlineReferenceDataset,
  encodeInlineReferenceDataset,
  getKeywordIndices,
  getSearchableText,
  ResizableImageBlot,
} from "./index";

describe("keyword helpers", () => {
  it("returns all keyword positions", () => {
    expect(getKeywordIndices("alpha beta alpha", "alpha")).toEqual([0, 11]);
  });

  it("treats embeds as one searchable placeholder", () => {
    expect(getSearchableText([{ insert: "a" }, { insert: { image: "x" } }, { insert: "b" }])).toBe("a\uFFFCb");
  });
});

describe("inline reference dataset helpers", () => {
  it("round trips reference metadata", () => {
    const encoded = encodeInlineReferenceDataset({
      id: "r1",
      title: "Reference",
      meta: "type: demo",
    });
    expect(decodeInlineReferenceDataset(encoded)).toEqual({
      id: "r1",
      title: "Reference",
      meta: "type: demo",
    });
  });
});

describe("image blot formats", () => {
  it("reads style width before width attribute", () => {
    const image = document.createElement("img");
    image.setAttribute("width", "100");
    image.style.width = "240px";
    expect(ResizableImageBlot.formats(image).width).toBe("240");
  });
});
