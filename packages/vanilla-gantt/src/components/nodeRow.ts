import type { VfgGanttModules } from "../core";
import type { nodeRowData } from "../modules/nodeRowManager";
import type { PositionType } from "../types";
import BaseComponent from "./_baseComponent";
import GanttCell from "./ganttCell";

export default class NodeRow extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, public data: nodeRowData<"node">) {
    super(position, moduleInstances);
  }

  public render() {
    const { Draw, Render, Event } = this.moduleInstances;
    Draw.save();
    if (this.data.validDateScope.length) {
      new GanttCell(this.moduleInstances, this.data, this).render();
    }

    Draw.fillRect(0, this.position.y + 1, Render.leftPanelStyle.width - 1, this.position.height, Draw.style.backgroundColor);
    Draw.line(
      [
        [0, this.position.y + this.position.height],
        [Render.leftPanelStyle.width, this.position.y + this.position.height],
      ],
      Draw.style.borderColor,
    );

    let paddingRight = 20;
    if (this.isHover) {
      Draw.fillRect(0, this.position.y, Draw.canvasWidth, this.position.height, Draw.style.node.hoverBackgroundColor);
      const previewButton = new PreviewButton(
        {
          width: 25,
          height: 25,
          x: Render.leftPanelStyle.width - 45,
          y: this.position.y + (this.position.height - 25) / 2,
        },
        this.moduleInstances,
        this,
      );
      previewButton.render();
      paddingRight += 35;
      if (Event.isDragCell) {
        const dragLineY = window.__VFG_GANTT.mousePosition.y < this.position.y + this.position.height / 2 ? this.position.y : this.position.y + this.position.height;
        Draw.line(
          [
            [0, dragLineY],
            [Draw.canvasWidth, dragLineY],
          ],
          "#316ef5",
        );
      }
    }

    Draw.attr({ fillStyle: Draw.style.node.color });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "left";
    Draw.ctx.font = `400 ${Draw.npx(14)}px Arial`;
    Draw.fillText(String(this.data.indexInGroup + 1), 30, this.position.y + this.position.height / 2);
    const title = Draw.fittingString(this.data.node.title || "Untitled", Render.leftPanelStyle.width - 112 - paddingRight);
    Draw.fillText(title, 92, this.position.y + this.position.height / 2);
    Draw.restore();
  }
}

class PreviewButton extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, private nodeRow: NodeRow) {
    super(position, moduleInstances);
  }

  public onClick() {
    this.moduleInstances.NodeRowManager.config.onPreview?.(
      this.nodeRow.data.node.id,
      this.moduleInstances.NodeRowManager.virtualNodeIdList,
    );
  }

  public render() {
    const { Draw, Render } = this.moduleInstances;
    if (this.isHover) Render.setCursor("pointer");
    Draw.fillRoundRect(this.position, 12.5, this.isHover ? Draw.style.previewButton.hoverBackgroundColor : Draw.style.previewButton.backgroundColor);
    Draw.attr({ fillStyle: this.isHover ? Draw.style.previewButton.hoverColor : Draw.style.previewButton.color });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "center";
    Draw.ctx.font = `600 ${Draw.npx(12)}px Arial`;
    Draw.fillText("↗", this.position.x + this.position.width / 2, this.position.y + this.position.height / 2);
  }
}
