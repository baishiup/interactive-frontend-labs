import type { VfgGanttModules } from "../core";
import type { nodeRowData } from "../modules/nodeRowManager";
import type { PositionType } from "../types";
import BaseComponent from "./_baseComponent";

export default class AddRow extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, public data: nodeRowData<"addRow">) {
    super(position, moduleInstances);
  }

  public onClick() {
    this.moduleInstances.NodeRowManager.config.onAdd?.(this.data);
  }

  public render() {
    const { Draw, Render } = this.moduleInstances;
    Draw.save();
    Draw.line(
      [
        [0, this.position.y + this.position.height],
        [Draw.canvasWidth, this.position.y + this.position.height],
      ],
      Draw.style.borderColor,
    );
    if (this.isHover) Render.setCursor("pointer");
    Draw.attr({ fillStyle: Draw.style.addButton.color });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "left";
    Draw.ctx.font = `400 ${Draw.npx(13)}px Arial`;
    Draw.fillText("+ Add task", 92, this.position.y + this.position.height / 2);
    Draw.restore();
  }
}
