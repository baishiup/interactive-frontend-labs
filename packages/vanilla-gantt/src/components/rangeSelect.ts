import type { VfgGanttModules } from "../core";
import type { PositionType } from "../types";
import BaseComponent from "./_baseComponent";

type RangeConfig = {
  key: "week" | "month" | "year";
  name: string;
};

export default class RangeSelect extends BaseComponent {
  constructor(position: PositionType, moduleInstances: VfgGanttModules, private config: RangeConfig) {
    super(position, moduleInstances);
  }

  public onClick() {
    this.moduleInstances.DateColumnManager.setRange(this.config.key);
  }

  public render() {
    const { Draw, Render, DateColumnManager } = this.moduleInstances;
    Draw.save();
    let fillColor = Draw.style.rangeSelect.backgroundColor;
    let textColor = Draw.style.rangeSelect.color;
    const active = DateColumnManager.range === this.config.key;
    if (this.isHover) Render.setCursor("pointer");
    if (active || this.isHover) {
      fillColor = Draw.style.rangeSelect.hoverBackgroundColor;
      textColor = Draw.style.rangeSelect.hoverColor;
    }
    Draw.fillRoundRect(this.position, 5, fillColor);
    Draw.attr({ fillStyle: textColor });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "center";
    Draw.ctx.font = `${Draw.npx(13)}px Arial`;
    Draw.fillText(this.config.name, this.position.x + this.position.width / 2, this.position.y + this.position.height / 2 + 1);
    Draw.restore();
  }
}
