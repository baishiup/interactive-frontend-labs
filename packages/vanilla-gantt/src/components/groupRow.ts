import type { VfgGanttModules } from "../core";
import { hexToRgba } from "../helper/utils";
import type { nodeRowData } from "../modules/nodeRowManager";
import type { PositionType } from "../types";
import BaseComponent from "./_baseComponent";

const CELL_HEIGHT = 12;

export default class GroupRow extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, public data: nodeRowData<"group">) {
    super(position, moduleInstances);
  }

  public onClick() {
    const { NodeRowManager, Render } = this.moduleInstances;
    NodeRowManager.onCollapse(this.data.groupKey);
    Render.render();
  }

  public render() {
    const { Draw, Render, NodeRowManager, DateColumnManager } = this.moduleInstances;
    const { groupInfo } = this.data;
    Draw.save();

    // render scope
    if (this.data.groupDetail) {
      const { minDate, maxDate } = this.data.groupDetail;
      const startOffset = DateColumnManager.getDateOffset(minDate);
      const startX = DateColumnManager.offsetToX(startOffset);
      const dayCount = Math.max(
        1,
        maxDate.startOf(DateColumnManager.columnUnit).diff(minDate.startOf(DateColumnManager.columnUnit), DateColumnManager.columnUnit) + 1,
      );
      new GroupCell(
        {
          x: startX - DateColumnManager.columnWidth / 2,
          y: this.position.y + (this.position.height - CELL_HEIGHT) / 2,
          width: dayCount * DateColumnManager.columnWidth,
          height: CELL_HEIGHT,
        },
        this.moduleInstances,
        this,
      ).render();
    }

    let bgFillColor = Draw.style.backgroundColor;
    const paddingLeft = 20;
    const paddingRight = 20;
    Draw.fillRect(0, this.position.y + 1, Render.leftPanelStyle.width - 1 + Render.getFixedWidth(), this.position.height, bgFillColor);
    if (this.isHover) {
      bgFillColor = Draw.style.node.hoverBackgroundColor;
      Render.setCursor("pointer");
      Draw.fillRect(0, this.position.y + 1, this.position.width, this.position.height, bgFillColor);
    }
    Draw.line(
      [
        [0, this.position.y + this.position.height],
        [Render.leftPanelStyle.width + Render.getFixedWidth(), this.position.y + this.position.height],
      ],
      Draw.style.borderColor,
    );

    // arrow
    const direction = NodeRowManager.collapseState[this.data.groupKey] ? "bottom" : "top";
    Draw.fillTriangle(
      {
        width: 8,
        height: 6,
        x: paddingLeft,
        y: this.position.y + (this.position.height - 6) / 2,
      },
      Draw.style.node.groupArrowColor,
      direction,
    );

    Draw.attr({ fillStyle: Draw.style.node.groupNumColor });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "left";
    Draw.ctx.font = `${Draw.npx(13)}px Arial`;
    const count = `（${this.data.groupInfo.list.length}）`;
    const countWidth = Draw.measureTextWidth(count);
    Draw.fillText(count, Render.leftPanelStyle.width - paddingRight - countWidth, this.position.y + this.position.height / 2);

    Draw.attr({ fillStyle: Draw.style.node.groupColor });
    Draw.ctx.font = `bold ${Draw.npx(15)}px Arial`;
    const titleWidth = Render.leftPanelStyle.width - paddingLeft - paddingRight - 8 - paddingRight - countWidth;
    const title = NodeRowManager.config.getGroupName?.(groupInfo) ?? groupInfo.name;
    Draw.fillText(Draw.fittingString(title, titleWidth), paddingLeft + 20, this.position.y + this.position.height / 2, titleWidth);
    Draw.restore();
  }
}

class GroupCell extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, private groupRow: GroupRow) {
    super(position, moduleInstances);
  }

  public onClick() {
    const { NodeRowManager, Render } = this.moduleInstances;
    NodeRowManager.onCollapse(this.groupRow.data.groupKey);
    Render.render();
  }

  public render() {
    if (!this.groupRow.data.groupDetail) return;
    const { Draw, Render } = this.moduleInstances;
    const primaryColor = "#316ef5";
    Draw.fillRoundRect(this.position, 6, hexToRgba(primaryColor, 0.5).rgba);
    Draw.strokeRoundRect(this.position, 6, 2, primaryColor);
    if (this.isHover) {
      Render.setCursor("pointer");
    }
  }
}
