const SCROLL_CONTAINER_WRAPPER = ".vfo-root";

export default class Dom {
  public static make(
    tagName: string,
    classNames: string | string[] = "",
    attributes: Record<string, unknown> = {},
  ): HTMLElement {
    const el = document.createElement(tagName);
    if (Array.isArray(classNames)) {
      el.classList.add(...classNames);
    } else if (classNames) {
      el.classList.add(classNames);
    }

    for (const attrName in attributes) {
      Object.assign(el, { [attrName]: attributes[attrName] });
    }
    return el;
  }

  public static makeTextNode(content: string) {
    return document.createTextNode(content);
  }

  public static getContainer(element: string | HTMLElement): HTMLElement | null {
    return typeof element === "string" ? document.querySelector(element) : element;
  }

  public static insertToDom(el: HTMLElement, target: HTMLElement, position?: InsertPosition) {
    if (position) target.insertAdjacentElement(position, el);
    else target.appendChild(el);
  }

  public static getAnchor() {
    const selection = window.getSelection();
    return {
      collapsed: !!selection?.isCollapsed,
      startAnchor: selection?.anchorOffset ?? 0,
      endAnchor: selection?.focusOffset ?? 0,
      focusNode: selection?.focusNode?.parentElement ?? null,
    };
  }

  public static setAnchor(
    element: HTMLElement | null | Node,
    startAnchor: number,
    endAnchor: number,
    scrollingContainer?: string,
  ) {
    if (!element) return;
    const range = document.createRange();
    const selection = window.getSelection();
    const textLength = element.textContent?.length ?? 0;
    const safeStart = Math.min(startAnchor, textLength);
    const safeEnd = Math.min(endAnchor, textLength);

    range.setStart(element, safeStart);
    range.setEnd(element, safeEnd);
    selection?.removeAllRanges();
    selection?.addRange(range);

    const elementNode = Dom.normalHtmlElement(element);
    const wrapper = document.querySelector(scrollingContainer || SCROLL_CONTAINER_WRAPPER);
    if (elementNode && wrapper) {
      const rect = elementNode.getBoundingClientRect();
      const wrapperRect = wrapper.getBoundingClientRect();
      if (rect.top < wrapperRect.top) elementNode.scrollIntoView(true);
      else if (rect.top + rect.height > wrapperRect.bottom) elementNode.scrollIntoView(false);
    }

    return range.getBoundingClientRect();
  }

  public static removeAnchor() {
    window.getSelection()?.removeAllRanges();
  }

  public static normalHtmlElement(element: HTMLElement | null | Node): HTMLElement | null {
    if (!element) return null;
    return element instanceof HTMLElement ? element : element.parentElement;
  }

  public static clearAnchor() {
    window.getSelection()?.removeAllRanges();
  }

  public static getPointElement(pageX: number, pageY: number) {
    return document.elementFromPoint(pageX - window.pageXOffset, pageY - window.pageYOffset);
  }
}
