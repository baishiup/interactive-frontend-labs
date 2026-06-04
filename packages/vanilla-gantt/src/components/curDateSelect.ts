import type { VfgGanttModules } from "../core";
import type { PositionType } from "../types";
import BaseComponent from "./_baseComponent";

export default class CurDateSelect extends BaseComponent {
  public onClick() {
    const { DateColumnManager, Event } = this.moduleInstances;
    Event.handleMoveX(DateColumnManager.getTodayLineScrollOffSet(), true);
  }

  public render() {
    const { Draw, Render } = this.moduleInstances;
    if (this.isHover) Render.setCursor("pointer");
    Draw.fillRoundRect(this.position, 4, this.isHover ? "#e8f1ff" : "#eef2f7");
    Draw.attr({ fillStyle: "#316ef5" });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "center";
    Draw.ctx.font = `500 ${Draw.npx(12)}px Arial`;
    Draw.fillText("今日", this.position.x + this.position.width / 2, this.position.y + this.position.height / 2);
  }
}
