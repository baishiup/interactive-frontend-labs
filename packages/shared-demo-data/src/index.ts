import type { GanttGroup } from "@frontend-labs/vanilla-gantt";
import type { InlineReferenceData } from "@frontend-labs/quill-extensions";
import type { OutlineNode } from "@frontend-labs/vanilla-outliner";

export const ganttGroups: GanttGroup[] = [
  {
    id: "discovery",
    title: "Discovery",
    tasks: [
      {
        id: "task-research",
        title: "Interview target users",
        startDate: "2026-06-01",
        endDate: "2026-06-04",
        progress: 80,
        assignee: "Hong",
      },
      {
        id: "task-scope",
        title: "Define MVP scope",
        startDate: "2026-06-04",
        endDate: "2026-06-07",
        progress: 45,
        assignee: "Maya",
      },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    tasks: [
      {
        id: "task-editor",
        title: "Build editor interaction core",
        startDate: "2026-06-08",
        endDate: "2026-06-14",
        progress: 30,
        assignee: "Hong",
      },
      {
        id: "task-demo",
        title: "Publish showcase demo",
        startDate: "2026-06-13",
        endDate: "2026-06-18",
        progress: 15,
        assignee: "Maya",
      },
    ],
  },
  {
    id: "launch",
    title: "Launch",
    tasks: [
      {
        id: "task-docs",
        title: "Write docs and examples",
        startDate: "2026-06-17",
        endDate: "2026-06-21",
        progress: 10,
        assignee: "Hong",
      },
    ],
  },
];

export const outlineNodes: OutlineNode[] = [
  { id: "root-1", parentId: null, title: "Portfolio extraction plan" },
  { id: "node-1", parentId: "root-1", title: "Keep mock data only" },
  { id: "node-2", parentId: "root-1", title: "Remove business APIs and permissions" },
  { id: "node-3", parentId: "root-1", title: "Show core interactions clearly" },
  { id: "root-2", parentId: null, title: "Quill extension demo" },
  { id: "node-4", parentId: "root-2", title: "Keyword highlights" },
  { id: "node-5", parentId: "root-2", title: "Resizable image preview" },
  { id: "node-6", parentId: "root-2", title: "Inline reference block" },
];

export const references: InlineReferenceData[] = [
  { id: "ref-gantt", title: "Gantt extraction notes", meta: "module: vanilla-gantt" },
  { id: "ref-outliner", title: "Outliner keyboard model", meta: "module: vanilla-outliner" },
  { id: "ref-quill", title: "Quill extension API", meta: "module: quill-extensions" },
  { id: "ref-demo", title: "Mock demo data", meta: "package: shared-demo-data" },
];
