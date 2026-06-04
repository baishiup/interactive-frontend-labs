import type { Dayjs } from "dayjs";
import GanttCell, { DragDateSide, ProgressDragHandle } from "../components/ganttCell";
import BaseModule from "./_baseModule";
import type { nodeRowData } from "./nodeRowManager";

type DragCellDirectionType = "left" | "right" | "up" | "down";
type DragDateDirectionType = "left" | "right";

type DragCellType =
  | false
  | {
      dragCell: GanttCell;
      dragPointPositionInCell: { x: number; y: number };
      dragMoveStatus: { direction: DragCellDirectionType; step: number } | null;
    };

type DragDateType =
  | false
  | {
      dragDateSide: DragDateSide;
      dragMoveStatus: { direction: DragDateDirectionType; step: number } | null;
    };

export default class Event extends BaseModule {
  private isMouseDown = false;
  public mosueDownPosition = { x: 0, y: 0 };
  public isDragCell: DragCellType = false;
  public isDragDate: DragDateType = false;
  public isDragProgress: { dragCell: ProgressDragHandle } | false = false;

  public bootstrap() {
    const { Listeners, Render } = this.moduleInstances;
    Listeners.on(window, "resize", Render.render);
    Listeners.on(Render.doms.wrapper, "wheel", this.onWrapperMouseWheel as EventListener);
    Listeners.on(Render.doms.wrapper, "mousemove", this.onWrapperMouseMove as EventListener);
    Listeners.on(Render.doms.wrapper, "click", this.onWrapperClick as EventListener);
    Listeners.on(Render.doms.wrapper, "contextmenu", this.onWrapperContextmenu as EventListener);
    Listeners.on(Render.doms.wrapper, "mousedown", this.onWrapperMouseDown as EventListener);
    Listeners.on(document, "mouseup", this.onWrapperMouseUp as EventListener);
  }

  // 鼠标滚轮
  private onWrapperMouseWheel = (event: WheelEvent) => {
    let preventDefault = true;
    const absDeltaX = Math.abs(event.deltaX);
    const absDeltaY = Math.abs(event.deltaY);
    const dominantDelta = Math.max(absDeltaY, absDeltaX);
    if (dominantDelta === absDeltaX) this.handleMoveX(event.deltaX);
    if (dominantDelta === absDeltaY) {
      if (event.shiftKey) this.handleMoveX(event.deltaY);
      else preventDefault = this.handleMoveY(event.deltaY);
    }
    if (preventDefault) event.preventDefault();
  };

  private onWrapperMouseDown = (event: MouseEvent) => {
    const { x, y } = this.getPositionOfCanvas(event.pageX, event.pageY);
    this.mosueDownPosition = { x, y };
    this.isMouseDown = true;
  };

  private onWrapperMouseUp = (event: MouseEvent) => {
    if (!this.isMouseDown) return;
    const { Render, Listeners, DateColumnManager, NodeRowManager } = this.moduleInstances;
    this.isMouseDown = false;

    if (this.isDragCell) {
      Listeners.on(Render.doms.wrapper, "click", this.hackClick as EventListener, { capture: true, once: true });
      const { x, y } = this.getPositionOfCanvas(event.pageX, event.pageY);
      const dropCellX = x - this.isDragCell.dragPointPositionInCell.x;
      const rowInfo = NodeRowManager.getRowByPositionY(y);
      if (rowInfo && rowInfo.row.type === "node") {
        if (rowInfo.row.node.id !== this.isDragCell.dragCell.data.node.id) {
          this.config.onMove?.(this.isDragCell.dragCell.data.node, rowInfo.row.node, rowInfo.relation);
        }
        const dragCellStartDay = this.isDragCell.dragCell.validDateScope[0] as Dayjs;
        const dragCellEndDay = this.isDragCell.dragCell.validDateScope[1] as Dayjs;
        const dropDay = DateColumnManager.xToDay(dropCellX);
        if (!dragCellStartDay.isSame(dropDay, DateColumnManager.columnUnit)) {
          const diff = dropDay.startOf(DateColumnManager.columnUnit).diff(dragCellStartDay.startOf(DateColumnManager.columnUnit), DateColumnManager.columnUnit);
          const start = dragCellStartDay.add(diff, DateColumnManager.columnUnit);
          const end = dragCellEndDay.add(diff, DateColumnManager.columnUnit);
          this.config.onDateChange?.(this.isDragCell.dragCell.data.node, start, end);
          NodeRowManager.setCellLocalDateChangeRecord(this.isDragCell.dragCell.data.node.id, start, end);
        }
      }
      this.isDragCell = false;
    }

    if (this.isDragDate) {
      Listeners.on(Render.doms.wrapper, "click", this.hackClick as EventListener, { capture: true, once: true });
      const { x } = this.getPositionOfCanvas(event.pageX, event.pageY);
      const dropDay = DateColumnManager.xToDay(x);
      const ganttCell = this.isDragDate.dragDateSide.ganttCell;
      const oldStartDate = ganttCell.validDateScope[0] as Dayjs;
      const oldEndDate = ganttCell.validDateScope[1] as Dayjs;
      const newStartDate = this.isDragDate.dragDateSide.direction === "left" ? dropDay : oldStartDate;
      const newEndDate = this.isDragDate.dragDateSide.direction === "right" ? dropDay : oldEndDate;
      const changed =
        !newStartDate.isSame(oldStartDate, DateColumnManager.columnUnit) ||
        !newEndDate.isSame(oldEndDate, DateColumnManager.columnUnit);
      if (changed) {
        this.config.onDateChange?.(ganttCell.data.node, newStartDate, newEndDate);
        NodeRowManager.setCellLocalDateChangeRecord(ganttCell.data.node.id, newStartDate, newEndDate);
      }
      this.isDragDate = false;
    }

    if (this.isDragProgress) {
      Listeners.on(Render.doms.wrapper, "click", this.hackClick as EventListener, { capture: true, once: true });
      const { x } = this.getPositionOfCanvas(event.pageX, event.pageY);
      const ganttCell = this.isDragProgress.dragCell.ganttCell;
      const { width, x: cellX } = ganttCell.position;
      const percent = Math.round(Math.min(Math.max(((x - cellX) / width) * 100, 0), 100));
      NodeRowManager.setCellProgressRecord(ganttCell.data.node.id, percent);
      this.config.onProgressChange?.(ganttCell.data.node, percent);
      this.isDragProgress = false;
    }

    Render.render();
  };

  private hackClick = (event: MouseEvent) => {
    event.stopPropagation();
  };

  private onWrapperMouseMove = (event: MouseEvent) => {
    const { Render, Draw, NodeRowManager } = this.moduleInstances;
    const { x, y } = this.getPositionOfCanvas(event.pageX, event.pageY);
    window.__VFG_GANTT.mousePosition = { x, y };

    if (this.isMouseDown) {
      if (!this.isDragCell && !this.isDragDate && !this.isDragProgress) {
        const isDragging = Math.abs(x - this.mosueDownPosition.x) >= 5 || Math.abs(y - this.mosueDownPosition.y) >= 5;
        if (isDragging) {
          const component = this.getComponentByPosition(this.mosueDownPosition.x, this.mosueDownPosition.y);
          if (component instanceof DragDateSide) {
            this.isDragDate = { dragDateSide: component, dragMoveStatus: null };
          } else if (component instanceof ProgressDragHandle) {
            this.isDragProgress = { dragCell: component };
          } else if (component instanceof GanttCell) {
            this.isDragCell = {
              dragCell: component,
              dragPointPositionInCell: {
                x: this.mosueDownPosition.x - component.position.x,
                y: this.mosueDownPosition.y - component.position.y,
              },
              dragMoveStatus: null,
            };
          }
        }
      }

      if (this.isDragProgress) {
        const ganttCell = this.isDragProgress.dragCell.ganttCell;
        const percent = Math.min(Math.max(((x - ganttCell.position.x) / ganttCell.position.width) * 100, 0), 100);
        NodeRowManager.setCellProgressRecord(ganttCell.data.node.id, Math.round(percent));
      }

      if (this.isDragCell || this.isDragDate || this.isDragProgress) {
        const activeX = { left: Render.leftPanelStyle.width + 80, right: Draw.canvasWidth - 80 };
        if (this.isDragCell || this.isDragDate) {
          let deltaX = 0;
          let directionX: DragCellDirectionType | DragDateDirectionType = "left";
          if (x < activeX.left) {
            deltaX = x - activeX.left;
            directionX = "left";
          } else if (x > activeX.right) {
            deltaX = x - activeX.right;
            directionX = "right";
          }
          const dragMoveStatus = Math.abs(deltaX) > 0 ? { direction: directionX, step: deltaX / 5 } : null;
          if (this.isDragDate) this.isDragDate.dragMoveStatus = dragMoveStatus as { direction: DragDateDirectionType; step: number } | null;
          if (this.isDragCell) this.isDragCell.dragMoveStatus = dragMoveStatus as { direction: DragCellDirectionType; step: number } | null;
        }
      }
    }
    Render.render();
  };

  private onWrapperClick = (event: MouseEvent) => {
    const { x, y } = this.getPositionOfCanvas(event.pageX, event.pageY);
    this.getComponentByPosition(x, y)?.onClick(x, y);
  };

  private onWrapperContextmenu = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  public handleMoveX = (delta: number, force?: boolean) => {
    /**
     * x轴无限滚动，
     * 每次滚动到 0 或者 maxwidth ，重置scroll到中心，继续叠加
     */
    const { Render, DateColumnManager, HorizontalScrollbar, Draw } = this.moduleInstances;
    const maxScrollWidth = DateColumnManager.scrollWidth - (Draw.canvasWidth - Render.leftPanelStyle.width);
    const moveDelta = force ? delta : Render.scrollDistance.left + delta;
    Render.scrollDistance.left = moveDelta;
    if (moveDelta < 0) HorizontalScrollbar.move({ left: maxScrollWidth + (moveDelta % maxScrollWidth) });
    else if (moveDelta > maxScrollWidth) HorizontalScrollbar.move({ left: moveDelta % maxScrollWidth });
    else HorizontalScrollbar.move({ left: moveDelta });
  };

  public handleMoveY = (delta: number) => {
    const { VerticalScrollbar } = this.moduleInstances;
    const moveDelta = VerticalScrollbar.scrollTop + delta;
    if (moveDelta > 0) {
      const isAtBottom = moveDelta >= VerticalScrollbar.doms.scrollbarInner.offsetHeight - VerticalScrollbar.doms.scrollbar.offsetHeight;
      VerticalScrollbar.move({ top: moveDelta });
      return !isAtBottom;
    }
    VerticalScrollbar.move({ top: 0 });
    return false;
  };

  public getPositionOfCanvas(pageX: number, pageY: number) {
    /**
     * 获取Event在canvas的坐标
     */
    const rect = this.moduleInstances.Render.doms.container.getBoundingClientRect();
    return { x: pageX - rect.x, y: pageY - rect.y };
  }

  public getComponentByPosition(x: number, y: number) {
    /**
     * 获取position位置的组件
     */
    for (let index = window.__VFG_GANTT.components.length - 1; index > -1; index -= 1) {
      const item = window.__VFG_GANTT.components[index];
      if (item.isPositionInside(x, y)) return item;
    }
    return undefined;
  }
}
