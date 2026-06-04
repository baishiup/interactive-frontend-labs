import BaseModule from "./_baseModule";

type ListenerRecord = {
  target: EventTarget;
  type: string;
  listener: EventListenerOrEventListenerObject;
  options?: AddEventListenerOptions | boolean;
};

export default class Listeners extends BaseModule {
  private records: ListenerRecord[] = [];

  public on(
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions | boolean,
  ) {
    target.addEventListener(type, listener, options);
    this.records.push({ target, type, listener, options });
  }

  public off(target: EventTarget, type: string, listener: EventListenerOrEventListenerObject, options?: EventListenerOptions | boolean) {
    target.removeEventListener(type, listener, options);
  }

  public destroy() {
    this.records.forEach(({ target, type, listener, options }) => {
      target.removeEventListener(type, listener, options);
    });
    this.records = [];
  }
}
