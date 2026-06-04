import $ from "../helper/dom";
import NodeView from "../node/nodeView";
import BaseModule from "./_baseModule";

export default class RectangleSelection extends BaseModule {
  public Css = {
    wrapper: "vfo-tree-rectselect-container",
    rect: "vfo-tree-rectselect-rect",
  };

  private isMouseDown = false;
  private startX = 0;
  private startY = 0;
  private mouseX = 0;
  private mouseY = 0;

  public prepare() {
    this.enableModuleBindings();
  }

  private enableModuleBindings() {
    const { UI, Listeners } = this.moduleInstances;

    this.doms.wrapper = $.make("div", this.Css.wrapper);
    this.doms.rect = $.make("div", this.Css.rect);
    this.doms.wrapper.append(this.doms.rect);
    UI.doms.wrapper.append(this.doms.wrapper);

    Listeners.on(UI.doms.container, "mousedown", this.mouseDown);
    Listeners.on(document, "mousemove", this.mouseMove);
    Listeners.on(UI.doms.container, "mouseleave", this.mouseLeave);
    Listeners.on(document, "mouseup", this.mouseUp);
  }

  /**
   * 鼠标按下
   */
  private mouseDown = (event: Event) => {
    if (!(event instanceof MouseEvent)) return;
    this.startSelection(event);
  };

  /**
   * 鼠标移动
   */
  private mouseMove = (event: Event) => {
    if (!(event instanceof MouseEvent)) return;
    this.changingRect(event);
  };

  /**
   * 鼠标离开这个区域
   */
  private mouseLeave = () => {};

  /**
   * 鼠标松开
   */
  private mouseUp = () => {
    this.endSelection();
  };

  private startSelection(event: MouseEvent) {
    if (event.button !== 0) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    // rectangle 只处理节点 wrapper 之外的事件
    if (target.closest(`.${NodeView.Css.wrapper}`)) return;
    if (!this.moduleInstances.UI.doms.container.contains(target)) return;

    this.startX = event.clientX;
    this.startY = event.clientY;
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
    this.isMouseDown = true;
    this.doms.rect.style.display = "block";
    this.updateRect();
    this.moduleInstances.CrossNodeSelection.clearSelection();
    event.preventDefault();
  }

  private changingRect(event: MouseEvent) {
    if (!this.isMouseDown) return;
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
    this.updateRect();
    this.getNodeForMouseSelection();
    event.preventDefault();
  }

  private endSelection() {
    if (!this.isMouseDown) return;
    this.isMouseDown = false;
    this.doms.rect.style.display = "none";
    this.doms.rect.style.left = "";
    this.doms.rect.style.width = "";
    this.doms.rect.style.top = "";
    this.doms.rect.style.height = "";
  }

  private updateRect() {
    const left = Math.min(this.startX, this.mouseX);
    const top = Math.min(this.startY, this.mouseY);
    const width = Math.abs(this.mouseX - this.startX);
    const height = Math.abs(this.mouseY - this.startY);
    this.doms.rect.style.left = `${left}px`;
    this.doms.rect.style.top = `${top}px`;
    this.doms.rect.style.width = `${width}px`;
    this.doms.rect.style.height = `${height}px`;
  }

  private getNodeForMouseSelection() {
    // 根据矩形范围收集命中的节点，并交给 CrossNodeSelection 统一同步选中状态
    const selectionRect = {
      left: Math.min(this.startX, this.mouseX),
      right: Math.max(this.startX, this.mouseX),
      top: Math.min(this.startY, this.mouseY),
      bottom: Math.max(this.startY, this.mouseY),
    };
    const selectedIds: string[] = [];
    this.moduleInstances.ViewManager.nodeViewMap.forEach((nodeView) => {
      const nodeRect = nodeView.doms.wrapper.getBoundingClientRect();
      if (this.isRectIntersect(selectionRect, nodeRect)) {
        selectedIds.push(nodeView.id);
      }
    });
    this.moduleInstances.CrossNodeSelection.setSelection(selectedIds);
  }

  private isRectIntersect(a: Pick<DOMRect, "left" | "right" | "top" | "bottom">, b: DOMRect) {
    return a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
  }

  public destroy() {
    const { UI, Listeners } = this.moduleInstances;
    Listeners.off(UI.doms.container, "mousedown", this.mouseDown);
    Listeners.off(document, "mousemove", this.mouseMove);
    Listeners.off(UI.doms.container, "mouseleave", this.mouseLeave);
    Listeners.off(document, "mouseup", this.mouseUp);
    this.doms.wrapper?.remove();
  }
}
