import BaseModule from "./_baseModule";

export default class DragNDrop extends BaseModule {
  private draggingId: string | null = null;

  public bind(row: HTMLElement, nodeId: string) {
    row.draggable = false;
    row.addEventListener("mousedown", (event) => {
      const target = event.target;
      row.draggable =
        !this.config.readonly &&
        target instanceof HTMLElement &&
        !target.closest(".vfo-tree-node-title");
    });

    row.addEventListener("dragstart", (event) => {
      this.draggingId = nodeId;
      this.moduleInstances.ViewManager.nodeViewMap.get(nodeId)?.setDraged(true);
      event.dataTransfer?.setData("text/plain", nodeId);
    });

    row.addEventListener("dragover", (event) => {
      event.preventDefault();
      row.classList.add("is-drop-target");
    });

    row.addEventListener("dragleave", () => {
      row.classList.remove("is-drop-target");
    });

    row.addEventListener("drop", (event) => {
      event.preventDefault();
      row.classList.remove("is-drop-target");
      if (this.draggingId && this.draggingId !== nodeId) {
        const targetNode = this.nodeManager.findChildren(nodeId);
        if (targetNode?.parent) {
          this.moduleInstances.ViewManager.move(this.draggingId, targetNode.parent.id, targetNode.index + 1);
        }
      }
      if (this.draggingId) this.moduleInstances.ViewManager.nodeViewMap.get(this.draggingId)?.setDraged(false);
      this.draggingId = null;
    });
  }
}
