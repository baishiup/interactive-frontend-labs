import type Core from "../core";
import type { VfgGanttModules } from "../core";

export default class BaseModule {
  protected moduleInstances!: VfgGanttModules;
  protected doms: Record<string, HTMLElement> = {};

  constructor(public core: Core) {}

  public get config() {
    return this.core.config;
  }

  public inject(moduleInstances: VfgGanttModules) {
    this.moduleInstances = moduleInstances;
  }

  public prepare?(): void;
  public destroy?(): void;
}
