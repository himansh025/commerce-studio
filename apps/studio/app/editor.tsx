"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent, ReactNode } from "react";
import { instantiatePreset, registry } from "@commerce-studio/registry";
import { validateDocument } from "@commerce-studio/schema";
import type { Document, Node } from "@commerce-studio/schema";
import {
  createSample,
  renderStorefront,
  sampleAsset,
} from "@commerce-studio/renderer";

const storageKey = "commerce-studio:sample-draft:v1";
const names: Record<string, string> = {
  hero: "Hero",
  group: "Group",
  heading: "Heading",
  paragraph: "Text",
  button: "Button",
  image: "Image",
  "custom-layout": "Custom layout",
};
const widths = { Desktop: 1440, Tablet: 768, Mobile: 390 } as const;
type Device = keyof typeof widths;
type History = { past: Document[]; current: Document; future: Document[] };
type Entry = {
  node: Node;
  siblings: Node[];
  index: number;
  parent?: Node;
  slot?: string;
};

function locate(document: Document, id: string): Entry | undefined {
  function visit(
    siblings: Node[],
    parent?: Node,
    slot?: string,
  ): Entry | undefined {
    for (const [index, node] of siblings.entries()) {
      if (node.id === id) return { node, siblings, index, parent, slot };
      for (const [name, children] of Object.entries(node.slots)) {
        const found = visit(children, node, name);
        if (found) return found;
      }
    }
  }
  for (const rows of Object.values(document.regions)) {
    const found = visit(rows);
    if (found) return found;
  }
}

function block(type: string): Node {
  const defaults: Record<string, Node["settings"]> = {
    heading: { text: "New heading", level: 2 },
    paragraph: { text: "Add your text here." },
    button: { label: "Learn more", href: null, style: "primary" },
    group: { flow: "column", gap: 16, alignment: "start" },
    image: {
      asset: sampleAsset,
      alt: "Mountain peaks under clouds",
      fit: "cover",
    },
  };
  return {
    id: crypto.randomUUID(),
    type,
    schemaVersion: 1,
    enabled: true,
    settings: defaults[type] ?? {},
    responsive: {},
    bindings: {},
    slots: type === "group" ? { children: [] } : {},
  };
}

function initialDocument() {
  let counter = 0;
  return createSample(
    () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`,
  );
}

type ManagedDraft = {
  title: string;
  readOnly?: boolean;
  shared?: boolean;
  document: Document;
  save: (document: Document) => Promise<void>;
  dirty: (value: boolean) => void;
};

export default function Editor({ managed }: { managed?: ManagedDraft }) {
  const [history, setHistory] = useState<History>(() => ({
    past: [],
    current: managed?.document ?? initialDocument(),
    future: [],
  }));
  const document = history.current;
  const [selected, select] = useState(document.regions.body[0]?.id ?? "");
  const [device, setDevice] = useState<Device>("Desktop");
  const [preview, setPreview] = useState(managed?.readOnly ?? false);
  const [tab, setTab] = useState<"Sections" | "Blocks">("Sections");
  const [message, setMessage] = useState(
    managed ? "Saved draft" : "Sample draft",
  );
  const [saving, setSaving] = useState(false);
  const latest = useRef(document);
  const [target, setTarget] = useState("");
  const [canvasWidth, setCanvasWidth] = useState(840);
  const canvas = useRef<HTMLDivElement>(null);
  const lastField = useRef("");
  const selectedEntry = locate(document, selected);
  const node = selectedEntry?.node;
  const container =
    node && Object.keys(node.slots).length ? node : selectedEntry?.parent;
  const destination = container && Object.keys(container.slots)[0];
  const allowed =
    (container &&
      destination &&
      registry.get(container.type)?.slots?.[destination]?.accepts) ||
    [];
  const width = widths[device];
  const scale = Math.min(1, canvasWidth / width);

  const local = !managed;
  useEffect(() => {
    if (!local) return;
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (!saved) return;
        const result = validateDocument(JSON.parse(saved), registry);
        if (!result.ok) return;
        latest.current = result.document;
        setHistory({ past: [], current: result.document, future: [] });
        select(result.document.regions.body[0]?.id ?? "");
        setMessage("Draft restored");
      } catch {
        setMessage("Saved draft could not be loaded");
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [local]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) =>
      setCanvasWidth(entries[0]?.contentRect.width ?? 840),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function commit(
    change: (draft: Document) => void,
    nextSelection?: string,
    field = "",
  ) {
    const draft = structuredClone(document);
    change(draft);
    const result = validateDocument(draft, registry);
    if (!result.ok) {
      setMessage(result.issues[0]?.message ?? "Invalid edit");
      return;
    }
    if (JSON.stringify(draft) === JSON.stringify(document)) return;
    const past =
      field && lastField.current === field
        ? history.past
        : [...history.past, document].slice(-100);
    lastField.current = field;
    latest.current = result.document;
    managed?.dirty(true);
    setHistory({ past, current: result.document, future: [] });
    if (nextSelection !== undefined) select(nextSelection);
    setMessage("Unsaved changes");
  }

  function update(name: string, value: Node["settings"][string]) {
    if (!node) return;
    const field = node.id + ":" + name;
    commit(
      (draft) => {
        const current = locate(draft, node.id)?.node;
        if (current) current.settings[name] = value;
      },
      undefined,
      field,
    );
  }

  function undo() {
    const previous = history.past.at(-1);
    if (!previous) return;
    lastField.current = "";
    latest.current = previous;
    managed?.dirty(true);
    setHistory({
      past: history.past.slice(0, -1),
      current: previous,
      future: [document, ...history.future],
    });
    if (!locate(previous, selected)) select(previous.regions.body[0]?.id ?? "");
    setMessage("Unsaved changes");
  }

  function redo() {
    const next = history.future[0];
    if (!next) return;
    lastField.current = "";
    latest.current = next;
    managed?.dirty(true);
    setHistory({
      past: [...history.past, document],
      current: next,
      future: history.future.slice(1),
    });
    if (!locate(next, selected)) select(next.regions.body[0]?.id ?? "");
    setMessage("Unsaved changes");
  }

  function addSection(preset: string) {
    const section = instantiatePreset(preset, 1);
    commit((draft) => {
      draft.regions.body.push(section);
    }, section.id);
    setTab("Sections");
  }

  function addBlock(type: string) {
    if (!container || !destination || !allowed.includes(type)) return;
    const child = block(type);
    commit((draft) => {
      locate(draft, container.id)?.node.slots[destination]?.push(child);
    }, child.id);
    setTab("Sections");
  }

  function reorder(id: string, offset: number) {
    commit((draft) => {
      const info = locate(draft, id);
      if (!info || !info.siblings[info.index + offset]) return;
      info.siblings.splice(info.index, 1);
      info.siblings.splice(info.index + offset, 0, info.node);
    });
  }

  function drop(event: DragEvent, id: string, inside = false) {
    event.preventDefault();
    event.stopPropagation();
    setTarget("");
    const from = event.dataTransfer.getData("application/x-commerce-node");
    if (!from || from === id) return;
    const source = locate(document, from);
    const destination = locate(document, id);
    if (!source || !destination || contains(source.node, id)) {
      setMessage("Choose a target outside the dragged subtree");
      return;
    }
    commit((draft) => {
      const source = locate(draft, from);
      if (!source) return;
      source.siblings.splice(source.index, 1);
      const entry = locate(draft, id);
      if (!entry) return;
      if (inside) Object.values(entry.node.slots)[0]?.push(source.node);
      else entry.siblings.splice(entry.index, 0, source.node);
    }, from);
  }

  function contains(node: Node, id: string): boolean {
    return (
      node.id === id ||
      Object.values(node.slots)
        .flat()
        .some((child) => contains(child, id))
    );
  }

  function tree(rows: Node[], depth = 0): ReactNode {
    return rows.map((row) => (
      <li key={row.id}>
        <div
          className={`layer ${row.id === selected ? "is-selected" : ""} ${target === row.id ? "drop-target" : ""}`}
          style={{ paddingLeft: 10 + depth * 15 }}
          onDragOver={(event) => {
            if (
              !event.dataTransfer.types.includes("application/x-commerce-node")
            )
              return;
            event.preventDefault();
            setTarget(row.id);
          }}
          onDrop={(event) => drop(event, row.id)}
        >
          <span
            className="grip"
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData("application/x-commerce-node", row.id);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => setTarget("")}
            aria-hidden="true"
          >
            ⠿
          </span>
          <button
            className="layer-label"
            aria-pressed={row.id === selected}
            onClick={() => {
              lastField.current = "";
              select(row.id);
            }}
          >
            <span className="glyph" aria-hidden="true">
              {row.type === "heading" ? "T" : row.type === "image" ? "◫" : "◇"}
            </span>
            {row.label || names[row.type] || row.type}
          </button>
          {Object.keys(row.slots).length > 0 && (
            <button
              className="tiny"
              aria-label={`Add block inside ${names[row.type]}`}
              title="Add block inside"
              onClick={() => {
                select(row.id);
                setTab("Blocks");
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => drop(event, row.id, true)}
            >
              +
            </button>
          )}
        </div>
        {Object.values(row.slots).some((children) => children.length) && (
          <ul>{tree(Object.values(row.slots).flat(), depth + 1)}</ul>
        )}
      </li>
    ));
  }

  async function save() {
    setSaving(true);
    try {
      if (managed) {
        await managed.save(document);
        const unchanged = latest.current === document;
        managed.dirty(!unchanged);
        setMessage(
          unchanged
            ? managed.shared
              ? "Shared template draft saved"
              : "Draft saved"
            : "Unsaved changes",
        );
      } else {
        localStorage.setItem(storageKey, JSON.stringify(document));
        setMessage("Saved on this device");
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save draft",
      );
    } finally {
      setSaving(false);
    }
  }

  const textField = (name: string, label: string, multiline = false) => {
    const value = String(node?.settings[name] ?? "");
    return (
      <label>
        {label}
        {multiline ? (
          <textarea
            rows={4}
            value={value}
            maxLength={node?.type === "paragraph" ? 5000 : 250}
            onBlur={() => {
              lastField.current = "";
            }}
            onChange={(event) => update(name, event.target.value)}
          />
        ) : (
          <input
            value={value}
            maxLength={250}
            onBlur={() => {
              lastField.current = "";
            }}
            onChange={(event) => update(name, event.target.value)}
          />
        )}
      </label>
    );
  };

  return (
    <div className="studio">
      <header className="toolbar">
        <div className="identity">
          <span className="mark" aria-hidden="true">
            C
          </span>
          <strong>Commerce Studio</strong>
          <span className="toolbar-separator" />
          <span className="page-name">{managed?.title ?? "Home"}</span>
        </div>
        <div className="viewport" aria-label="Preview viewport">
          {(Object.keys(widths) as Device[]).map((mode) => (
            <button
              key={mode}
              aria-pressed={device === mode}
              onClick={() => setDevice(mode)}
            >
              {mode}
            </button>
          ))}
        </div>
        {!managed?.readOnly && (
          <div className="actions">
            <button
              className="icon-button"
              title="Undo"
              aria-label="Undo"
              disabled={!history.past.length}
              onClick={undo}
            >
              ↶
            </button>
            <button
              className="icon-button"
              title="Redo"
              aria-label="Redo"
              disabled={!history.future.length}
              onClick={redo}
            >
              ↷
            </button>
            <button
              className="secondary-button"
              aria-pressed={preview}
              onClick={() => setPreview(!preview)}
            >
              {preview ? "Back to editor" : "Preview"}
            </button>
            <button className="primary-button" disabled={saving} onClick={save}>
              {saving ? "Saving…" : "Save draft"}
            </button>
          </div>
        )}
      </header>
      <div className={`workspace ${preview ? "preview-mode" : ""}`}>
        {!preview && (
          <aside className="layers" aria-label="Page structure">
            <div className="panel-title">
              <span>Structure</span>
              <span className="quiet">{managed?.title ?? "Home page"}</span>
            </div>
            <div className="tabs">
              {(["Sections", "Blocks"] as const).map((item) => (
                <button
                  key={item}
                  aria-pressed={tab === item}
                  onClick={() => setTab(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            {tab === "Sections" ? (
              <>
                <div className="tree-heading">Page content</div>
                <ul className="tree">{tree(document.regions.body)}</ul>
                <div className="library">
                  <div className="tree-heading">Add a section</div>
                  <button onClick={() => addSection("hero-centered")}>
                    <span>▧</span>Hero<span>+</span>
                  </button>
                  <button onClick={() => addSection("custom-layout-empty")}>
                    <span>▤</span>Custom layout<span>+</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="library">
                <div className="tree-heading">
                  {container
                    ? `Add to ${names[container.type]}`
                    : "Select a section or group"}
                </div>
                {allowed.map((type) => (
                  <button key={type} onClick={() => addBlock(type)}>
                    <span>◇</span>
                    {names[type]}
                    <span>+</span>
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}
        <main className="canvas">
          <div className="canvas-bar">
            <div>
              <span className="preview-dot" />
              {preview ? "Storefront preview" : "Live canvas"}
            </div>
            <span>
              {width} px · {Math.round(scale * 100)}%
            </span>
          </div>
          <div className="canvas-scroll">
            <div className="canvas-measure" ref={canvas}>
              <div
                className="frame-wrap"
                style={{ width: width * scale, height: 865 * scale }}
              >
                <iframe
                  key={preview ? "preview" : "editor"}
                  title="Storefront canvas"
                  sandbox=""
                  style={{ width, height: 865, transform: `scale(${scale})` }}
                  srcDoc={renderStorefront(document, {
                    editor: !preview,
                    selected,
                  })}
                />
              </div>
            </div>
          </div>
          <div className="canvas-status" role="status">
            {message}
          </div>
        </main>
        {!preview && (
          <aside className="inspector" aria-label="Selected component settings">
            <div className="panel-title">
              <span>{node ? names[node.type] : "Inspector"}</span>
              <span className="quiet">
                {node ? registry.get(node.type)?.kind : ""}
              </span>
            </div>
            {node ? (
              <div className="properties" key={node.id}>
                <h2>Settings</h2>
                {(node.type === "heading" || node.type === "paragraph") &&
                  textField("text", "Text", true)}
                {node.type === "heading" && (
                  <label>
                    Heading level
                    <select
                      value={String(node.settings.level ?? 2)}
                      onChange={(event) =>
                        update("level", Number(event.target.value))
                      }
                    >
                      {[1, 2, 3, 4, 5, 6].map((level) => (
                        <option key={level} value={level}>
                          H{level}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {node.type === "button" && (
                  <>
                    {textField("label", "Button label")}
                    <label>
                      Button style
                      <select
                        value={String(node.settings.style ?? "primary")}
                        onChange={(event) =>
                          update("style", event.target.value)
                        }
                      >
                        <option value="primary">Primary</option>
                        <option value="secondary">Secondary</option>
                        <option value="text">Text</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "image" && textField("alt", "Alternative text")}
                {node.type === "hero" && (
                  <>
                    <label>
                      Background
                      <select
                        value={
                          typeof node.settings.background === "object" &&
                          node.settings.background &&
                          "kind" in node.settings.background
                            ? String(node.settings.background.kind)
                            : "none"
                        }
                        onChange={(event) =>
                          update(
                            "background",
                            event.target.value === "image"
                              ? { kind: "image", asset: sampleAsset }
                              : { kind: "none" },
                          )
                        }
                      >
                        <option value="none">Solid color</option>
                        <option value="image">Mountain image</option>
                      </select>
                    </label>
                    <label>
                      Overlay opacity{" "}
                      <output>
                        {String(node.settings.overlayOpacity ?? 0)}%
                      </output>
                      <input
                        type="range"
                        min="0"
                        max="80"
                        value={Number(node.settings.overlayOpacity ?? 0)}
                        onChange={(event) =>
                          update("overlayOpacity", Number(event.target.value))
                        }
                        onBlur={() => {
                          lastField.current = "";
                        }}
                      />
                    </label>
                    <label>
                      Section height{" "}
                      <output>
                        {String(node.settings.minHeight ?? 360)} px
                      </output>
                      <input
                        type="range"
                        min="160"
                        max="900"
                        step="10"
                        value={Number(node.settings.minHeight ?? 360)}
                        onChange={(event) =>
                          update("minHeight", Number(event.target.value))
                        }
                        onBlur={() => {
                          lastField.current = "";
                        }}
                      />
                    </label>
                  </>
                )}
                {(node.type === "group" || node.type === "custom-layout") && (
                  <label>
                    Layout
                    <select
                      value={String(node.settings.flow ?? "column")}
                      onChange={(event) => update("flow", event.target.value)}
                    >
                      <option value="column">Column</option>
                      <option value="row">Row</option>
                      <option value="grid">Grid</option>
                    </select>
                  </label>
                )}
                {(node.type === "hero" || node.type === "group") && (
                  <label>
                    Alignment
                    <select
                      value={String(node.settings.alignment ?? "start")}
                      onChange={(event) =>
                        update("alignment", event.target.value)
                      }
                    >
                      <option value="start">Start</option>
                      <option value="center">Center</option>
                      <option value="end">End</option>
                      <option value="stretch">Stretch</option>
                    </select>
                  </label>
                )}
                <div className="inspector-actions">
                  <button
                    disabled={!selectedEntry?.index}
                    onClick={() => reorder(node.id, -1)}
                  >
                    Move up
                  </button>
                  <button
                    disabled={
                      !selectedEntry ||
                      selectedEntry.index >= selectedEntry.siblings.length - 1
                    }
                    onClick={() => reorder(node.id, 1)}
                  >
                    Move down
                  </button>
                </div>
                <button
                  className="delete"
                  onClick={() =>
                    commit((draft) => {
                      const entry = locate(draft, node.id);
                      entry?.siblings.splice(entry.index, 1);
                    }, selectedEntry?.parent?.id ?? "")
                  }
                >
                  Remove {String(names[node.type] ?? "component").toLowerCase()}
                </button>
              </div>
            ) : (
              <p className="empty">Select a layer to edit its settings.</p>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
