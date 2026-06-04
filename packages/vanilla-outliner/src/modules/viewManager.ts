import $ from "../helper/dom";
import Log from "../helper/log";
import { generateId } from "../helper/utils";
import NodeView from "../node/nodeView";
import type { TreeNode } from "../node/model";
import BaseModule from "./_baseModule";

type HandleType = "input" | "remote";

export default class ViewManager extends BaseModule {
  public rootNode: TreeNode | null = null;
  public rootLevel = 0;
  public nodeViewMap = new Map<string, NodeView>();
  public expandIds = new Set<string>();

  public prepare() {
    this.doms.tree = this.moduleInstances.UI.doms.tree;
  }

  /**
   * 全量 render
   */
  public render() {
    this.doms.tree.innerHTML = "";
    this.nodeViewMap.clear();
    this.rootNode = this.nodeManager.findChildren(this.config.rootId);
    if (!this.rootNode) {
      Log.error("viewManager render: root node missing", this.config.rootId);
      return;
    }

    this.rootLevel = this.rootNode.level;
    this.rootNode.children.forEach((node) => {
      const nodeView = this.composeNodeView(node);
      $.insertToDom(nodeView.doms.wrapper, this.doms.tree);
      if (nodeView.isExpand) this.renderExpandedChildren(nodeView);
    });
  }

  /**
   * composeNodeView
   * 复用已经创建的 NodeView，避免同一节点重复实例化
   */
  public composeNodeView(node: TreeNode) {
    let nodeView = this.nodeViewMap.get(node.id);
    if (!nodeView) {
      nodeView = new NodeView(node, this.config, this);
      this.nodeViewMap.set(node.id, nodeView);
    }
    return nodeView;
  }

  /**
   * insert
   * 新增
   */
  public insert(
    parentId: string | null,
    index: number,
    title = "",
    handleType: "any" | "enter" | "addBtn" = "any",
  ) {
    const realParentId = parentId ?? this.config.rootId;
    const parentNode = this.nodeManager.findChildren(realParentId);
    if (!parentNode) {
      Log.error("insert: parent node missing", realParentId);
      return undefined;
    }

    const newNode = parentNode.insertNode(index, { id: generateId(), title });
    const newNodeView = this.composeNodeView(newNode);
    this.insertNodeViewByPosition(newNodeView);

    this.config.onNodeCreate?.(this.nodeManager.toOutlineNodes().find((node) => node.id === newNode.id)!);
    this.config.onChange?.(this.nodeManager.toOutlineNodes());
    return newNodeView;
  }

  /**
   * 删除节点
   */
  public delete({
    nodeId,
    handleType = "input",
    originalParentId,
  }: {
    nodeId: string;
    handleType?: HandleType;
    originalParentId?: string | null;
    completeDel?: boolean;
  }) {
    const nodeView = this.nodeViewMap.get(nodeId);
    const node = this.nodeManager.findChildren(nodeId);
    if (!node || !nodeView) return;
    const parentId = handleType === "input" ? node.parent?.id : originalParentId;

    const deleted = this.nodeManager.toOutlineNodes().find((item) => item.id === nodeId);
    // 销毁当前节点和所有子节点
    this.destroyNodeViewDeep(nodeView);
    if (handleType === "input") {
      // 销毁数据
      node.deleteNode();
      if (deleted) this.config.onNodeDelete?.(deleted);
      this.config.onChange?.(this.nodeManager.toOutlineNodes());
    }

    // render parent expands
    if (parentId && parentId !== this.config.rootId) {
      const parentView = this.nodeViewMap.get(parentId);
      parentView?.renderExpand();
      parentView?.toggleWrapperClassList();
    }
  }

  /**
   * 展开节点
   * 展开节点时，需要展开已记录为展开的子孙
   */
  public expand(nodeView: NodeView) {
    if (!nodeView.node.children.length) return;
    this.expandIds.add(nodeView.id);
    nodeView.node.prop._sys_hideChildren = false;
    nodeView.renderExpand();
    nodeView.toggleWrapperClassList();
    this.nodeManager.expandTo(nodeView.id);
    this.renderExpandedChildren(nodeView);
    this.config.onChange?.(this.nodeManager.toOutlineNodes());
  }

  /**
   * 收起
   */
  public shrink(nodeView: NodeView) {
    if (!nodeView.node.children.length) return;
    this.expandIds.delete(nodeView.id);
    nodeView.node.prop._sys_hideChildren = true;
    nodeView.toggleWrapperClassList();

    // 收起时，移除所有子孙 dom
    const deep = (deepNodeView: NodeView) => {
      deepNodeView.node.children.forEach((child) => {
        const childView = this.nodeViewMap.get(child.id);
        if (!childView) return;
        if (childView.isExpand) deep(childView);
        this.destroyNodeView(childView, false);
      });
    };
    deep(nodeView);
    this.config.onChange?.(this.nodeManager.toOutlineNodes());
  }

  /**
   * indent
   * 增加缩进
   */
  public indent(nodeView: NodeView) {
    // 第一个节点无法缩进
    if (nodeView.node.index === 0) return;
    const prevNode = nodeView.node.getPrevNode();
    if (!prevNode) return;
    const targetIndex = prevNode.children.length;
    // 插入数据到上一个节点
    nodeView.node.moveNode(prevNode.id, targetIndex);
    // 展开上一个节点，保持被 tab 的节点依然可见
    this.ensureNodeVisible(nodeView.node);
    this.render();
    const fresh = this.nodeViewMap.get(nodeView.id);
    if (!fresh) {
      this.ensureNodeVisible(nodeView.node);
      this.render();
    }
    const visibleNodeView = this.nodeViewMap.get(nodeView.id);
    if (visibleNodeView) this.config.onTab?.(visibleNodeView);
    this.config.onNodeMove?.(
      this.nodeManager.toOutlineNodes().find((node) => node.id === nodeView.id)!,
      prevNode.id,
      targetIndex,
    );
  }

  /**
   * outdent
   * 减少缩进
   */
  public outdent(nodeView: NodeView) {
    // 节点在第一层，无法缩退
    if (nodeView.node.level - this.rootLevel - 1 === 0) return;
    const parentNode = nodeView.node.parent;
    const parentsParentNode = parentNode?.parent;
    if (!parentNode || !parentsParentNode) return;
    const targetIndex = parentNode.index + 1;
    // 数据移动为父节点的 next
    nodeView.node.moveNode(parentsParentNode.id, targetIndex);
    this.render();
    const fresh = this.nodeViewMap.get(nodeView.id);
    if (fresh) this.config.onShiftTab?.(fresh);
    this.config.onNodeMove?.(
      this.nodeManager.toOutlineNodes().find((node) => node.id === nodeView.id)!,
      parentsParentNode.id === this.config.rootId ? null : parentsParentNode.id,
      targetIndex,
    );
  }

  /**
   * move
   * 移动位置
   * !本地操作
   */
  public move(moveId: string, targetParentId: string, index: number) {
    const moveNode = this.nodeManager.findChildren(moveId);
    if (!moveNode) return;
    moveNode.moveNode(targetParentId, index);
    this.ensureNodeVisible(moveNode);
    this.render();
    const moved = this.nodeManager.toOutlineNodes().find((node) => node.id === moveId);
    if (moved) {
      this.config.onNodeMove?.(moved, targetParentId === this.config.rootId ? null : targetParentId, index);
    }
  }

  /**
   * 响应远端新增
   */
  public onInsert(node: TreeNode) {
    if (this.nodeViewMap.has(node.id)) return;
    const nodeView = this.composeNodeView(node);
    this.insertNodeViewByPosition(nodeView);
  }

  /**
   * 响应远端移动
   */
  public onMove(node: TreeNode, _originalParentId: string) {
    const nodeView = this.nodeViewMap.get(node.id) || this.composeNodeView(node);
    this.insertNodeViewByPosition(nodeView);
    nodeView.renderIndent();
  }

  public getNodeViewByNodeId(nodeId: string | null) {
    if (!nodeId) return null;
    return this.nodeViewMap.get(nodeId) || null;
  }

  public getNodeViewByWrapper(wrapper: Element | null) {
    if (!wrapper) return null;
    const nodeId = wrapper.getAttribute("data-id");
    return this.getNodeViewByNodeId(nodeId);
  }

  /**
   * 返回最后一个已展开的子孙节点
   */
  public getLastExpandChildNodeView(nodeView: NodeView): NodeView {
    let lastChild = nodeView;
    while (lastChild.isExpand && lastChild.node.children.length) {
      const lastNode = lastChild.node.children[lastChild.node.children.length - 1];
      const lastView = this.nodeViewMap.get(lastNode.id);
      if (!lastView) break;
      lastChild = lastView;
    }
    return lastChild;
  }

  public destroy() {
    this.nodeViewMap.forEach((nodeView) => nodeView.destroy());
  }

  private renderExpandedChildren(nodeView: NodeView) {
    let after = nodeView;
    // 展开时，添加所有已展开的子孙
    nodeView.node.children.forEach((node) => {
      const childView = this.composeNodeView(node);
      $.insertToDom(childView.doms.wrapper, after.doms.wrapper, "afterend");
      after = childView;
      if (childView.isExpand) {
        after = this.getLastExpandChildNodeView(childView);
      }
    });
  }

  private insertNodeViewByPosition(nodeView: NodeView) {
    const parentNode = nodeView.node.parent;
    const parentView = parentNode ? this.nodeViewMap.get(parentNode.id) : null;
    if (nodeView.node.index === 0) {
      if (!parentNode || parentNode.id === this.config.rootId) {
        $.insertToDom(nodeView.doms.wrapper, this.doms.tree, "afterbegin");
      } else if (parentView) {
        this.expandIds.add(parentView.id);
        parentView.renderExpand();
        parentView.toggleWrapperClassList();
        $.insertToDom(nodeView.doms.wrapper, parentView.doms.wrapper, "afterend");
      }
      return;
    }

    const prevNode = nodeView.node.getPrevNode();
    const prevNodeView = prevNode ? this.nodeViewMap.get(prevNode.id) : null;
    if (!prevNodeView) {
      $.insertToDom(nodeView.doms.wrapper, this.doms.tree);
      return;
    }
    const lastNodeView = this.getLastExpandChildNodeView(prevNodeView);
    $.insertToDom(nodeView.doms.wrapper, lastNodeView.doms.wrapper, "afterend");
  }

  private destroyNodeViewDeep(nodeView: NodeView) {
    nodeView.node.children.forEach((child) => {
      const childView = this.nodeViewMap.get(child.id);
      if (childView) this.destroyNodeViewDeep(childView);
    });
    this.destroyNodeView(nodeView);
  }

  private destroyNodeView(nodeView: NodeView, removeExpand = true) {
    nodeView.doms.wrapper.remove();
    this.nodeViewMap.delete(nodeView.id);
    if (removeExpand) this.expandIds.delete(nodeView.id);
    nodeView.destroy();
  }

  /**
   * 移动或缩进后，展开目标父节点和祖先节点，避免节点移动到看不见的地方
   */
  private ensureNodeVisible(node: TreeNode) {
    let parent = node.parent;
    while (parent) {
      parent.prop._sys_hideChildren = false;
      parent.prop._sys_hideWorkAreaChildren = false;
      if (parent.id !== this.config.rootId) {
        this.expandIds.add(parent.id);
      }
      parent = parent.parent;
    }
  }
}
