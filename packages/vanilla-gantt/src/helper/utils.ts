import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import type { GanttNode } from "../types";

export const generateId = () => `gantt-${Date.now()}-${Math.round(Math.random() * 1000)}`;

export const hexToRgba = (hex: string, opacity: number) => {
  const normalized = /^#([0-9a-f]{6})$/i.test(hex) ? hex : "#316ef5";
  const rgba = `rgba(${parseInt(`0x${normalized.slice(1, 3)}`)},${parseInt(
    `0x${normalized.slice(3, 5)}`,
  )},${parseInt(`0x${normalized.slice(5, 7)}`)},${opacity})`;
  return { rgba };
};

export const dayjsMinMax = (_option: unknown, _class: unknown, dayjsFactory: any) => {
  const sortBy = (method: "isAfter" | "isBefore", dates: Dayjs[]) => {
    if (!dates.length) return null;
    let result = dates[0];
    for (let index = 1; index < dates.length; index += 1) {
      if (!dates[index].isValid() || dates[index][method](result)) {
        result = dates[index];
      }
    }
    return result;
  };

  dayjsFactory.max = (...dates: Dayjs[]) => sortBy("isAfter", dates);
  dayjsFactory.min = (...dates: Dayjs[]) => sortBy("isBefore", dates);
};

export function getValidDateScope(node: GanttNode): [Dayjs, Dayjs] | [] {
  const start = node.startDate ? dayjs(node.startDate) : null;
  const end = node.endDate ? dayjs(node.endDate) : null;
  if (start?.isValid() && end?.isValid()) return [start, end];
  if (start?.isValid()) return [start, start.endOf("day")];
  if (end?.isValid()) return [end.startOf("day"), end];
  return [];
}

export function groupsToGroupData(groups: Array<{ id: string; title: string; tasks: GanttNode[] }>) {
  return groups.reduce<Record<string, { id: string; name: string; list: GanttNode[] }>>((map, group) => {
    map[group.id] = {
      id: group.id,
      name: group.title,
      list: flattenTasks(group.tasks),
    };
    return map;
  }, {});
}

export function flattenTasks(tasks: GanttNode[], parentId: string | null = null): GanttNode[] {
  return tasks.flatMap((task) => {
    const node = { ...task, parentId };
    return [node, ...flattenTasks(task.children ?? [], task.id)];
  });
}
