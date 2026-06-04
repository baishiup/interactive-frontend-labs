# Interactive Frontend Labs

[English README](./README.md)

这是一个用于 GitHub 作品集展示的前端 monorepo。代码来源于真实业务项目中的核心前端能力，但已经做了抽离、简化和通用化处理，重点展示复杂前端交互、原生 DOM 编辑器、树结构操作、时间轴渲染和 Quill 扩展开发能力。

所有 demo 都只使用 mock 数据。仓库中不包含真实业务接口、组织数据、权限体系、私有流程或产品专属模型。

## 项目说明

### `@frontend-labs/vanilla-gantt`

一个轻依赖的甘特图模块，主要使用 TypeScript、原生 DOM 和 Canvas/DOM 混合渲染实现。

功能点：

- 支持分组任务、日期表头、任务行、任务条、进度条和折叠状态渲染。
- 支持时间轴场景下的横向和纵向滚动。
- 支持拖动任务条边缘调整开始/结束日期。
- 支持拖动进度控制点调整任务完成度。
- 提供日期变更、进度变更、任务预览等基础回调。

技术要点：

- 日期范围计算和时间轴列定位。
- 不依赖重型 UI 框架的行列布局计算。
- Canvas 绘制和 DOM 事件处理结合。
- 日期拖拽、进度拖拽等复杂交互状态管理。
- 使用通用 mock 数据模型替换原业务任务、权限、项目字段。

### `@frontend-labs/vanilla-outliner`

一个原生 DOM 大纲编辑器，类似结构化写作工具或幕布类大纲编辑体验。

功能点：

- 基于扁平 mock 节点数据渲染树结构。
- 支持标题编辑。
- 支持新增、删除、缩进、反缩进、展开和收起节点。
- 支持拖拽排序和矩形框选多选。
- 支持 Enter、Backspace、Tab、Shift+Tab 等键盘操作。
- 提供 create、delete、move 等数据变更回调。

技术要点：

- 保留原编辑器的核心模块结构：`Core`、`ViewManager`、`NodeEvent`、`NodeView`、`RectangleSelection` 等。
- 使用轻量 `TreeNodeManager` 替换原业务 `NodeManager`。
- 保留原生 DOM 编辑模型和事件驱动的节点同步逻辑。
- 移除 ShareDB、权限、模板、组织用户、上传和业务弹窗等逻辑。
- 保留源码中与核心行为相关的注释，便于阅读设计意图。

### `@frontend-labs/quill-extensions`

一组 Quill 2 扩展，按能力拆成三个独立模块：`highlightKeywords`、`imageResizePreview`、`inlineReference`。

功能点：

- `highlightKeywords`：根据关键词在编辑器内容中做高亮展示。
- `imageResizePreview`：支持图片聚焦、拖动缩放、宽度格式化和图片预览回调。
- `inlineReference`：输入 `#` 时弹出引用选择器，选择后插入可点击的 inline reference blot。

技术要点：

- Quill module 和 blot 注册。
- 自定义 inline blot 的数据序列化和读取。
- 原生弹出层/下拉框定位和搜索交互。
- 通过 `onSearchChange` 接入 mock 异步搜索数据。
- 图片缩放逻辑与业务上传、素材服务解耦。

## Showcase App

`apps/showcase` 是一个 Vite + React 展示站，用 mock 数据展示三个模块：

- Gantt Demo
- Outliner Demo
- Quill Extensions Demo

这个展示站的目标不是复刻原业务产品，而是清楚展示抽离后的前端核心能力。

## 仓库结构

```txt
interactive-frontend-labs/
  apps/showcase/
  packages/vanilla-gantt/
  packages/vanilla-outliner/
  packages/quill-extensions/
  packages/shared-demo-data/
  README.md
  README.zh-CN.md
```

## 技术栈

- TypeScript
- Vite
- React，主要用于 showcase 展示站
- Gantt 和 Outliner 的核心交互使用原生 DOM APIs
- Gantt 中使用 Canvas/DOM 混合渲染
- Quill 2 编辑器扩展
- pnpm workspace monorepo
- Vitest，用于 Quill extensions 的基础测试

## 本地运行

```bash
pnpm install
pnpm dev
```

## 构建和检查

```bash
pnpm build
pnpm check
pnpm test
```

也可以单独检查某个 package：

```bash
pnpm --filter @frontend-labs/showcase check
pnpm --filter @frontend-labs/vanilla-gantt check
pnpm --filter @frontend-labs/vanilla-outliner check
pnpm --filter @frontend-labs/quill-extensions check
```

## 数据和公开边界

这个仓库用于公开 GitHub 和简历展示：

- 只使用 mock 数据。
- 删除真实业务 API 调用。
- 删除组织和权限模型。
- 删除私有产品流程。
- 保留前端交互架构、状态同步、渲染逻辑和编辑器行为。

目标是在不暴露业务上下文的前提下，展示可复用的复杂前端工程能力。
