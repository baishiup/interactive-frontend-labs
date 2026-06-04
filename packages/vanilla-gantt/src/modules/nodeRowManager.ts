import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import AddRow from "../components/addRow";
import GroupRow from "../components/groupRow";
import NodeRow from "../components/nodeRow";
import { getValidDateScope } from "../helper/utils";
import type { GanttNode, ViewGroupDataItem } from "../types";
import BaseModule from "./_baseModule";

type NodeRowDataType = "node" | "group" | "addRow";
interface BaseRowData {
  type: NodeRowDataType;
  index: number;
  y: number;
  height: number;
  groupKey: string;
  groupInfo: ViewGroupDataItem;
}
interface BaseRowDataWithNode extends BaseRowData {
  type: "node";
  node: GanttNode;
  indexInGroup: number;
  validDateScope: [Dayjs, Dayjs] | [];
}
interface BaseRowDataWithGroup extends BaseRowData {
  type: "group";
  groupDetail: { minDate: Dayjs; maxDate: Dayjs } | null;
}
interface BaseRowDataWithAddRow extends BaseRowData {
  type: "addRow";
}

export type nodeRowData<U extends NodeRowDataType> = U extends "node"
  ? BaseRowDataWithNode
  : U extends "group"
    ? BaseRowDataWithGroup
    : BaseRowDataWithAddRow;

const NODE_HEIGHT = 44;
const GROUP_HEIGHT = 44;

export default class NodeRowManager extends BaseModule {
  private groupData = this.config.groupData;
  private virtualList: nodeRowData<any>[] = [];
  public virtualNodeIdList: string[] = [];
  public collapseState: Record<string, boolean> = {};
  private totalHeight = 0;
  public cellLocalDateChangeRecord = new Map<string, [Dayjs, Dayjs]>();
  public cellProgressRecord = new Map<string, number>();

  private get hasGroup() {
    return !(Object.keys(this.groupData).length === 1 && this.groupData.default && !this.groupData.default.name);
  }

  public setCellLocalDateChangeRecord(nodeId: string, startDay: Dayjs, endDay: Dayjs) {
    this.cellLocalDateChangeRecord.set(nodeId, [startDay, endDay]);
  }

  public getCellLocalDateChangeRecord(nodeId: string, validDateScope: [Dayjs, Dayjs] | []) {
    const record = this.cellLocalDateChangeRecord.get(nodeId);
    if (record && validDateScope.length && record[0].isSame(validDateScope[0]) && record[1].isSame(validDateScope[1])) {
      this.cellLocalDateChangeRecord.delete(nodeId);
      return undefined;
    }
    return record;
  }

  public setCellProgressRecord(nodeId: string, progress: number) {
    this.cellProgressRecord.set(nodeId, progress);
  }

  public getCellProgressRecord(nodeId: string) {
    return this.cellProgressRecord.get(nodeId);
  }

  public onCollapse(key: string) {
    this.collapseState[key] = !this.collapseState[key];
    this.config.afterCollapseGroup?.(Object.values(this.collapseState).every(Boolean));
    this.countVirtualList();
    this.moduleInstances.Render.render();
  }

  public ganttCollapse(collapse: boolean) {
    this.collapseState = collapse
      ? Object.keys(this.groupData).reduce<Record<string, boolean>>((map, key) => {
          map[key] = true;
          return map;
        }, {})
      : {};
    this.countVirtualList();
    this.moduleInstances.Render.render();
  }

  public updateData() {
    // 确保数据一致
    this.groupData = this.config.groupData;
    this.collapseState = this.hasGroup
      ? {
          ...Object.keys(this.groupData).reduce<Record<string, boolean>>((map, key) => {
            map[key] = true;
            return map;
          }, {}),
          ...this.collapseState,
        }
      : {};
    this.countVirtualList();
    this.moduleInstances.VerticalScrollbar.setInner(this.totalHeight);
    this.moduleInstances.Render.render();
  }

  // 转换到虚拟列表
  private countVirtualList() {
    const rowList: nodeRowData<any>[] = [];
    const nodeIds: string[] = [];
    let index = 0;
    let y = 80;

    Object.keys(this.groupData).forEach((groupKey) => {
      let group: nodeRowData<"group"> | null = null;
      const rows: nodeRowData<any>[] = [];
      // group row
      if (this.hasGroup) {
        group = {
          type: "group",
          groupKey,
          groupInfo: this.groupData[groupKey],
          index,
          y,
          height: GROUP_HEIGHT,
          groupDetail: null,
        };
        index += 1;
        y += GROUP_HEIGHT;
      }

      // node row
      this.groupData[groupKey].list.forEach((node, indexInGroup) => {
        const validDateScope = getValidDateScope(node);
        nodeIds.push(node.id);
        if (!this.hasGroup || this.collapseState[groupKey]) {
          rows.push({
            type: "node",
            node,
            index,
            y,
            height: NODE_HEIGHT,
            groupKey,
            groupInfo: this.groupData[groupKey],
            validDateScope,
            indexInGroup,
          });
          index += 1;
          y += NODE_HEIGHT;
        }

        if (validDateScope.length && group) {
          const [start, end] = validDateScope;
          group.groupDetail = group.groupDetail
            ? {
                minDate: (dayjs as typeof dayjs & { min: (...dates: Dayjs[]) => Dayjs }).min(group.groupDetail.minDate, start),
                maxDate: (dayjs as typeof dayjs & { max: (...dates: Dayjs[]) => Dayjs }).max(group.groupDetail.maxDate, end),
              }
            : { minDate: start, maxDate: end };
        }
      });

      if (group) rowList.push(group);
      rowList.push(...rows);
    });

    this.virtualList = rowList;
    this.virtualNodeIdList = nodeIds;
    this.totalHeight = y - 80 + 300;
  }

  public getRowByPositionY(y: number) {
    const yInScroll = y + this.moduleInstances.VerticalScrollbar.scrollTop;
    let row: nodeRowData<any> | null = null;
    let relation: "next" | "prev" = "prev";
    for (const item of this.virtualList) {
      if (yInScroll > item.y && yInScroll < item.y + item.height) {
        row = item;
        relation = yInScroll < item.y + item.height / 2 ? "prev" : "next";
        break;
      }
    }
    return row ? { row, relation } : null;
  }

  public render() {
    const { Draw, VerticalScrollbar, Event } = this.moduleInstances;
    this.virtualList.forEach((item) => {
      const y = item.y - VerticalScrollbar.scrollTop;
      const height = item.height;
      const isDraggedCell = Event.isDragCell && item.type === "node" && Event.isDragCell.dragCell.data.node.id === item.node.id;
      if ((y + height < 80 || y > Draw.canvasHeight) && !isDraggedCell) return;
      if (item.type === "node") {
        const row = new NodeRow({ x: 0, y, width: Draw.canvasWidth, height }, this.moduleInstances, item);
        row.render();
      } else if (item.type === "group") {
        new GroupRow({ x: 0, y, width: Draw.canvasWidth, height }, this.moduleInstances, item).render();
      } else {
        new AddRow({ x: 0, y, width: Draw.canvasWidth, height }, this.moduleInstances, item).render();
      }
    });
  }
}
