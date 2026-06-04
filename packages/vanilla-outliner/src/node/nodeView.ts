import type { ConfigType } from "../types";
import $ from "../helper/dom";
import type ViewManager from "../modules/viewManager";
import type { TreeNode } from "./model";

type NodeViewDoms = {
  wrapper: HTMLElement;
  indent: HTMLElement;
  expand: HTMLElement;
  bullet: HTMLElement;
  content: HTMLElement;
  title: HTMLElement;
};

const noopPart = {
  render() {},
  mount() {},
  display() {},
  destroy() {},
};

export default class NodeView {
  public static Css = {
    wrapper: "vfo-tree-node",
    indent: "vfo-tree-node-indent",
    expand: "vfo-tree-node-expand",
    bullet: "vfo-tree-node-bullet",
    content: "vfo-tree-node-content",
    title: "vfo-tree-node-title",
    inlineBlock: "vfo-tree-node-inlineblock",
    mainText: "vfo-tree-node-maintext",
    temp: "vfo-tree-node-temp",
    addMenu: "vfo-tree-node-addmenu",
    status: "vfo-tree-node-status",
    menu: "vfo-tree-node-menu",
  };

  public id: string;
  public doms = {} as NodeViewDoms;
  public editTitle = "";
  public draged = false;
  public temp = noopPart;
  public addMenu = noopPart;
  public status = noopPart;
  public menu = noopPart;
  public inlineBlock = noopPart;
  public mainText = {
    isEmpty: true,
    focus() {},
    insertText() {},
    render() {},
    destroy() {},
  };
  public permission = {
    canEdit: true,
    canDelete: true,
    isProtect: false,
    isAutoGenTitle: false,
    isFilterNode: false,
  };

  private isFocus = false;
  private editTimer: ReturnType<typeof setTimeout> | null = null;

  public get node() {
    return this._node;
  }

  public get isExpand() {
    const hideChildren = this.node.prop._sys_hideChildren || this.node.prop._sys_hideWorkAreaChildren;
    if (hideChildren) return false;
    return this.viewManager.expandIds.has(this.node.id);
  }

  public set selected(state: boolean) {
    this.doms.wrapper.classList.toggle("selected", state);
  }

  public get selected() {
    return this.doms.wrapper.classList.contains("selected");
  }

  constructor(
    public _node: TreeNode,
    public config: ConfigType,
    public viewManager: ViewManager,
  ) {
    this.id = _node.id;
    this.editTitle = _node.title;
    this.render();
    this.internalEvents();
    this.viewManager.moduleInstances.NodeEvent.bindNodeEvents(this);
    this.viewManager.moduleInstances.DragNDrop.bind(this.doms.wrapper, this.id);
  }

  public render() {
    this.make();
    this.renderIndent();
    this.renderExpand();
    this.renderBullet();
    this.renderTitle();
    this.toggleWrapperClassList();
  }

  public focus(offset = this.editTitle.length) {
    this.doms.title.focus();
    $.setAnchor(this.doms.title.firstChild, offset, offset, this.config.scrollingContainer as string | undefined);
  }

  public renderIndent() {
    this.doms.indent.innerHTML = "";
    const curLevel = this.node.level - this.viewManager.rootLevel - 1;
    if (curLevel > 0) {
      new Array(curLevel).fill("").forEach(() => {
        this.doms.indent.appendChild($.make("div", `${NodeView.Css.indent}-item`));
      });
    }
  }

  public renderExpand() {
    this.doms.expand.innerHTML = "";
    if (!this.node.children.length) return;
    const inner = $.make("div", `${NodeView.Css.expand}-inner`);
    const icon = $.make("i", `${NodeView.Css.expand}-icon`);
    icon.textContent = "›";
    inner.appendChild(icon);
    this.doms.expand.appendChild(inner);
  }

  public renderBullet() {
    this.doms.bullet.innerHTML = "";
    const bulletBorder = $.make("div", `${NodeView.Css.bullet}-border`);
    const bulletDot = $.make("div", `${NodeView.Css.bullet}-dot`);
    bulletBorder.appendChild(bulletDot);
    this.doms.bullet.appendChild(bulletBorder);
  }

  public renderTitle() {
    if (!this.doms.title.firstChild) {
      this.doms.title.appendChild($.makeTextNode(""));
    }
    const textNode = this.doms.title.firstChild;
    if (textNode) {
      textNode.textContent = this.editTitle.replace(/\r|\n/g, "\t"); // 过滤 \r\n
    }
  }

  public toggleWrapperClassList() {
    this.doms.wrapper.classList.toggle("hasChildren", !!this.node.children.length);
    this.doms.wrapper.classList.toggle("isExpand", this.isExpand);
    this.doms.wrapper.classList.toggle("draged", this.draged);
    this.doms.wrapper.classList.toggle(
      "selected",
      this.viewManager.moduleInstances.CrossNodeSelection.selectedIds.has(this.id),
    );
  }

  public onPropsChange() {
    /**
     * 属性变化
     */
    this.viewManager.moduleInstances.NodeEvent.bindNodeEvents(this);
    // 编辑权限
    this.doms.title.setAttribute("contenteditable", this.config.readonly ? "false" : "true");
  }

  public closest(pid: string) {
    /**
     * 匹配祖先节点数据
     */
    let parent: TreeNode | null = this._node;
    while (parent) {
      if (parent.id === pid) return parent;
      parent = parent.parent;
    }
    return null;
  }

  public getDeleteInfo() {
    let confirm = false;
    let confirmMsg = "";
    if (this.node.hasChild) {
      confirm = true;
      confirmMsg = "当前主题含有子主题，确定删除？";
    }
    return { confirm, confirmMsg };
  }

  public setTitle(newTitle: string, formInput?: boolean) {
    if (newTitle === this.editTitle) return;
    this.editTitle = newTitle;
    if (!formInput) this.renderTitle();
    if (this.editTimer) clearTimeout(this.editTimer);
    // set node title
    this.editTimer = setTimeout(() => {
      this.node.setTitle(this.editTitle);
    }, 200);
  }

  public updateTitle() {
    if (this.isFocus || this.editTitle === this.node.title) return;
    this.editTitle = this.node.title;
    this.renderTitle();
  }

  public setDraged(state: boolean) {
    this.draged = state;
    this.toggleWrapperClassList();
  }

  public destroy() {
    if (this.editTimer) clearTimeout(this.editTimer);
    // 关闭正文连接
    this.mainText.destroy();
    this.addMenu.destroy();
  }

  private make() {
    this.doms.wrapper = $.make("div", NodeView.Css.wrapper);
    this.doms.wrapper.setAttribute("data-id", this.node.id);
    this.doms.indent = $.make("div", NodeView.Css.indent);
    this.doms.expand = $.make("div", NodeView.Css.expand);
    this.doms.bullet = $.make("div", NodeView.Css.bullet);
    this.doms.content = $.make("div", NodeView.Css.content);
    this.doms.title = $.make("div", NodeView.Css.title);
    this.doms.title.setAttribute("contenteditable", this.config.readonly ? "false" : "true");
    this.doms.title.setAttribute("spellcheck", "false");
    this.doms.title.appendChild($.makeTextNode(""));
    this.doms.content.appendChild(this.doms.title);
    this.doms.wrapper.append(this.doms.indent, this.doms.expand, this.doms.bullet, this.doms.content);
  }

  private internalEvents() {
    this.doms.title.onfocus = () => {
      this.isFocus = true;
    };
    this.doms.title.onblur = () => {
      this.isFocus = false;
      // 光标离开时，如果标题有变化，强制保存
      if (this.node.title !== this.editTitle) {
        if (this.editTimer) clearTimeout(this.editTimer);
        this.node.setTitle(this.editTitle);
      }
    };
  }
}
