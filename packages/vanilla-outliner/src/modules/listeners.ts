import { generateId } from "../helper/utils";
import BaseModule from "./_baseModule";

export interface ListenerType {
  id: string;
  element: EventTarget;
  eventType: string;
  handler: (event: Event) => void;
  options?: boolean | AddEventListenerOptions;
}

export default class Listeners extends BaseModule {
  private allListeners: ListenerType[] = [];

  /**
   * 统一注册事件，方便 destroy 时一次性清理
   */
  public on(
    element: EventTarget,
    eventType: string,
    handler: (event: Event) => void,
    options?: boolean | AddEventListenerOptions,
  ) {
    const id = generateId();
    this.allListeners.push({ id, element, eventType, handler, options });
    element.addEventListener(eventType, handler, options);
    return id;
  }

  /**
   * 移除指定事件监听
   */
  public off(element: EventTarget, eventType: string, handler: (event: Event) => void) {
    const index = this.allListeners.findIndex(
      (item) => item.element === element && item.eventType === eventType && item.handler === handler,
    );
    if (index === -1) return;
    const listener = this.allListeners.splice(index, 1)[0];
    listener.element.removeEventListener(listener.eventType, listener.handler, listener.options);
  }

  public destroy() {
    // 清理模块注册过的全部监听
    this.allListeners.forEach((listener) => {
      listener.element.removeEventListener(listener.eventType, listener.handler, listener.options);
    });
    this.allListeners = [];
  }
}
