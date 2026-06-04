import type { VfgGanttModules } from "../core";
import type { PositionType } from "../types";

export type { PositionType as positionType };

export default class BaseComponent {
  protected moduleInstances: VfgGanttModules;
  public position: PositionType;
  public isHover = false;

  constructor(position: PositionType, moduleInstances: VfgGanttModules) {
    this.moduleInstances = moduleInstances;
    this.position = position;
    window.__VFG_GANTT.components.push(this);
    this.isHover = this.getCurrentIsHover();
  }

  public getCurrentIsHover() {
    const { x, y } = window.__VFG_GANTT.mousePosition;
    return this.isPositionInside(x, y);
  }

  public isPositionInside(x: number, y: number) {
    return (
      x > this.position.x &&
      x < this.position.x + this.position.width &&
      y > this.position.y &&
      y < this.position.y + this.position.height
    );
  }

  public onClick(_x: number, _y: number) {}
}
