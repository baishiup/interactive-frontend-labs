import type { Dayjs } from "dayjs";
import type { VfgGanttModules } from "../core";
import { hexToRgba } from "../helper/utils";
import type DateColumnManager from "../modules/dateColumnManager";
import type { nodeRowData } from "../modules/nodeRowManager";
import type { PositionType } from "../types";
import BaseComponent from "./_baseComponent";
import type NodeRow from "./nodeRow";

const CELL_HEIGHT = 32;

function genPosition(validDateScope: [Dayjs, Dayjs] | [], DateColumnManager: DateColumnManager, nodeRow: NodeRow) {
  const position = { x: 0, y: 0, width: 0, height: 0 };
  if (!validDateScope.length) return position;

  const startOffset = DateColumnManager.getDateOffset(validDateScope[0]);
  const startX = DateColumnManager.offsetToX(startOffset);
  const dayCount = Math.max(
    1,
    validDateScope[1].startOf("day").diff(validDateScope[0].startOf("day"), DateColumnManager.columnUnit) + 1,
  );
  position.x = startX - DateColumnManager.columnWidth / 2;
  position.y = nodeRow.position.y + (nodeRow.position.height - CELL_HEIGHT) / 2;
  position.width = dayCount * DateColumnManager.columnWidth;
  position.height = CELL_HEIGHT;
  return position;
}

export default class GanttCell extends BaseComponent {
  public validDateScope: [Dayjs, Dayjs] | [] = [];
  public progressHandle: ProgressDragHandle | null = null;

  constructor(
    moduleInstances: VfgGanttModules,
    public data: nodeRowData<"node">,
    private nodeRow: NodeRow,
  ) {
    const localDateScope = moduleInstances.NodeRowManager.getCellLocalDateChangeRecord(data.node.id, data.validDateScope);
    const validDateScope = localDateScope || data.validDateScope;
    super(genPosition(validDateScope, moduleInstances.DateColumnManager, nodeRow), moduleInstances);
    this.validDateScope = validDateScope;
  }

  public onClick() {
    this.moduleInstances.NodeRowManager.config.onPreview?.(
      this.nodeRow.data.node.id,
      this.moduleInstances.NodeRowManager.virtualNodeIdList,
    );
  }

  public render() {
    if (!this.validDateScope.length) return;
    const { Draw, Render, DateColumnManager, Event } = this.moduleInstances;
    const color = this.data.node.statusColor || "#316ef5";
    const bgColor = hexToRgba(color, 0.15).rgba;
    const progressColor = hexToRgba(color, 0.32).rgba;
    const mousePosition = window.__VFG_GANTT.mousePosition;
    let dragDateBg = "transparent";

    const isDragThisProgress = Event.isDragProgress && Event.isDragProgress.dragCell.ganttCell.data.node.id === this.data.node.id;

    if (Event.isDragCell && Event.isDragCell.dragCell.data.node.id === this.data.node.id) {
      this.position.x = mousePosition.x - Event.isDragCell.dragPointPositionInCell.x;
      this.position.y = mousePosition.y - Event.isDragCell.dragPointPositionInCell.y;
    }

    const isDragCurDate = Event.isDragDate && Event.isDragDate.dragDateSide.ganttCell.data.node.id === this.data.node.id;
    if (this.isHover || isDragCurDate) dragDateBg = color;
    if (isDragCurDate && Event.isDragDate) {
      if (Event.isDragDate.dragDateSide.direction === "left") {
        let offsetLeftX = this.position.x - mousePosition.x + 4;
        if (offsetLeftX + this.position.width < DateColumnManager.columnWidth) {
          offsetLeftX = -(this.position.width - DateColumnManager.columnWidth);
        }
        this.position.x -= offsetLeftX;
        this.position.width += offsetLeftX;
      } else {
        let offsetRightX = mousePosition.x - this.position.x - this.position.width + 4;
        if (offsetRightX + this.position.width < DateColumnManager.columnWidth) {
          offsetRightX = -(this.position.width - DateColumnManager.columnWidth);
        }
        this.position.width += offsetRightX;
      }
    }

    Draw.fillRoundRect(this.position, 8, bgColor);

    let progressPercent = this.moduleInstances.NodeRowManager.getCellProgressRecord(this.data.node.id);
    if (progressPercent === undefined) progressPercent = this.data.node.progress ?? 0;
    progressPercent = Math.min(Math.max(progressPercent, 0), 100);
    if (progressPercent > 0) {
      Draw.fillProgressArea(this.position.x, this.position.y, (this.position.width * progressPercent) / 100, this.position.height, 8, progressColor);
    }

    this.progressHandle = new ProgressDragHandle(
      {
        x: this.position.x + (this.position.width * progressPercent) / 100 - 8,
        y: this.position.y - 18,
        width: 16,
        height: 20,
      },
      this.moduleInstances,
      this,
      color,
    );
    if (this.isHover || isDragThisProgress || this.progressHandle.isHover) {
      this.progressHandle.render();
    }

    const iconX = this.position.x + 10;
    const iconY = this.position.y + 8;
    new StatusIcon({ x: iconX, y: iconY, width: 16, height: 16 }, this.moduleInstances, this, color).render();

    Draw.attr({ fillStyle: Draw.style.node.titleColor });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "left";
    Draw.ctx.font = `${Draw.npx(14)}px Arial`;
    Draw.fillText(this.data.node.title || "Untitled", this.position.x + 34, this.position.y + this.position.height / 2, this.position.width - 44);

    if ((this.isHover && !Event.isDragCell) || this.progressHandle?.isHover || isDragThisProgress) {
      Render.setCursor("pointer");
      Render.setRenderAfterAction(() => this.renderTooltip(progressPercent), 10);
    }

    this.renderPagination();

    new DragDateSide({ x: this.position.x, y: this.position.y, width: 8, height: this.position.height }, this.moduleInstances, "left", dragDateBg, this).render();
    new DragDateSide(
      { x: this.position.x + this.position.width - 8, y: this.position.y, width: 8, height: this.position.height },
      this.moduleInstances,
      "right",
      dragDateBg,
      this,
    ).render();
  }

  private renderTooltip(progressPercent: number) {
    if (!this.validDateScope.length) return;
    const { Draw } = this.moduleInstances;
    const count = Math.max(1, this.validDateScope[1].startOf("day").diff(this.validDateScope[0].startOf("day"), "day") + 1);
    const displayText = `${this.validDateScope[0].format("YYYY/MM/DD")} - ${this.validDateScope[1].format("YYYY/MM/DD")}，共${count}天，${progressPercent}%`;
    Draw.save();
    Draw.attr({ fillStyle: "#fff" });
    Draw.ctx.textBaseline = "top";
    Draw.ctx.textAlign = "left";
    Draw.ctx.font = `${Draw.npx(13)}px Arial`;
    const textInfo = Draw.ctx.measureText(displayText);
    const padding = 6;
    const width = textInfo.width / window.devicePixelRatio + padding * 2;
    const height = 28;
    let x = window.__VFG_GANTT.mousePosition.x - width / 2;
    let y = this.position.y + this.position.height + padding;
    const canvas = this.moduleInstances.Render.doms.container;
    if (x + width > canvas.clientWidth) x = canvas.clientWidth - width;
    if (x < 0) x = 0;
    if (y + height > canvas.clientHeight) y = canvas.clientHeight - height;
    Draw.fillRoundRect({ x, y, width, height }, 5, "#4a4b4f");
    Draw.fillText(displayText, x + padding, y + padding + 2);
    Draw.restore();
  }

  private renderPagination() {
    if (!this.validDateScope.length) return;
    const { DateColumnManager, Draw, Render } = this.moduleInstances;
    const columnList = DateColumnManager.columnList;
    if (!columnList.length) return;
    const getUnit = DateColumnManager.columnUnit === "day" ? "YYYYMMDD" : "YYYYMM";
    const startDateColDateNum = Number(columnList[0].dayInstance.format(getUnit));
    const endDateColDateNum = Number(columnList[columnList.length - 1].dayInstance.format(getUnit));
    const renderPaginationStart = startDateColDateNum >= Number(this.validDateScope[0].format(getUnit));
    const renderPaginationEnd = endDateColDateNum <= Number(this.validDateScope[1].format(getUnit));
    if (renderPaginationStart) {
      new Pagination({ width: 20, height: 20, x: Render.leftPanelStyle.width + 10, y: this.nodeRow.position.y + 12 }, this.moduleInstances, "start", this).render();
    }
    if (renderPaginationEnd) {
      new Pagination({ width: 20, height: 20, x: Draw.canvasWidth - 30, y: this.nodeRow.position.y + 12 }, this.moduleInstances, "end", this).render();
    }
  }

  public getCurrentIsHover() {
    const { x, y } = window.__VFG_GANTT.mousePosition;
    return this.isPositionInside(x, y) || this.progressHandle?.isHover || false;
  }
}

class Pagination extends BaseComponent {
  constructor(
    position: PositionType,
    moduleInstances: VfgGanttModules,
    private type: "start" | "end",
    private cell: GanttCell,
  ) {
    super(position, moduleInstances);
  }

  public onClick() {
    const { DateColumnManager, Event } = this.moduleInstances;
    const target = this.type === "start" ? this.cell.validDateScope[0] : this.cell.validDateScope[1];
    Event.handleMoveX(DateColumnManager.getDateOffset(target as Dayjs), true);
  }

  public render() {
    const { Draw, Render } = this.moduleInstances;
    if (this.isHover) Render.setCursor("pointer");
    Draw.fillRoundRect(this.position, 2, this.isHover ? Draw.style.pagination.hoverBackgroundColor : Draw.style.pagination.backgroundColor);
    Draw.attr({ fillStyle: this.isHover ? Draw.style.pagination.hoverColor : Draw.style.pagination.color });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "center";
    Draw.ctx.font = `${Draw.npx(12)}px Arial`;
    Draw.fillText(this.type === "start" ? "‹" : "›", this.position.x + this.position.width / 2, this.position.y + this.position.height / 2);
  }
}

class StatusIcon extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, private ganttCell: GanttCell, private iconColor: string) {
    super(position, moduleInstances);
  }

  public onClick() {
    this.ganttCell.onClick();
  }

  public render() {
    const { Draw } = this.moduleInstances;
    if (this.isHover) {
      Draw.fillRoundRect(this.position, 8, hexToRgba(this.iconColor, 0.3).rgba);
    }
    Draw.fillRoundRect({ x: this.position.x + 4, y: this.position.y + 4, width: 8, height: 8 }, 4, this.iconColor);
  }
}

export class DragDateSide extends BaseComponent {
  constructor(
    position: PositionType,
    moduleInstances: VfgGanttModules,
    public direction: "left" | "right",
    private bgColor: string,
    public ganttCell: GanttCell,
  ) {
    super(position, moduleInstances);
  }

  public render() {
    const { Draw, Render } = this.moduleInstances;
    Draw.fillRoundRect(this.position, 4, this.bgColor);
    if (this.isHover) Render.setCursor("ew-resize");
  }
}

export class ProgressDragHandle extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, public ganttCell: GanttCell, private bgColor: string) {
    super(position, moduleInstances);
  }

  public render() {
    const { Draw, Render } = this.moduleInstances;
    Render.setRenderAfterAction(() => {
      Draw.fillRoundRect({ x: this.position.x + 5, y: this.position.y + 6, width: 6, height: 14 }, 3, this.bgColor);
    }, 8);
    if (this.isHover) Render.setCursor("ew-resize");
  }
}
