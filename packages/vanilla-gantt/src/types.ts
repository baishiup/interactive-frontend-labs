import type { Dayjs } from "dayjs";

export type GanttTask = {
  id: string;
  title: string;
  startDate?: string;
  endDate?: string;
  progress?: number;
  assignee?: string;
  children?: GanttTask[];
};

export type GanttGroup = {
  id: string;
  title: string;
  tasks: GanttTask[];
};

export type GanttNode = {
  id: string;
  title: string;
  startDate?: string;
  endDate?: string;
  progress?: number;
  assignee?: string;
  statusColor?: string;
  parentId?: string | null;
  children?: GanttNode[];
};

export type ViewGroupDataItem = {
  id: string;
  name: string;
  list: GanttNode[];
};

export type ViewGroupDataType = Record<string, ViewGroupDataItem>;

export type GanttConfig = {
  container: string | HTMLElement;
  groupData: ViewGroupDataType;
  onPreview?: (nodeId: string, allNodeIds: string[]) => void;
  getGroupName?: (groupInfo: ViewGroupDataItem) => string;
  onAdd?: (row: unknown) => void;
  onMove?: (node: GanttNode, toNode: GanttNode, relation: "prev" | "next") => void;
  onDateChange?: (node: GanttNode, startDate: Dayjs, endDate: Dayjs) => void;
  afterCollapseGroup?: (collapsed: boolean) => void;
  onProgressChange?: (node: GanttNode, percent: number) => void;
};

export type VanillaGanttOptions = {
  container: HTMLElement | string;
  groups: GanttGroup[];
  onDateChange?: (task: GanttTask, startDate: string, endDate: string) => void;
  onProgressChange?: (task: GanttTask, progress: number) => void;
  onTaskPreview?: (task: GanttTask) => void;
};

export type PositionType = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type WindowVfgGanttState = {
  components: Array<{
    isPositionInside: (x: number, y: number) => boolean;
    onClick: (x: number, y: number) => void;
  }>;
  mousePosition: { x: number; y: number };
};

declare global {
  interface Window {
    __VFG_GANTT: WindowVfgGanttState;
  }
}
