import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import type { PositionType, GanttConfig, GanttNode, ViewGroupDataType } from "./types";
import { dayjsMinMax } from "./helper/utils";
import DateColumnManager from "./modules/dateColumnManager";
import Draw from "./modules/draw";
import Event from "./modules/event";
import ImageLoader from "./modules/imageLoader";
import Listeners from "./modules/listeners";
import NodeRowManager from "./modules/nodeRowManager";
import Overlayer from "./modules/overlayer";
import Render from "./modules/render";
import Scrollbar from "./modules/scrollbar";

dayjs.extend(dayjsMinMax);

/**
 * dom
 *
 * vfg-gantt-wrapper
 *      main  canvas
 *          date column
 *          node grid
 *      scrollbar horizontal  x轴滚动
 *      scrollbar vertical    y轴滚动
 */

/**
 * 滚动触发render
 *      list
 *      main canvas
 *      vertical
 */

export type configType = Required<Pick<GanttConfig, "groupData">> & GanttConfig;

export interface VfgGanttModules {
  NodeRowManager: NodeRowManager;
  DateColumnManager: DateColumnManager;
  Render: Render;
  Draw: Draw;
  Listeners: Listeners;
  VerticalScrollbar: Scrollbar;
  HorizontalScrollbar: Scrollbar;
  Overlayer: Overlayer;
  Event: Event;
  ImageLoader: ImageLoader;
  [key: string]: unknown;
}

export default class Core {
  public config: configType;
  public moduleInstances = {} as VfgGanttModules;

  constructor(config: GanttConfig) {
    this.config = {
      onPreview: () => {},
      getGroupName: (group) => group.name,
      onAdd: () => {},
      onMove: () => {},
      onDateChange: () => {},
      afterCollapseGroup: () => {},
      onProgressChange: () => {},
      ...config,
    };

    this.init();
    this.start();
    this.moduleInstances.ImageLoader.bootstrap();
    this.moduleInstances.NodeRowManager.updateData();
    this.moduleInstances.Render.render();
  }

  private init() {
    this.instantiationModules();
    this.injectModules();
  }

  /**
   * 初始化所有模块
   */
  private instantiationModules() {
    this.moduleInstances.Listeners = new Listeners(this);
    this.moduleInstances.Render = new Render(this);
    this.moduleInstances.Draw = new Draw(this);
    this.moduleInstances.Overlayer = new Overlayer(this);
    this.moduleInstances.NodeRowManager = new NodeRowManager(this);
    this.moduleInstances.DateColumnManager = new DateColumnManager(this);
    this.moduleInstances.VerticalScrollbar = new Scrollbar(this, "vertical");
    this.moduleInstances.HorizontalScrollbar = new Scrollbar(this, "horizontal");
    this.moduleInstances.Event = new Event(this);
    this.moduleInstances.ImageLoader = new ImageLoader(this);
  }

  /**
   * 注入moduleInstances到所有模块
   */
  private injectModules() {
    Object.keys(this.moduleInstances).forEach((name) => {
      const moduleInstance = this.moduleInstances[name] as { inject?: (modules: VfgGanttModules) => void };
      moduleInstance.inject?.(this.moduleInstances);
    });
  }

  private start() {
    Object.keys(this.moduleInstances).forEach((moduleKey) => {
      const moduleInstance = this.moduleInstances[moduleKey] as { prepare?: () => void };
      moduleInstance.prepare?.();
    });
  }

  public setData(groupData: ViewGroupDataType) {
    this.config.groupData = groupData;
    this.moduleInstances.NodeRowManager.updateData();
  }

  public getCurrentIds() {
    return this.moduleInstances.NodeRowManager.virtualNodeIdList;
  }

  public ganttCollapse(v: boolean) {
    this.moduleInstances.NodeRowManager.ganttCollapse(v);
  }

  public onUserMapChange() {
    this.moduleInstances.Render.render();
  }

  public destroy() {
    Object.values(this.moduleInstances).forEach((moduleInstance) => {
      (moduleInstance as { destroy?: () => void }).destroy?.();
    });
  }
}

export type { Dayjs, GanttNode, PositionType };
