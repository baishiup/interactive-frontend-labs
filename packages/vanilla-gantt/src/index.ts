import type { Dayjs } from "dayjs";
import Core, { type configType } from "./core";
import type { GanttGroup, GanttNode, GanttTask, VanillaGanttOptions, ViewGroupDataType } from "./types";
import { groupsToGroupData } from "./helper/utils";
import "./style/ui.css";
import "./style/scroll.css";

export type { GanttGroup, GanttNode, GanttTask, VanillaGanttOptions, ViewGroupDataType };

export default class VfgGantt {
  public destroy: () => void;
  public setData: (groupData: ViewGroupDataType) => void;
  public getCurrentIds: () => string[];
  public ganttCollapse: (v: boolean) => void;
  public onUserMapChange: () => void;

  constructor(config: configType) {
    window.__VFG_GANTT = {
      components: [],
      mousePosition: { x: 0, y: 0 },
    };

    let editor: Core | null = new Core(config);
    this.setData = editor.setData.bind(editor);
    this.getCurrentIds = editor.getCurrentIds.bind(editor);
    this.ganttCollapse = editor.ganttCollapse.bind(editor);
    this.onUserMapChange = editor.onUserMapChange.bind(editor);

    this.destroy = () => {
      editor?.destroy();
      window.__VFG_GANTT = {
        components: [],
        mousePosition: { x: 0, y: 0 },
      };
      editor = null;
    };
  }
}

export class VanillaGantt extends VfgGantt {
  private groups: GanttGroup[];

  constructor(options: VanillaGanttOptions) {
    const groupData = groupsToGroupData(options.groups as unknown as Array<{ id: string; title: string; tasks: GanttNode[] }>);
    const taskMap = new Map<string, GanttTask>();
    options.groups.forEach((group) => collectTasks(group.tasks, taskMap));

    super({
      container: options.container,
      groupData,
      onPreview: (nodeId) => {
        const task = taskMap.get(nodeId);
        if (task) options.onTaskPreview?.(task);
      },
      onDateChange: (node, startDate: Dayjs, endDate: Dayjs) => {
        const task = taskMap.get(node.id);
        if (!task) return;
        task.startDate = startDate.format("YYYY-MM-DD");
        task.endDate = endDate.format("YYYY-MM-DD");
        options.onDateChange?.(task, task.startDate, task.endDate);
      },
      onProgressChange: (node, progress) => {
        const task = taskMap.get(node.id);
        if (!task) return;
        task.progress = progress;
        options.onProgressChange?.(task, progress);
      },
    });

    this.groups = options.groups;
  }

  setGroups(groups: GanttGroup[]) {
    this.groups = groups;
    this.setData(groupsToGroupData(groups as unknown as Array<{ id: string; title: string; tasks: GanttNode[] }>));
  }

}

function collectTasks(tasks: GanttTask[], taskMap: Map<string, GanttTask>) {
  tasks.forEach((task) => {
    taskMap.set(task.id, task);
    collectTasks(task.children ?? [], taskMap);
  });
}
