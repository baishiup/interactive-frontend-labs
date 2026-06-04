import type Core from "./core";
import type CrossNodeSelection from "./modules/crossNodeSelection";
import type DragNDrop from "./modules/dragNDrop";
import type Listeners from "./modules/listeners";
import type NodeEvent from "./modules/nodeEvent";
import type RectangleSelection from "./modules/rectangleSelection";
import type SelectionMenu from "./modules/selectionMenu";
import type UI from "./modules/ui";
import type ViewManager from "./modules/viewManager";
import type VirtualList from "./modules/virtualList";
import type NodeView from "./node/nodeView";
import type { TreeNodeManager } from "./node/model";

export type OutlineNode = {
  id: string;
  parentId: string | null;
  title: string;
  collapsed?: boolean;
};

export type OutlinerPatch = {
  change: {
    title?: boolean;
    move?: boolean;
    new?: boolean;
    delete?: boolean;
  };
  node: OutlineNode;
  originalParentId?: string | null;
};

export type VanillaOutlinerOptions = {
  container: HTMLElement | string;
  nodes: OutlineNode[];
  rootId?: string;
  scrollingContainer?: HTMLElement | string;
  editable?: boolean;
  rowHeight?: number;
  onReady?: (editor: Core) => void;
  onChange?: (nodes: OutlineNode[]) => void;
  onNodeCreate?: (node: OutlineNode) => void;
  onNodeDelete?: (node: OutlineNode) => void;
  onNodeMove?: (node: OutlineNode, parentId: string | null, index: number) => void;
  onEnter?: (nodeView: NodeView) => void;
  onTab?: (nodeView: NodeView) => void;
  onShiftTab?: (nodeView: NodeView) => void;
};

export type NormalizedOutlinerOptions = Required<
  Pick<VanillaOutlinerOptions, "editable" | "rowHeight" | "rootId">
> &
  Omit<VanillaOutlinerOptions, "editable" | "rowHeight">;

export type ConfigType = NormalizedOutlinerOptions & {
  readonly: boolean;
  nodeManager: TreeNodeManager;
  onConfirm: (msg: string, ok: () => void, cancel: () => void) => void;
  onBullet: (nodeId: string) => void;
};

export type OutlinerModules = {
  Listeners: Listeners;
  UI: UI;
  ViewManager: ViewManager;
  NodeEvent: NodeEvent;
  DragNDrop: DragNDrop;
  CrossNodeSelection: CrossNodeSelection;
  SelectionMenu: SelectionMenu;
  RectangleSelection: RectangleSelection;
  VirtualList: VirtualList;
  [key: string]: BaseModuleLike;
};

export type BaseModuleLike = {
  core: Core;
  inject?: (modules: OutlinerModules) => void;
  prepare?: () => void;
  destroy?: () => void;
};
