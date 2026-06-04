import type Core from "../core";
import type { OutlinerModules } from "../types";

export default class BaseModule {
  /**
   * Modules 的节点
   */
  public doms: Record<string, HTMLElement> = {};
  public moduleInstances!: OutlinerModules;

  constructor(public Core: Core) {}

  public get core() {
    return this.Core;
  }

  public get config() {
    return this.Core.config;
  }

  public get nodeManager() {
    return this.Core.nodeManager;
  }

  inject(modules: OutlinerModules) {
    this.moduleInstances = modules;
  }

  public async confirm(msg: string) {
    return new Promise<void>((resolve, reject) => {
      this.config.onConfirm(msg, resolve, reject);
    });
  }

  destroy() {}
}
