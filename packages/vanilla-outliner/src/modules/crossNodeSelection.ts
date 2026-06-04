import BaseModule from "./_baseModule";

export default class CrossNodeSelection extends BaseModule {
  public selectedIds = new Set<string>();

  public get hasSelected() {
    return this.selectedIds.size > 0;
  }

  public toggleSelect(nodeId: string, additive: boolean) {
    if (!additive) this.clearSelection();
    if (this.selectedIds.has(nodeId)) this.selectedIds.delete(nodeId);
    else this.selectedIds.add(nodeId);
    this.syncNodeViews();
  }

  public setSelection(nodeIds: string[]) {
    this.selectedIds = new Set(nodeIds);
    this.syncNodeViews();
  }

  public selectStep() {}

  public remove(nodeId?: string) {
    if (nodeId) this.selectedIds.delete(nodeId);
    else {
      Array.from(this.selectedIds).forEach((id) => {
        this.moduleInstances.ViewManager.delete({ nodeId: id });
      });
      this.selectedIds.clear();
    }
    this.syncNodeViews();
  }

  public clear() {
    this.clearSelection();
  }

  public clearSelection() {
    this.selectedIds.clear();
    this.syncNodeViews();
  }

  private syncNodeViews() {
    this.moduleInstances.ViewManager.nodeViewMap.forEach((nodeView) => {
      nodeView.selected = this.selectedIds.has(nodeView.id);
    });
  }
}
