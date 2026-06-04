import { useEffect, useRef, useState } from "react";
import Quill from "quill";
import { message } from "antd";
import { PhotoSlider } from "react-photo-view";
import {
  ImageResizePreviewModule,
  InlineReferenceModule,
  registerQuillExtensions,
  type InlineReferenceData,
} from "@frontend-labs/quill-extensions";
import { VanillaGantt } from "@frontend-labs/vanilla-gantt";
import { VanillaOutliner } from "@frontend-labs/vanilla-outliner";
import { ganttGroups, outlineNodes, references } from "@frontend-labs/shared-demo-data";
import "react-photo-view/dist/react-photo-view.css";

type LabId = "gantt" | "outliner" | "quill";

type LabSummaryItem = {
  title: string;
  body: string;
};

type LabConfig = {
  id: LabId;
  title: string;
  navDescription: string;
  summary?: LabSummaryItem[];
};

const labs: LabConfig[] = [
  {
    id: "gantt",
    title: "Vanilla Gantt",
    navDescription: "Grouped task planning, date dragging, progress editing, and collapse state.",
    summary: [
      {
        title: "Feature scope",
        body: "Renders grouped project tasks, date headers, task bars, progress state, collapse/expand behavior, and synchronized horizontal and vertical scrolling from mock planning data.",
      },
      {
        title: "Interactions",
        body: "Supports dragging task edges to update start/end dates, dragging the progress handle to update completion, and exposing date, progress, and preview events through callbacks.",
      },
      {
        title: "Technical points",
        body: "Keeps the vanilla TypeScript/DOM core with date calculation, row/column positioning, Canvas/DOM hybrid rendering, scroll synchronization, and drag-state management, while removing business APIs, permissions, and product-specific fields.",
      },
    ],
  },
  {
    id: "outliner",
    title: "Vanilla Outliner",
    navDescription: "Tree editing, keyboard operations, drag ordering, multi-select, and virtual layout.",
    summary: [
      {
        title: "Feature scope",
        body: "Renders a tree editor from mock outline nodes, with title editing, node creation/deletion, expand/collapse state, drag sorting, multi-select, and indentation control.",
      },
      {
        title: "Keyboard model",
        body: "Preserves the production-style outline editing flow: Enter creates nodes, Backspace removes empty nodes, Tab/Shift+Tab changes hierarchy, and create/delete/move callbacks stay in sync.",
      },
      {
        title: "Technical points",
        body: "Keeps the Core, ViewManager, NodeEvent, NodeView, and RectangleSelection module structure, replaces the business NodeManager with a lightweight TreeNodeManager, and removes ShareDB, permissions, templates, and real upload flows.",
      },
    ],
  },
  {
    id: "quill",
    title: "Quill Extensions",
    navDescription: "Keyword highlighting, resizable images, preview flow, and inline reference blocks.",
  },
];

export function App() {
  const [active, setActive] = useState<LabId>("gantt");
  const [quillKeywords, setQuillKeywords] = useState("frontend, mock, quill");
  const activeLab = labs.find((lab) => lab.id === active);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">IF</div>
          <div>
            <h1>Interactive Frontend Labs</h1>
            <p>Generalized frontend modules extracted from production work.</p>
          </div>
        </div>
        <nav className="nav-list" aria-label="Labs">
          {labs.map((lab) => (
            <button
              key={lab.id}
              type="button"
              className={active === lab.id ? "nav-item is-active" : "nav-item"}
              onClick={() => setActive(lab.id)}
            >
              <span>{lab.title}</span>
              <small>{lab.navDescription}</small>
            </button>
          ))}
        </nav>
      </aside>

      <section className="content">
        <header className="content-header">
          <div>
            <h2>{activeLab?.title}</h2>
            {active === "quill" ? (
              <QuillFeatureSummary keywords={quillKeywords} onKeywordsChange={setQuillKeywords} />
            ) : (
              <LabFeatureSummary items={activeLab?.summary ?? []} />
            )}
          </div>
        </header>

        {active === "gantt" && <GanttDemo />}
        {active === "outliner" && <OutlinerDemo />}
        {active === "quill" && <QuillDemo keywords={quillKeywords} />}
      </section>
    </main>
  );
}

function LabFeatureSummary({ items }: { items: LabSummaryItem[] }) {
  return (
    <ol className="feature-summary">
      {items.map((item) => (
        <li key={item.title}>
          <span>
            <strong>{item.title}</strong> {item.body}
          </span>
        </li>
      ))}
    </ol>
  );
}

function QuillFeatureSummary({
  keywords,
  onKeywordsChange,
}: {
  keywords: string;
  onKeywordsChange: (value: string) => void;
}) {
  return (
    <ol className="quill-feature-summary">
      <li>
        <span>
          <strong>highlightKeywords</strong> Renders a keyword highlight layer over the editor content.
        </span>
        <label className="inline-keywords-control">
          <span>Keywords</span>
          <input value={keywords} onChange={(event) => onKeywordsChange(event.target.value)} />
        </label>
      </li>
      <li>
        <span>
          <strong>imageResizePreview</strong> Focuses an image on click, resizes it through the blue handle, and opens the preview flow on the next click.
        </span>
      </li>
      <li>
        <span>
          <strong>inlineReference</strong> Opens a reference picker when <code>#</code> is typed, then inserts a clickable custom blot.
        </span>
      </li>
    </ol>
  );
}

function GanttDemo() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const gantt = new VanillaGantt({
      container: hostRef.current,
      groups: structuredClone(ganttGroups),
      onDateChange: (task, start, end) =>
        void message.info(`${task.title}: ${start} -> ${end}`),
      onProgressChange: (task, progress) =>
        void message.info(`${task.title}: ${progress}% progress`),
      onTaskPreview: (task) => void message.info(`Preview ${task.title}`),
    });
    return () => gantt.destroy();
  }, []);

  return (
    <div className="lab-grid single-panel">
      <div className="demo-surface large">
        <div ref={hostRef} />
      </div>
    </div>
  );
}

function OutlinerDemo() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const outliner = new VanillaOutliner({
      container: hostRef.current,
      nodes: outlineNodes,
      onNodeCreate: (node) => void message.info(`Created ${getDisplayTitle(node.title)}`),
      onNodeDelete: (node) => void message.info(`Deleted ${getDisplayTitle(node.title)}`),
      onNodeMove: (node, parentId, index) =>
        void message.info(`Moved ${getDisplayTitle(node.title)} to ${parentId ?? "root"} at ${index}`),
    });
    return () => outliner.destroy();
  }, []);

  return (
    <div className="lab-grid single-panel">
      <div className="demo-surface large">
        <div ref={hostRef} />
      </div>
    </div>
  );
}

function getDisplayTitle(title: string) {
  return title.trim() || "Untitled node";
}

function QuillDemo({ keywords }: { keywords: string }) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const quillRef = useRef<Quill | null>(null);
  const inlineRef = useRef<InlineReferenceModule | null>(null);
  const [query, setQuery] = useState("");
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    if (!editorRef.current || quillRef.current) return;
    resetQuillHost(editorRef.current);
    registerQuillExtensions();
    const quill = new Quill(editorRef.current, {
      theme: "snow",
      modules: {
        toolbar: [["bold", "italic"], ["link", "image"], [{ list: "bullet" }]],
        highlightKeywords: true,
        imageResizePreview: {
          onPreview: (src: string) => {
            setPreviewSrc(src);
            setIsPreviewOpen(true);
          },
        },
        inlineReference: {
          onSearchChange: async (value: string) => {
            setQuery(value);
            const normalized = value.toLowerCase();
            await new Promise((resolve) => window.setTimeout(resolve, 120));
            return references.filter((reference) => {
              const title = reference.title.toLowerCase();
              const meta = reference.meta?.toLowerCase() ?? "";
              return title.includes(normalized) || meta.includes(normalized);
            });
          },
          onReferenceClick: (reference: InlineReferenceData) => {
            window.alert(`Inline reference clicked: ${reference.title}`);
          },
        },
      },
    });

    quill.setText("Type # to insert an inline reference. Default reference: ");
    quill.insertEmbed(quill.getLength() - 1, "inlineReference", references[2]);
    quill.insertText(
      quill.getLength() - 1,
      " This mock Quill demo highlights frontend and quill keywords. Paste or insert an image, click it, then drag the blue handle to resize.\n\n",
    );
    quill.insertEmbed(
      quill.getLength() - 1,
      "image",
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='220' viewBox='0 0 480 220'%3E%3Crect width='480' height='220' rx='18' fill='%23eff6ff'/%3E%3Cpath d='M60 154 148 82l62 52 48-38 122 98H60Z' fill='%232563eb' opacity='.8'/%3E%3Ccircle cx='352' cy='74' r='32' fill='%23f59e0b'/%3E%3Ctext x='44' y='44' font-family='Arial' font-size='24' font-weight='700' fill='%23111827'%3EMock image%3C/text%3E%3C/svg%3E",
    );
    quillRef.current = quill;
    inlineRef.current = quill.getModule("inlineReference") as InlineReferenceModule;
    return () => {
      (quill.getModule("imageResizePreview") as ImageResizePreviewModule | undefined)?.destroy?.();
      inlineRef.current?.destroy();
      if (editorRef.current) resetQuillHost(editorRef.current);
      quillRef.current = null;
      inlineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const highlight = quillRef.current?.getModule("highlightKeywords") as { run: (words: string[]) => void } | undefined;
    highlight?.run(
      keywords
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean),
    );
  }, [keywords]);

  return (
    <div className="lab-grid">
      <div className="demo-surface">
        {previewSrc && (
          <PhotoSlider
            images={[{ key: previewSrc, src: previewSrc }]}
            visible={isPreviewOpen}
            maskOpacity={0.82}
            onClose={() => setIsPreviewOpen(false)}
          />
        )}
        <div className="editor-frame">
          <div ref={editorRef} />
        </div>
      </div>
      <ActivityPanel
        title="Quill state"
        items={[
          `Reference query: ${query || "not active"}`,
          `Preview target: ${previewSrc ?? "none"}`,
          "Click an image twice to preview; drag the blue handle to resize.",
        ]}
        empty=""
      />
    </div>
  );
}

function resetQuillHost(host: HTMLElement) {
  host.parentElement
    ?.querySelectorAll(":scope > .ql-toolbar")
    .forEach((toolbar) => toolbar.remove());
  host.replaceChildren();
  host.removeAttribute("class");
}

function ActivityPanel({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <aside className="activity-panel">
      <h3>{title}</h3>
      {items.length ? (
        <ul>
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>{empty}</p>
      )}
    </aside>
  );
}
