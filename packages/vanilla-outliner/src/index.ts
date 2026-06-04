import Core from "./core";
import type { OutlinerPatch, VanillaOutlinerOptions } from "./types";
import "./style/ui.css";

export type { OutlineNode, OutlinerPatch, VanillaOutlinerOptions } from "./types";

export default class VfoTree {
  public vfoTreeId: string;
  private core: Core;

  constructor(options: VanillaOutlinerOptions) {
    this.vfoTreeId = `vfo-tree-${Date.now()}-${Math.round(Math.random() * 1000)}`;
    this.core = new Core(options);
  }

  setContents(nodes?: VanillaOutlinerOptions["nodes"]) {
    this.core.setContents(nodes);
  }

  patchContents(patches: OutlinerPatch[]) {
    this.core.patchContents(patches);
  }

  expandNode(nodeId: string) {
    this.core.expandNode(nodeId);
  }

  insert(parentId: string | null, index: number, title = "") {
    return this.core.handleAdd(parentId, index, title);
  }

  destroy() {
    this.core.destroy();
  }
}

export class VanillaOutliner extends VfoTree {}
