import type { OutlineNode } from "../types";

export class TreeNode {
  public prop = {
    _sys_hideChildren: false,
    _sys_hideWorkAreaChildren: false,
  };

  public tempInfo = {
    id: "default",
    status: 0,
  };

  constructor(
    public id: string,
    public title: string,
    public parentId: string | null,
    private manager: TreeNodeManager,
  ) {}

  get parent(): TreeNode | null {
    return this.parentId ? this.manager.findChildren(this.parentId) : null;
  }

  get children(): TreeNode[] {
    return this.manager.nodes.filter((node) => node.parentId === this.id);
  }

  get index(): number {
    return this.manager.nodes.filter((node) => node.parentId === this.parentId).findIndex((node) => node.id === this.id);
  }

  get level(): number {
    let level = 0;
    let cursor: TreeNode | null = this;
    while (cursor?.parent) {
      level += 1;
      cursor = cursor.parent;
    }
    return level;
  }

  get hasChild(): boolean {
    return this.children.length > 0;
  }

  getPrevNode(): TreeNode | null {
    const siblings = this.manager.nodes.filter((node) => node.parentId === this.parentId);
    return siblings[this.index - 1] ?? null;
  }

  insertNode(index: number, nodeData: { id: string; title: string }) {
    return this.manager.insertNode(this.id, index, nodeData);
  }

  deleteNode() {
    this.manager.deleteNode(this.id);
  }

  moveNode(parentId: string, index: number) {
    this.manager.moveNode(this.id, parentId, index);
  }

  setTitle(title: string) {
    this.title = title;
    this.manager.emitChange();
  }
}

export class TreeNodeManager {
  public nodes: TreeNode[] = [];
  private onChange?: () => void;

  constructor(nodes: OutlineNode[], public rootId = "root") {
    this.setContents(nodes);
  }

  setOnChange(onChange: () => void) {
    this.onChange = onChange;
  }

  setContents(nodes: OutlineNode[]) {
    const hasRoot = nodes.some((node) => node.id === this.rootId);
    const source = hasRoot
      ? nodes
      : [
          { id: this.rootId, parentId: null, title: "Root", collapsed: false },
          ...nodes.map((node) => ({
            ...node,
            parentId: node.parentId === null ? this.rootId : node.parentId,
          })),
        ];
    this.nodes = source.map((node) => new TreeNode(node.id, node.title, node.parentId, this));
    source.forEach((node) => {
      const model = this.findChildren(node.id);
      if (model) {
        model.prop._sys_hideChildren = !!node.collapsed;
      }
    });
  }

  findChildren(id: string | null): TreeNode | null {
    if (!id) return null;
    return this.nodes.find((node) => node.id === id) ?? null;
  }

  expandTo(_id: string) {}

  insertNode(parentId: string, index: number, nodeData: { id: string; title: string }) {
    const node = new TreeNode(nodeData.id, nodeData.title, parentId, this);
    const insertIndex = this.getFlatInsertIndex(parentId, index);
    this.nodes.splice(insertIndex, 0, node);
    this.emitChange();
    return node;
  }

  deleteNode(id: string) {
    const ids = new Set([id, ...this.getDescendantIds(id)]);
    this.nodes = this.nodes.filter((node) => !ids.has(node.id));
    this.emitChange();
  }

  moveNode(id: string, parentId: string, index: number) {
    const node = this.findChildren(id);
    if (!node) return;
    this.nodes = this.nodes.filter((item) => item.id !== id);
    node.parentId = parentId;
    const insertIndex = this.getFlatInsertIndex(parentId, index);
    this.nodes.splice(insertIndex, 0, node);
    this.emitChange();
  }

  toOutlineNodes() {
    return this.nodes
      .filter((node) => node.id !== this.rootId)
      .map((node) => ({
        id: node.id,
        parentId: node.parentId === this.rootId ? null : node.parentId,
        title: node.title,
        collapsed: node.prop._sys_hideChildren,
      }));
  }

  emitChange() {
    this.onChange?.();
  }

  private getDescendantIds(id: string) {
    const result: string[] = [];
    const visit = (parentId: string) => {
      this.nodes
        .filter((node) => node.parentId === parentId)
        .forEach((child) => {
          result.push(child.id);
          visit(child.id);
        });
    };
    visit(id);
    return result;
  }

  private getFlatInsertIndex(parentId: string, siblingIndex: number) {
    const siblings = this.nodes.filter((node) => node.parentId === parentId);
    const targetSibling = siblings[siblingIndex];
    if (targetSibling) return this.nodes.findIndex((node) => node.id === targetSibling.id);

    const parentIndex = this.nodes.findIndex((node) => node.id === parentId);
    if (parentIndex === -1) return this.nodes.length;
    const descendantIds = new Set(this.getDescendantIds(parentId));
    let insertIndex = parentIndex + 1;
    while (insertIndex < this.nodes.length && descendantIds.has(this.nodes[insertIndex].id)) {
      insertIndex += 1;
    }
    return insertIndex;
  }
}
