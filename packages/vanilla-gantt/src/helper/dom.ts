const $ = {
  make<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string | string[]) {
    const element = document.createElement(tag);
    if (className) {
      const names = Array.isArray(className) ? className : [className];
      element.classList.add(...names);
    }
    return element;
  },

  getContainer(container: string | HTMLElement) {
    if (typeof container !== "string") return container;
    return document.querySelector<HTMLElement>(container);
  },
};

export default $;
