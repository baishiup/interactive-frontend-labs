import { cloneNodes } from "./helper/utils";
import CrossNodeSelection from "./modules/crossNodeSelection";
import DragNDrop from "./modules/dragNDrop";
import Listeners from "./modules/listeners";
import NodeEvent from "./modules/nodeEvent";
import RectangleSelection from "./modules/rectangleSelection";
import SelectionMenu from "./modules/selectionMenu";
import UI from "./modules/ui";
import ViewManager from "./modules/viewManager";
import VirtualList from "./modules/virtualList";
import { TreeNodeManager } from "./node/model";
import type {
  ConfigType,
  OutlineNode,
  OutlinerPatch,
  OutlinerModules,
  VanillaOutlinerOptions,
} from "./types";

export default class Core {
  public root: HTMLElement;
  public config: ConfigType;
  public nodeManager: TreeNodeManager;
  public moduleInstances = {} as OutlinerModules;

  constructor(options: VanillaOutlinerOptions) {
    const container =
      typeof options.container === "string"
        ? document.querySelector<HTMLElement>(options.container)
        : options.container;

    if (!container) {
      throw new Error("VanillaOutliner container was not found.");
    }

    this.root = container;
    const rootId = options.rootId ?? "root";
    this.nodeManager = new TreeNodeManager(cloneNodes(options.nodes), rootId);
    this.nodeManager.setOnChange(() => {
      this.config.onChange?.(this.getNodes());
    });
    this.config = {
      editable: options.editable ?? true,
      readonly: !(options.editable ?? true),
      rowHeight: options.rowHeight ?? 36,
      rootId,
      nodeManager: this.nodeManager,
      onConfirm: (_msg, ok) => ok(),
      onBullet: (nodeId) => this.expandNode(nodeId),
      ...options,
      container,
    };

    this.root.classList.add("vfo-root");
    this.init();
    this.start();

    this.setContents();

    Promise.resolve().then(() => {
      this.config.onReady?.(this);
    });
  }

  /**
   * setContents
   * 清空数据，并设置新数据
   */
  setContents(nodes?: OutlineNode[]) {
    if (nodes) this.nodeManager.setContents(cloneNodes(nodes));
    this.moduleInstances.ViewManager.render();
  }

  getNodes() {
    return this.nodeManager.toOutlineNodes();
  }

  /**
   * patchContents
   * 数据补丁更新
   */
  patchContents(patches: OutlinerPatch[]) {
    // 在下一个事件循环再操作，确保不会和本地操作冲突
    Promise.resolve().then(() => {
      patches.forEach(({ change, node, originalParentId }) => {
        if (change.title) this.onTitleChange(node);
        if (change.delete) this.onDelete(node, originalParentId);
        if (change.move) this.onMove(node, originalParentId);
        if (change.new) this.onInsert(node);
      });
    });
  }

  expandNode(nodeId: string) {
    const nodeView = this.moduleInstances.ViewManager.nodeViewMap.get(nodeId);
    if (nodeView) this.moduleInstances.ViewManager.expand(nodeView);
  }

  handleAdd(parentId: string | null, index: number, title = "") {
    const nodeView = this.moduleInstances.ViewManager.insert(parentId, index, title);
    nodeView?.focus(0);
    return nodeView;
  }

  /**
   * 销毁
   */
  destroy() {
    Object.values(this.moduleInstances).forEach((moduleInstance) => {
      moduleInstance.destroy?.();
    });
    this.root.replaceChildren();
    this.root.classList.remove("vfo-root");
  }

  /**
   * init
   * 初始化框架
   */
  private init() {
    this.instantiationModules();
    this.injectModules();
  }

  /**
   * start
   * 加载初始化功能和界面
   */
  private start() {
    Object.keys(this.moduleInstances).forEach((moduleKey) => {
      this.moduleInstances[moduleKey].prepare?.();
    });
  }

  /**
   * instantiationModules
   * 设置所有模块到 this.moduleInstances
   */
  private instantiationModules() {
    this.moduleInstances.Listeners = new Listeners(this);
    this.moduleInstances.UI = new UI(this);
    this.moduleInstances.ViewManager = new ViewManager(this);
    this.moduleInstances.NodeEvent = new NodeEvent(this);
    this.moduleInstances.DragNDrop = new DragNDrop(this);
    this.moduleInstances.CrossNodeSelection = new CrossNodeSelection(this);
    this.moduleInstances.SelectionMenu = new SelectionMenu(this);
    this.moduleInstances.RectangleSelection = new RectangleSelection(this);
    this.moduleInstances.VirtualList = new VirtualList(this);
  }

  /**
   * injectModules
   * 注入 moduleInstances 到每个模块
   */
  private injectModules() {
    Object.keys(this.moduleInstances).forEach((name) => {
      this.moduleInstances[name].inject?.(this.moduleInstances);
    });
  }

  private onTitleChange(node: OutlineNode) {
    // 标题修改
    const current = this.nodeManager.findChildren(node.id);
    if (current) current.title = node.title;
    const nodeView = this.moduleInstances.ViewManager.nodeViewMap.get(node.id);
    // 没渲染的节点直接跳过
    nodeView?.updateTitle();
  }

  private onDelete(node: OutlineNode, originalParentId?: string | null) {
    // 节点被删除
    this.moduleInstances.ViewManager.delete({
      nodeId: node.id,
      handleType: "remote",
      originalParentId,
    });
  }

  private onInsert(node: OutlineNode) {
    if (!this.nodeManager.findChildren(node.id)) {
      const parentId = node.parentId ?? this.config.rootId;
      const parent = this.nodeManager.findChildren(parentId);
      parent?.insertNode(parent.children.length, { id: node.id, title: node.title });
    }
    const model = this.nodeManager.findChildren(node.id);
    if (model) this.moduleInstances.ViewManager.onInsert(model);
  }

  private onMove(node: OutlineNode, originalParentId?: string | null) {
    const current = this.nodeManager.findChildren(node.id);
    const targetParentId = node.parentId ?? this.config.rootId;
    if (current) {
      current.title = node.title;
      current.moveNode(targetParentId, current.index);
      this.moduleInstances.ViewManager.onMove(current, originalParentId ?? this.config.rootId);
    }
  }
}
