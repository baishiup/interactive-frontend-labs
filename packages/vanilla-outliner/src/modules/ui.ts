import $ from "../helper/dom";
import Log from "../helper/log";
import BaseModule from "./_baseModule";

export default class UI extends BaseModule {
  public static CSS = {
    wrapper: "vfo-tree-wrapper",
    displayTool: "vfo-tree-display-tool",
    header: "vfo-tree-header",
    tree: "vfo-tree-tree",
    widget: "vfo-tree-widget",
    bottomTool: "vfo-tree-bottom-tool",
  };

  public display = true;

  public prepare() {
    this.drawUI();
  }

  private drawUI() {
    if (!this.config.container) {
      Log.error("config.container 不能为空");
      return;
    }

    // make ui element
    this.doms.container = $.getContainer(this.config.container) as HTMLElement;
    this.doms.container.classList.add("vfo-root");
    this.doms.wrapper = $.make("div", [UI.CSS.wrapper]);

    // make display tool
    this.makeDisplayTool();

    // make tree
    this.doms.tree = $.make("div", [UI.CSS.tree]);
    this.doms.widget = $.make("div", UI.CSS.widget);
    this.doms.wrapper.append(this.doms.tree);
    this.doms.container.replaceChildren(this.doms.wrapper);
    this.doms.wrapper.append(this.doms.widget);
  }

  private makeDisplayTool() {
    this.doms.displayTool = $.make("div", UI.CSS.displayTool);
    this.doms.wrapper.appendChild(this.doms.displayTool);

    this.doms.displayToolShow = $.make("div", `${UI.CSS.displayTool}-show`);
    this.doms.displayToolShow.style.display = "none";
    const showBtn = $.make("button", "btn");
    showBtn.appendChild($.makeTextNode("显示子主题"));
    this.doms.displayToolShow.appendChild(showBtn);
    this.doms.displayTool.appendChild(this.doms.displayToolShow);

    this.doms.displayToolHide = $.make("div", `${UI.CSS.displayTool}-hide`);
    // 展示仓库里保留显示/隐藏子主题的结构，隐藏按钮本轮不挂业务入口
    this.doms.displayTool.appendChild(this.doms.displayToolHide);

    showBtn.onclick = () => this.onDisplayChange(true);
  }

  private onDisplayChange(state: boolean) {
    this.display = state;
    this.doms.displayToolShow.style.display = state ? "none" : "flex";
    this.doms.displayToolHide.style.display = state ? "flex" : "none";
    this.doms.tree.style.display = state ? "block" : "none";
  }

  public destroy() {
    this.doms.container?.replaceChildren();
  }
}
