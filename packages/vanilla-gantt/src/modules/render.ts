import $ from "../helper/dom";
import Log from "../helper/log";
import BaseModule from "./_baseModule";

type AfterActionType = {
  priorityWeight: number;
  action: () => void;
};

export default class Render extends BaseModule {
  public static CSS = {
    wrapper: "vfg-gantt-wrapper",
    canvasWrapper: "vfg-gantt-canvas-wrapper",
    canvas: "vfg-gantt-canvas",
  };

  public doms: Record<string, HTMLElement> = {};
  public leftPanelStyle = { width: 270 };
  public scrollDistance = { left: 0 };
  public fixedColWidth = 150;
  private isFirstRender = true;
  private cursorList: string[] = [];
  private forceCursors: string[] = [];
  private renderAfterActionList: AfterActionType[] = [];
  private frame: number | null = null;

  public prepare() {
    if (!this.config.container) {
      Log.error("config.container 不能为空");
      return;
    }
    const container = $.getContainer(this.config.container);
    if (!container) throw new Error("VanillaGantt container was not found.");

    this.doms.container = container;
    this.doms.container.classList.add("vfg-gantt-container");
    this.doms.wrapper = $.make("div", [Render.CSS.wrapper]);
    this.doms.container.append(this.doms.wrapper);
    this.doms.canvasWrapper = $.make("div", [Render.CSS.canvasWrapper]);
    this.doms.wrapper.append(this.doms.canvasWrapper);
    this.doms.canvas = $.make("canvas", [Render.CSS.canvas]);
    this.doms.canvasWrapper.append(this.doms.canvas);
    this.moduleInstances.Event.bootstrap();
  }

  public setCursor(cursor: string, force = false) {
    if (force) this.forceCursors.push(cursor);
    else this.cursorList.push(cursor);
  }

  /**
   * 需要在render流程结束后触发的动作
   * 比如渲染更高层级的层级，按顺序，可设置优先级
   */
  public setRenderAfterAction(action: () => void, priorityWeight = 0) {
    this.renderAfterActionList.push({ action, priorityWeight });
  }

  private runRenderAfterActionList() {
    this.renderAfterActionList
      .sort((a, b) => b.priorityWeight - a.priorityWeight)
      .forEach((item) => item.action());
  }

  private renderCursor() {
    const forceCursor = this.forceCursors.at(-1);
    const lastCursor = this.cursorList.at(-1);
    this.doms.wrapper.style.cursor = forceCursor || lastCursor || "default";
  }

  public render = () => {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      const { DateColumnManager, Draw, NodeRowManager, Event } = this.moduleInstances;
      Draw.genStyle();
      // 清空components
      window.__VFG_GANTT.components = [];
      // 清空afteraction
      this.renderAfterActionList = [];
      // 清空光标列表
      this.cursorList = [];
      this.forceCursors = [];

      const rect = this.doms.container.getBoundingClientRect();
      Draw.resize(rect.width || 900, rect.height || 560);
      Draw.clear();
      Draw.fillRect(0, 0, Draw.canvasWidth, Draw.canvasHeight, Draw.style.backgroundColor);

      // 1. render DateColumnManager column
      DateColumnManager.renderColumns();
      // 2. render left box
      this.renderLeftBox();
      // 3. render NodeRowManager nodeRow
      NodeRowManager.render();
      // 4. render DateColumnManager head
      DateColumnManager.renderHead();
      // 5. render Left head
      this.renderLeftHead();

      if (this.isFirstRender) {
        this.isFirstRender = false;
        Event.handleMoveX(DateColumnManager.getTodayLineScrollOffSet(), true);
      }

      // 执行afterAction
      this.runRenderAfterActionList();
      // 设置光标样式
      this.renderCursor();
    });
  };

  public getFixedWidth() {
    return 0;
  }

  public renderLeftBox() {
    const { Draw } = this.moduleInstances;
    Draw.save();
    Draw.fillRect(0, 0, this.leftPanelStyle.width, Draw.canvasHeight, Draw.style.backgroundColor);
    Draw.line(
      [
        [this.leftPanelStyle.width, 0],
        [this.leftPanelStyle.width, Draw.drawHeight],
      ],
      Draw.style.borderColor,
    );
    Draw.restore();
  }

  public renderLeftHead() {
    const { Draw } = this.moduleInstances;
    Draw.save();
    Draw.fillRect(0, 0, this.leftPanelStyle.width - 1, 80, Draw.style.head.backgroundColor);
    Draw.line(
      [
        [0, 80],
        [this.leftPanelStyle.width, 80],
      ],
      Draw.style.borderColor,
    );
    Draw.attr({ fillStyle: Draw.style.headLeft.color });
    Draw.ctx.textBaseline = "middle";
    Draw.ctx.textAlign = "left";
    Draw.ctx.font = `600 ${Draw.npx(14)}px Arial`;
    Draw.fillText("序号", 30, 40);
    Draw.fillText("标题", 92, 40);
    Draw.restore();
  }

  public destroy() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.doms.container?.replaceChildren();
    this.doms.container?.classList.remove("vfg-gantt-container");
  }
}
