import $ from "../helper/dom";
import BaseModule from "./_baseModule";

type DirectionType = "vertical" | "horizontal";

export default class Scrollbar extends BaseModule {
  public doms: Record<string, HTMLElement> = {};

  public static CSS = {
    vertical: "vfg-gantt-scroll-vertical",
    horizontal: "vfg-gantt-scroll-horizontal",
  };

  constructor(core: ConstructorParameters<typeof BaseModule>[0], private direction: DirectionType) {
    super(core);
  }

  public get scrollTop() {
    return this.doms.scrollbar.scrollTop;
  }

  public get scrollLeft() {
    return this.doms.scrollbar.scrollLeft;
  }

  public prepare() {
    const { Render, DateColumnManager } = this.moduleInstances;
    const className = Scrollbar.CSS[this.direction];
    this.doms.scrollbar = $.make("div", className);
    Render.doms.wrapper.append(this.doms.scrollbar);
    this.doms.scrollbarInner = $.make("div", `${className}-inner`);
    this.doms.scrollbar.append(this.doms.scrollbarInner);
    if (this.direction === "vertical") {
      this.doms.scrollbarInner.style.height = "0px";
    } else {
      this.doms.scrollbarInner.style.width = `${DateColumnManager.scrollWidth}px`;
    }
    this.doms.scrollbar.onwheel = (event) => event.stopPropagation();
    this.doms.scrollbar.onscroll = (event) => {
      event.stopPropagation();
      this.moduleInstances.Render.render();
    };
  }

  public move(opt: ScrollToOptions) {
    this.doms.scrollbar.scroll(opt);
  }

  public setInner(length: number) {
    if (this.direction === "vertical") this.doms.scrollbarInner.style.height = `${length}px`;
    else this.doms.scrollbarInner.style.width = `${length}px`;
  }
}
