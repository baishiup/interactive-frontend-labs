import $ from "../helper/dom";
import { keyCodes } from "../helper/utils";
import type NodeView from "../node/nodeView";
import BaseModule from "./_baseModule";

export default class NodeEvent extends BaseModule {
  // 全局事件
  public prepare() {}

  public bindNodeEvents(nodeView: NodeView) {
    nodeView.doms.expand.onclick = (event) => {
      this.expand(event, nodeView);
    };

    nodeView.doms.bullet.onclick = (event) => {
      this.moduleInstances.CrossNodeSelection.toggleSelect(
        nodeView.id,
        event.metaKey || event.ctrlKey || event.shiftKey,
      );
    };

    // bind title events
    if (nodeView.permission.canEdit && !nodeView.permission.isProtect && !this.config.readonly) {
      /**
       * 编辑功能
       */
      nodeView.doms.title.onkeydown = (event) => this.keyHandle(event, nodeView);
      // oncopy 复制纯文本
      nodeView.doms.title.oncopy = (event) => this.onCopy(event);
      // on paste
      nodeView.doms.title.onpaste = (event) => this.paste(event, nodeView);
      // on input
      nodeView.doms.title.oninput = () => {
        const newText = nodeView.doms.title.firstChild?.textContent || "";
        nodeView.setTitle(newText, true);
      };
      nodeView.doms.title.onmousedown = (event) => {
        event.stopPropagation();
        nodeView.doms.title.focus();
      };
      nodeView.doms.title.onclick = (event) => event.stopPropagation();
    }
  }

  private expand(event: MouseEvent | KeyboardEvent, nodeView: NodeView) {
    event.preventDefault();
    event.stopPropagation();
    if (nodeView.isExpand) this.moduleInstances.ViewManager.shrink(nodeView);
    else this.moduleInstances.ViewManager.expand(nodeView);
  }

  private keyHandle(event: KeyboardEvent, nodeView: NodeView) {
    // event, event.keyCode, event.altKey, event.ctrlKey, event.metaKey
    switch (event.keyCode) {
      case keyCodes.ENTER:
        this.enter(event, nodeView);
        break;
      case keyCodes.BACKSPACE:
        this.backspace(event, nodeView);
        break;
      case keyCodes.TAB:
        this.tab(event, nodeView);
        break;
      case keyCodes.UP:
        this.moveAnchor("up", event, nodeView);
        break;
      case keyCodes.DOWN:
        this.moveAnchor("down", event, nodeView);
        break;
      case keyCodes.LEFT:
        // ctrl+left 收起
        if (event.metaKey || event.ctrlKey) this.moduleInstances.ViewManager.shrink(nodeView);
        break;
      case keyCodes.RIGHT:
        // ctrl+right 展开
        if (event.metaKey || event.ctrlKey) this.moduleInstances.ViewManager.expand(nodeView);
        break;
    }
  }

  private enter(event: KeyboardEvent, nodeView: NodeView) {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
    if (!nodeView.node.parent) return;

    const selectionInfo = $.getAnchor();
    const titleLen = nodeView.editTitle.length;
    const cursor = selectionInfo.endAnchor;
    let newNode: NodeView | undefined;

    // enter 新增：判断在行内位置 行首 / 行中 / 行尾
    if (cursor > 0 && cursor < titleLen) {
      // 在行中回车：截取光标后内容，新增到弟节点，光标在弟节点
      const curTitle = nodeView.editTitle.slice(0, cursor);
      const nextTitle = nodeView.editTitle.slice(cursor);
      nodeView.setTitle(curTitle);
      newNode = this.moduleInstances.ViewManager.insert(nodeView.node.parent.id, nodeView.node.index + 1, nextTitle, "enter");
    } else if (cursor === 0 && titleLen) {
      // 在行首回车：新增兄节点，光标在兄节点
      newNode = this.moduleInstances.ViewManager.insert(nodeView.node.parent.id, nodeView.node.index, "", "enter");
    } else if (nodeView.node.children.length && nodeView.isExpand) {
      // 在行尾回车：有子节点并且已展开，新增第一个子节点
      newNode = this.moduleInstances.ViewManager.insert(nodeView.id, 0, "", "enter");
    } else {
      // 在行尾回车：没有子节点或者没展开，新增弟节点
      newNode = this.moduleInstances.ViewManager.insert(nodeView.node.parent.id, nodeView.node.index + 1, "", "enter");
    }

    if (newNode) {
      newNode.focus(0);
      this.config.onEnter?.(newNode);
    }
  }

  private async backspace(event: KeyboardEvent, nodeView: NodeView) {
    // 标题不为空时，交给浏览器默认删除文字
    if (nodeView.editTitle) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();

    const prevNodeView = this.moduleInstances.ViewManager.getNodeViewByWrapper(
      nodeView.doms.wrapper.previousElementSibling,
    );
    const nextNodeView = this.moduleInstances.ViewManager.getNodeViewByWrapper(
      nodeView.doms.wrapper.nextElementSibling,
    );

    const deleteInfo = nodeView.getDeleteInfo();
    // 有子节点时，删除前确认
    if (deleteInfo.confirm) {
      let confirmed = false;
      await this.confirm(deleteInfo.confirmMsg)
        .then(() => {
          confirmed = true;
        })
        .catch(() => {
          confirmed = false;
        });
      if (!confirmed) return;
    }

    // 删除后设置光标为 dom 的上一个节点；如果没有上一个，就设置为下一个节点
    this.moduleInstances.ViewManager.delete({ nodeId: nodeView.node.id });
    const target = prevNodeView || nextNodeView;
    if (target) target.focus(target.editTitle.length);
  }

  private tab(event: KeyboardEvent, nodeView: NodeView) {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
    const selectionInfo = $.getAnchor();
    if (event.shiftKey) {
      // shift+tab 缩退
      this.moduleInstances.ViewManager.outdent(nodeView);
      const fresh = this.moduleInstances.ViewManager.nodeViewMap.get(nodeView.id);
      fresh?.focus(selectionInfo.startAnchor);
    } else {
      // tab 缩进
      this.moduleInstances.ViewManager.indent(nodeView);
      const fresh = this.moduleInstances.ViewManager.nodeViewMap.get(nodeView.id);
      fresh?.focus(selectionInfo.startAnchor);
    }
  }

  private moveAnchor(type: "up" | "down", event: KeyboardEvent, nodeView: NodeView) {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
    const moveDom = type === "up" ? nodeView.doms.wrapper.previousElementSibling : nodeView.doms.wrapper.nextElementSibling;
    const moveNode = this.moduleInstances.ViewManager.getNodeViewByWrapper(moveDom);
    if (!moveNode) return;
    const anchorInfo = $.getAnchor();
    const min = Math.min(anchorInfo.startAnchor, anchorInfo.endAnchor);
    moveNode.focus(Math.min(min, moveNode.editTitle.length));
  }

  private onCopy(event: ClipboardEvent) {
    if (!event.clipboardData) return;
    const str = window.getSelection()?.toString();
    if (!str) return;
    event.preventDefault();
    event.clipboardData.setData("text/plain", str);
  }

  private paste(event: ClipboardEvent, nodeView: NodeView) {
    if (!event.clipboardData) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
    const texts = event.clipboardData
      .getData("text/plain")
      .split("\n")
      .filter((item) => item.trim() !== "");
    if (!texts.length) return;

    if (texts.length === 1) {
      // 单行文字，修改当前节点内容
      const anchorInfo = $.getAnchor();
      // 记录当前 anchor
      const [start, end] = [anchorInfo.startAnchor, anchorInfo.endAnchor].sort((a, b) => a - b);
      const text = texts[0];
      const newTitle = nodeView.editTitle.slice(0, start) + text + nodeView.editTitle.slice(end);
      nodeView.setTitle(newTitle);
      // 还原 anchor
      $.setAnchor(nodeView.doms.title.firstChild, start + text.length, start + text.length);
      return;
    }

    if (!nodeView.node.parent) return;
    // 多行内容，在当前节点下面添加弟节点
    texts.forEach((text, index) => {
      // 如果当前节点标题为空，第一行直接填充当前节点
      if (index === 0 && !nodeView.editTitle) {
        nodeView.setTitle(text);
      } else {
        this.moduleInstances.ViewManager.insert(nodeView.node.parent!.id, nodeView.node.index + index, text);
      }
    });
  }
}
