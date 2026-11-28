"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent, ReactNode, SyntheticEvent } from "react";
import {
  createNodeId,
  instantiatePreset,
  moveNode,
  registry,
  commerceDefaults,
  sectionPresets,
  parseRichText,
  formatRichText,
} from "@commerce-studio/registry";
import type { DropPosition } from "@commerce-studio/registry";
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
  row: "Row",
  column: "Column",
  grid: "Grid",
  spacer: "Spacer",
  divider: "Divider",
  link: "Link",
  icon: "Icon",
  badge: "Badge",
  announcement: "Announcement",
  "promotional-banner": "Promotional banner",
  "image-with-text": "Image with text",
  gallery: "Gallery",
  faq: "FAQ",
  accordion: "Accordion",
  testimonials: "Testimonials",
  specifications: "Specifications",
  "size-guide": "Size guide",
  "logo-list": "Logo list",
  review: "Review",
  "icon-button": "Icon button",
  "button-group": "Button group",
  "social-icons": "Social icons",
  "rich-text": "Rich text",
  marquee: "Marquee",
  slider: "Slideshow",
  header: "Header",
  footer: "Footer",
  tabs: "Tabs",
  "tab-panel": "Tab panel",
  "product-image": "Product image",
  "product-title": "Product title",
  "product-price": "Product price",
  "product-description": "Product description",
  "product-rating": "Product rating",
  "product-sku": "Product sku",
  "stock-status": "Stock status",
  "vendor": "Vendor",
  "discount": "Discount",
  "variant-picker": "Variant picker",
  "quantity": "Quantity",
  "add-to-cart": "Add to cart",
  "collection-image": "Collection image",
  "collection-title": "Collection title",
  "collection-description": "Collection description",
  "collection-link": "Collection link",
  "product-grid": "Product grid",
  "product-carousel": "Product carousel",
  "featured-product": "Featured product",
  "collection-grid": "Collection grid",
  "collection-carousel": "Collection carousel",
  "collection-banner": "Collection banner",
  countdown: "Countdown",
  popup: "Popup",
  tooltip: "Tooltip",
};
function presetLabel(id: string, type: string) {
  if (id === "hero-centered" || id === "custom-layout-empty" || id === type) return names[type] ?? type;
  return id.charAt(0).toUpperCase() + id.slice(1).replaceAll("-", " ");
}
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
    row: { flow: "row", gap: 16, alignment: "start", wrap: true },
    column: { flow: "column", gap: 16, alignment: "start" },
    grid: { flow: "grid", gap: 16, alignment: "stretch" },
    spacer: { space: 16 },
    divider: { thickness: 1, orientation: "horizontal" },
    link: { label: "Learn more", href: null },
    icon: { key: "star", size: 24, label: "" },
    badge: { text: "New", tone: "accent" },
    accordion: { label: "Add a question", defaultOpen: false },
    review: { quote: "", author: "" },
    "icon-button": { icon: "arrow", label: "Details", href: null },
    "button-group": { gap: 8, alignment: "start" },
    "social-icons": { channels: [], size: 24 },
    "rich-text": { body: parseRichText("Add formatted text here.") },
    tabs: {},
    "tab-panel": {title: "New tab"},
    countdown: { endsAt: null, finishedText: "Offer ended" },
    popup: { label: "More information" },
    tooltip: { label: "More info", text: "Helpful information" },
    marquee: { messages: ["New arrivals"], rate: 30, pause: true },
    image: {
      asset: sampleAsset,
      alt: "Mountain peaks under clouds",
      fit: "cover",
    },
  };
  return {
    id: createNodeId(),
    type,
    schemaVersion: 1,
    enabled: true,
    settings: structuredClone(defaults[type] ?? commerceDefaults[type] ?? {}),
    responsive:
      type === "row"
        ? { mobile: { flow: "column" }, tablet: { flow: "row" } }
        : {},
    bindings: {},
    slots: Object.fromEntries(
      Object.keys(registry.get(type)?.slots ?? {}).map((name) => [
        name,
        type === "accordion" && name === "body" ? [block("paragraph")] : type === "button-group" && name === "actions" ? [block("button")] : type === "tabs" && name === "panels" ? [block("tab-panel"), block("tab-panel")] : type === "tab-panel" && name === "body" ? [block("paragraph")] : type === "popup" && name === "panel" ? [block("paragraph")] : [],
      ]),
    ),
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
  const [catalogQuery, setCatalogQuery] = useState("");
  const [slotChoice, setSlotChoice] = useState<{ id: string; name: string } | null>(null);
  const [canvasWidth, setCanvasWidth] = useState(840);
  const canvas = useRef<HTMLDivElement>(null);
  const lastField = useRef("");
  const lastCanvasSelection = useRef("");
  const canvasScroll = useRef(0);
  const dragSource = useRef("");
  const selectedEntry = locate(document, selected);
  const node = selectedEntry?.node;
  const container =
    node && Object.keys(node.slots).length ? node : selectedEntry?.parent;
  const slotNames = container ? Object.keys(container.slots) : [];
  const destination = container && slotChoice?.id === container.id && slotNames.includes(slotChoice.name)
    ? slotChoice.name : slotNames[0];
  const allowed =
    (container &&
      destination &&
      registry.get(container.type)?.slots?.[destination]?.accepts) ||
    [];
  const width = widths[device];
  const scale = Math.min(1, canvasWidth / width);
  const scope =
    device === "Desktop"
      ? "desktop"
      : device === "Tablet"
        ? "tablet"
        : "mobile";
  const responsiveSettings = {
    ...node?.settings,
    ...node?.responsive.mobile,
    ...(scope !== "mobile" && node?.responsive.tablet),
    ...(scope === "desktop" && node?.responsive.desktop),
  };
  const sectionHeight = Number(responsiveSettings.minHeight ?? 360);
  const containerBlock =
    !!node && ["group", "row", "column", "grid"].includes(node.type);
  const layout = String(
    responsiveSettings.flow ??
      (node?.type === "grid"
        ? "grid"
        : node?.type === "row"
          ? "row"
          : "column"),
  );

  function connectCanvas(event: SyntheticEvent<HTMLIFrameElement>) {
    if (preview) return;
    const frame = event.currentTarget;
    const frameDocument = frame.contentDocument;
    if (!frameDocument) return;
    const scroll = frameDocument.scrollingElement;
    if (scroll) scroll.scrollTop = canvasScroll.current;
    if (lastCanvasSelection.current !== selected) {
      const selectedElement = frameDocument.querySelector("[data-selected]");
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: "nearest" });
        lastCanvasSelection.current = selected;
      }
    }
    canvasScroll.current = scroll?.scrollTop ?? 0;
    frameDocument.addEventListener(
      "scroll",
      () => {
        canvasScroll.current = scroll?.scrollTop ?? 0;
      },
      { passive: true },
    );
    frameDocument.addEventListener("click", (event) => {
      const element = event.target as Element | null;
      const id = element?.closest("[data-node]")?.getAttribute("data-node");
      if (!id) return;
      lastField.current = "";
      select(id);
      setTab("Sections");
    });
    const mime = "application/x-commerce-node";
    function clearMarkers() {
      frameDocument!.querySelectorAll("[data-drop-marker]").forEach(element => {
        element.removeAttribute("data-drop-marker");
      });
    }
    function candidate(event: globalThis.DragEvent) {
      const element = (event.target as Element | null)?.closest("[data-node]");
      const id = element?.getAttribute("data-node");
      const source = locate(document, dragSource.current)?.node;
      const entry = id ? locate(document, id) : undefined;
      if (!element || !id || !source || !entry || source.id === id) return;
      const rect = element.getBoundingClientRect();
      const parent = element.parentElement;
      const style = parent && frame.contentWindow?.getComputedStyle(parent);
      const horizontal = style?.display === "grid" ||
        (style?.display === "flex" && style.flexDirection.startsWith("row"));
      const fraction = horizontal
        ? (event.clientX - rect.left) / Math.max(1, rect.width)
        : (event.clientY - rect.top) / Math.max(1, rect.height);
      const slot = Object.keys(entry.node.slots).find(name =>
        registry.get(entry.node.type)?.slots?.[name]?.accepts.includes(source.type));
      const position: DropPosition = slot && fraction >= .25 && fraction <= .75
        ? "inside"
        : (horizontal && style?.direction === "rtl" ? fraction >= .5 : fraction < .5)
          ? "before" : "after";
      return { element, id, position, slot, horizontal };
    }
    frameDocument.addEventListener("dragstart", event => {
      const element = (event.target as Element | null)?.closest("[data-node]");
      const id = element?.getAttribute("data-node");
      if (!id || !event.dataTransfer || managed?.readOnly) return;
      dragSource.current = id;
      event.dataTransfer.setData(mime, id);
      event.dataTransfer.effectAllowed = "move";
    });
    frameDocument.addEventListener("dragover", event => {
      if (!event.dataTransfer?.types.includes(mime)) return;
      event.preventDefault();
      clearMarkers();
      const next = candidate(event);
      if (!next) {
        event.dataTransfer.dropEffect = "none";
        return;
      }
      event.dataTransfer.dropEffect = "move";
      next.element.setAttribute("data-drop-marker", next.position === "inside"
        ? "inside" : next.position + (next.horizontal ? "-x" : "-y"));
    });
    frameDocument.addEventListener("drop", event => {
      if (!event.dataTransfer?.types.includes(mime)) return;
      event.preventDefault();
      const next = candidate(event);
      const source = event.dataTransfer.getData(mime);
      clearMarkers();
      dragSource.current = "";
      if (next) move(source, next.id, next.position, next.slot);
    });
    frameDocument.addEventListener("dragend", () => {
      clearMarkers();
      dragSource.current = "";
    });
    frameDocument.addEventListener("dragleave", event => {
      if (!event.relatedTarget) clearMarkers();
    });
  }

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

  function update(
    name: string,
    value: Node["settings"][string],
    breakpoint?: typeof scope,
  ) {
    if (!node) return;
    const field = node.id + ":" + name + (breakpoint ? ":" + breakpoint : "");
    commit(
      (draft) => {
        const current = locate(draft, node.id)?.node;
        if (!current) return;
        if (breakpoint) {
          current.responsive[breakpoint] = {
            ...current.responsive[breakpoint],
            [name]: value,
          };
        } else {
          current.settings[name] = value;
        }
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
      const region = sectionPresets.find(item => item.id === preset)?.region ?? "body";
      draft.regions[region].push(section);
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

  function move(from: string, id: string, position: DropPosition, slot?: string) {
    if (!from || from === id || managed?.readOnly) return;
    if (latest.current !== document) {
      setMessage("The document changed. Try the move again.");
      return;
    }
    const result = moveNode(document, from, id, position, slot);
    if (!result.ok) {
      setMessage(result.issues[0]?.message ?? "Invalid drop");
      return;
    }
    commit(draft => { draft.regions = result.document.regions; }, from);
  }

  function sidebarPosition(event: DragEvent): DropPosition {
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientY < bounds.top + bounds.height / 2 ? "before" : "after";
  }

  function drop(event: DragEvent, id: string, inside = false) {
    event.preventDefault();
    event.stopPropagation();
    setTarget("");
    dragSource.current = "";
    move(event.dataTransfer.getData("application/x-commerce-node"), id,
      inside ? "inside" : sidebarPosition(event));
  }

  function tree(rows: Node[], depth = 0): ReactNode {
    return rows.map((row) => (
      <li key={row.id}>
        <div
          className={`layer ${row.id === selected ? "is-selected" : ""} ${target === row.id + ":before" ? "drop-before" : target === row.id + ":after" ? "drop-after" : ""}`}
          style={{ paddingLeft: 10 + depth * 15 }}
          onDragOver={(event) => {
            if (
              !event.dataTransfer.types.includes("application/x-commerce-node")
            )
              return;
            event.preventDefault();
            setTarget(row.id + ":" + sidebarPosition(event));
          }}
          onDrop={(event) => drop(event, row.id)}
        >
          <span
            className="grip"
            draggable
            onDragStart={(event) => {
              dragSource.current = row.id;
              event.dataTransfer.setData("application/x-commerce-node", row.id);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => { dragSource.current = ""; setTarget(""); }}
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
                  onClick={() => { setTab(item); setCatalogQuery(""); }}
                >
                  {item}
                </button>
              ))}
            </div>
            {tab === "Sections" ? (
              <>
                <div className="tree-heading">Page content</div>
                <div className="tree-heading">Header</div>
                <ul className="tree">{tree(document.regions.header)}</ul>
                <div className="tree-heading">Body</div>
                <ul className="tree">{tree(document.regions.body)}</ul>
                <div className="tree-heading">Footer</div>
                <ul className="tree">{tree(document.regions.footer)}</ul>
                <div className="library">
                  <div className="tree-heading">Add a section</div>
                  <input aria-label="Search sections" className="catalog-search" placeholder="Search sections and presets" value={catalogQuery} onChange={event => setCatalogQuery(event.target.value)} />
                  {sectionPresets.filter(preset => presetLabel(preset.id, preset.type).toLowerCase().includes(catalogQuery.trim().toLowerCase())).map(preset => (
                    <button key={preset.id} disabled={Boolean(registry.get(preset.type)?.singleton && document.regions[preset.region].some(item => item.type === preset.type))} aria-label={`Add ${presetLabel(preset.id, preset.type)} section`} onClick={() => addSection(preset.id)}>
                      <span>▧</span>{presetLabel(preset.id, preset.type)}<span>+</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="library">
                <div className="tree-heading">
                  {container
                    ? `Add to ${names[container.type]}`
                    : "Select a section or group"}
                </div>
                {container && slotNames.length > 1 && (
                  <label>
                    Block slot
                    <select value={destination ?? ""} onChange={event => setSlotChoice({ id: container.id, name: event.target.value })}>
                      {slotNames.map(name => <option value={name} key={name}>{name}</option>)}
                    </select>
                  </label>
                )}
                <input aria-label="Search blocks" className="catalog-search" placeholder="Search blocks" value={catalogQuery} onChange={event => setCatalogQuery(event.target.value)} />
                {allowed.filter(type => (names[type] ?? type).toLowerCase().includes(catalogQuery.trim().toLowerCase())).map((type) => (
                  <button
                    key={type}
                    aria-label={`Add ${names[type]} block`}
                    onClick={() => addBlock(type)}
                  >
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
                  sandbox={preview ? "" : "allow-same-origin"}
                  onLoad={connectCanvas}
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
                {Object.keys(node.slots).length > 0 && (
                  <button
                    className="secondary-button add-child"
                    onClick={() => setTab("Blocks")}
                  >
                    Add block inside {names[node.type]}
                  </button>
                )}
                {(node.type === "heading" || node.type === "paragraph") &&
                  textField("text", "Text", true)}
                {node.type === "faq" && textField("heading", "Section heading")}
                {(node.type === "header" || node.type === "footer") && (
                  <>
                    {textField("brand", "Store name")}
                    <RecordFields key={node.id + JSON.stringify(node.settings.links)} label="Navigation links" fields={["label", "url"]} value={node.settings.links} limit={12} onApply={value => update("links", value)} />
                  </>
                )}
                {node.type === "header" && (
                  <>
                    <label><input type="checkbox" checked={Boolean(node.settings.sticky)} onChange={event => update("sticky", event.target.checked)} />{" "}Sticky header</label>
                    <label>Logo<select value={node.settings.logo === sampleAsset ? "sample" : "none"} onChange={event => update("logo", event.target.value === "sample" ? sampleAsset : null)}><option value="none">Store name</option><option value="sample">Bundled sample image</option></select></label>
                  </>
                )}
                {node.type === "footer" && (
                  <>
                    {textField("copyright", "Copyright")}
                    <RecordFields key={node.id + "legal" + JSON.stringify(node.settings.legalLinks)} label="Legal links" fields={["label", "url"]} value={node.settings.legalLinks} limit={12} onApply={value => update("legalLinks", value)} />
                  </>
                )}
                {node.type === "rich-text" && (
                  <RichTextEditor key={node.id + JSON.stringify(node.settings.body)} value={node.settings.body} onApply={value => update("body", value)} />
                )}
                {node.type === "marquee" && (
                  <>
                    <MarqueeMessages key={node.id + JSON.stringify(node.settings.messages)} value={node.settings.messages} onApply={value => update("messages", value)} />
                    <label>Scroll speed<input type="range" min="10" max="60" value={Number(node.settings.rate ?? 30)} onChange={event => update("rate", Number(event.target.value))} /></label>
                    <label><input type="checkbox" checked={Boolean(node.settings.pause ?? true)} onChange={event => update("pause", event.target.checked)} />{" "}Pause when hovered</label>
                  </>
                )}
                {node.type === "tab-panel" && textField("title", "Tab title")}
                {["product-grid","product-carousel","featured-product","collection-grid","collection-carousel","collection-banner"].includes(node.type) && (
                  <p>Fixture catalog preview. Live catalog source selection requires a connected commerce provider.</p>
                )}
                {["product-title","collection-title"].includes(node.type) && (
                  <label>Heading level<select value={Number(node.settings.level??2)} onChange={event=>update("level",Number(event.target.value))}>{[1,2,3,4,5,6].map(level=><option key={level} value={level}>{level}</option>)}</select></label>
                )}
                {node.type==="product-price" && <label><input type="checkbox" checked={Boolean(node.settings.showCompareAt)} onChange={event=>update("showCompareAt",event.target.checked)} /> Show comparison price</label>}
                {["collection-link","add-to-cart"].includes(node.type) && textField("label","Label")}
                {["product-description","collection-description"].includes(node.type) && <label>Maximum characters (0 = full)<input type="number" min="0" max="500" value={Number(node.settings.truncate??0)} onChange={event=>update("truncate",Number(event.target.value))}/></label>}
                {node.type === "countdown" && (
                  <>
                    <label>End date and time (UTC)
                      <input type="datetime-local" value={typeof node.settings.endsAt === "string" ? node.settings.endsAt.slice(0,16) : ""} onChange={event => update("endsAt", event.target.value ? new Date(event.target.value + ":00Z").toISOString() : null)} />
                    </label>
                    {textField("finishedText", "Expired message")}
                  </>
                )}
                {node.type === "popup" && textField("label", "Open dialog label")}
                {node.type === "tooltip" && (
                  <>
                    {textField("label", "Trigger label")}
                    <label>Tooltip text<textarea rows={3} maxLength={160} value={String(node.settings.text ?? "")} onChange={event => update("text", event.target.value)} /></label>
                  </>
                )}
                {node.type === "slider" && (
                  <label><input type="checkbox" checked={Boolean(node.settings.loop)} onChange={event => update("loop", event.target.checked)} />{" "}Wrap navigation from last to first slide</label>
                )}
                {node.type === "review" && (
                  <>
                    <label>Quotation<textarea rows={5} maxLength={5000} value={String(node.settings.quote ?? "")} onChange={event => update("quote", event.target.value)} /></label>
                    {textField("author", "Attribution")}
                  </>
                )}
                {node.type === "testimonials" && (
                  <RecordFields key={node.id + JSON.stringify(node.settings.entries)} label="Customer quotations" fields={["quote", "author"]} value={node.settings.entries} limit={12} minimum={1} onApply={value => update("entries", value)} />
                )}
                {node.type === "specifications" && (
                  <RecordFields key={node.id + JSON.stringify(node.settings.rows)} label="Specifications" fields={["label", "value"]} value={node.settings.rows} limit={30} onApply={value => update("rows", value)} />
                )}
                {node.type === "size-guide" && (
                  <>
                    <label>Unit<select value={String(node.settings.unit ?? "cm")} onChange={event => update("unit", event.target.value)}><option value="cm">cm</option><option value="in">in</option></select></label>
                    <RecordFields key={node.id + JSON.stringify(node.settings.rows)} label="Measurements" fields={["label", "chest", "waist"]} value={node.settings.rows} limit={30} onApply={value => update("rows", value)} />
                  </>
                )}
                {(node.type === "testimonials" || node.type === "logo-list") && (
                  <label>{device} columns<select value={String(responsiveSettings.columns ?? 3)} onChange={event => update("columns", Number(event.target.value), scope)}>
                    {Array.from({length: node.type === "logo-list" ? 6 : 3}, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                  </select></label>
                )}
                {node.type === "button-group" && (
                  <>
                    <label>{device} gap<input type="range" min="0" max="96" value={Number(responsiveSettings.gap ?? 8)} onChange={event => update("gap", Number(event.target.value), scope)} /></label>
                    <label>{device} alignment<select value={String(responsiveSettings.alignment ?? "start")} onChange={event => update("alignment", event.target.value, scope)}><option value="start">Start</option><option value="center">Center</option><option value="end">End</option></select></label>
                  </>
                )}
                {node.type === "icon-button" && (
                  <>
                    {textField("label", "Accessible label")}
                    <label>Icon<select value={String(node.settings.icon ?? "arrow")} onChange={event => update("icon", event.target.value)}>
                      <option value="arrow">Arrow</option><option value="heart">Heart</option><option value="check">Check</option><option value="star">Star</option>
                    </select></label>
                    <ButtonDestination key={node.id + String(node.settings.href)} label="Button destination" value={typeof node.settings.href === "string" ? node.settings.href : ""} onApply={value => update("href", value || null)} />
                  </>
                )}
                {node.type === "social-icons" && (
                  <>
                    <RecordFields key={node.id + JSON.stringify(node.settings.channels)} label="Social links" fields={["channel", "url"]} value={node.settings.channels} limit={8} onApply={value => update("channels", value)} />
                    <label>{device} icon size<input type="range" min="16" max="48" value={Number(responsiveSettings.size ?? 24)} onChange={event => update("size", Number(event.target.value), scope)} /></label>
                  </>
                )}
                {node.type === "accordion" && (
                  <>
                    {textField("label", "Question")}
                    <label>
                      <input type="checkbox" checked={Boolean(node.settings.defaultOpen)}
                        onChange={event => update("defaultOpen", event.target.checked)} />{" "}
                      Open by default
                    </label>
                  </>
                )}
                {node.type === "image-with-text" && (
                  <>
                    <label>
                      Media position
                      <select value={String(node.settings.mediaSide ?? "start")}
                        onChange={event => update("mediaSide", event.target.value)}>
                        <option value="start">Start</option>
                        <option value="end">End</option>
                      </select>
                    </label>
                    <label>
                      {device} media ratio
                      <select value={String(responsiveSettings.ratio ?? "4:3")}
                        onChange={event => update("ratio", event.target.value, scope)}>
                        <option value="1:1">Square</option>
                        <option value="4:3">4:3</option>
                        <option value="16:9">16:9</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "gallery" && (
                  <>
                    <label>
                      {device} gallery columns
                      <select value={String(responsiveSettings.columns ?? 3)}
                        onChange={event => update("columns", Number(event.target.value), scope)}>
                        <option value="1">1</option><option value="2">2</option>
                        <option value="3">3</option><option value="4">4</option>
                      </select>
                    </label>
                    <label>
                      {device} gallery gap
                      <span className="setting-value">{Number(responsiveSettings.gap ?? 16)} px</span>
                      <input type="range" min="0" max="64" value={Number(responsiveSettings.gap ?? 16)}
                        onChange={event => update("gap", Number(event.target.value), scope)} />
                    </label>
                  </>
                )}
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
                {["button", "link", "announcement"].includes(node.type) && (
                  <>
                    {node.type === "announcement"
                      ? textField("text", "Announcement text")
                      : textField(
                          "label",
                          node.type === "button"
                            ? "Button label"
                            : "Link label",
                        )}
                    <ButtonDestination
                      label={
                        node.type === "button"
                          ? "Button destination"
                          : "Link destination"
                      }
                      key={node.id + String(node.settings.href)}
                      value={
                        typeof node.settings.href === "string"
                          ? node.settings.href
                          : ""
                      }
                      onApply={(value) => update("href", value || null)}
                    />
                    {node.type === "button" && (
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
                    )}
                  </>
                )}
                {node.type === "image" && (
                  <>
                    {textField("alt", "Alternative text")}
                    <label>
                      {device} image fit
                      <select
                        value={String(responsiveSettings.fit ?? "cover")}
                        onChange={(event) => update("fit", event.target.value, scope)}
                      >
                        <option value="cover">Cover (crop)</option>
                        <option value="contain">Contain (full image)</option>
                        <option value="original">Original proportions</option>
                        <option value="smart">Smart (contain fallback)</option>
                      </select>
                    </label>
                    {responsiveSettings.fit !== "original" && (
                      <label>
                        {device} aspect ratio
                        <select
                          value={String(responsiveSettings.ratio ?? "auto")}
                          onChange={(event) => update("ratio", event.target.value, scope)}
                        >
                          {["auto", "1:1", "3:4", "4:5", "4:3", "16:9", "9:16"].map((ratio) => (
                            <option key={ratio} value={ratio}>{ratio === "auto" ? "Natural" : ratio}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    {responsiveSettings.fit !== "original" && (
                    <>
                      <label>
                        {device} Horizontal focal point{" "}
                        <span className="setting-value">{Number(responsiveSettings.focalX ?? 50)}%</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={Number(responsiveSettings.focalX ?? 50)}
                          onChange={(event) => update("focalX", Number(event.target.value), scope)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                      </label>
                      <label>
                        {device} Vertical focal point{" "}
                        <span className="setting-value">{Number(responsiveSettings.focalY ?? 50)}%</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={Number(responsiveSettings.focalY ?? 50)}
                          onChange={(event) => update("focalY", Number(event.target.value), scope)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                      </label>
                    </>
                    )}
                    <label>
                      <input type="checkbox" checked={Boolean(node.settings.decorative)}
                        onChange={(event) => update("decorative", event.target.checked)} />{" "}
                      Decorative image
                    </label>
                  </>
                )}
                {(node.type === "hero" ||
                  node.type === "promotional-banner") && (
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
                      <span className="setting-value">
                        {String(node.settings.overlayOpacity ?? 0)}%
                      </span>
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
                    {node.type === "hero" && (
                      <label>
                        {device} section height{" "}
                        <span className="setting-value">
                          {sectionHeight} px
                        </span>
                        <input
                          type="range"
                          min="160"
                          max="900"
                          step="10"
                          value={sectionHeight}
                          onChange={(event) =>
                            update(
                              "minHeight",
                              Number(event.target.value),
                              scope,
                            )
                          }
                          onBlur={() => {
                            lastField.current = "";
                          }}
                        />
                      </label>
                    )}
                  </>
                )}
                {(containerBlock || node.type === "custom-layout") && (
                  <label>
                    {device} layout
                    <select
                      value={layout}
                      onChange={(event) =>
                        update("flow", event.target.value, scope)
                      }
                    >
                      <option value="column">Column</option>
                      <option value="row">Row</option>
                      <option value="grid">Grid</option>
                    </select>
                  </label>
                )}
                {(node.type === "custom-layout" ||
                  node.type === "promotional-banner") && (
                  <label>
                    Width
                    <select
                      value={String(node.settings.width ?? "contained")}
                      onChange={(event) => update("width", event.target.value)}
                    >
                      <option value="contained">Contained</option>
                      <option value="full">Full width</option>
                    </select>
                  </label>
                )}
                {containerBlock && (
                  <>
                    <label>
                      {device} gap
                      <input
                        type="range"
                        min="0"
                        max="96"
                        value={Number(responsiveSettings.gap ?? 16)}
                        onChange={(event) =>
                          update("gap", Number(event.target.value), scope)
                        }
                      />
                    </label>
                    {layout === "grid" && (
                      <label>
                        {device} columns
                        <select
                          value={String(
                            responsiveSettings.columns ??
                              (scope === "mobile"
                                ? 1
                                : scope === "tablet"
                                  ? 2
                                  : 3),
                          )}
                          onChange={(event) =>
                            update("columns", Number(event.target.value), scope)
                          }
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(
                            (i) => (
                              <option key={i} value={i}>
                                {i}
                              </option>
                            ),
                          )}
                        </select>
                      </label>
                    )}
                    {layout === "row" && (
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(
                            responsiveSettings.wrap ?? node.type === "row",
                          )}
                          onChange={(event) =>
                            update("wrap", event.target.checked, scope)
                          }
                        />{" "}
                        Wrap items
                      </label>
                    )}
                  </>
                )}
                {(node.type === "hero" || containerBlock) && (
                  <label>
                    Alignment
                    <select
                      value={String(responsiveSettings.alignment ?? "start")}
                      onChange={(event) =>
                        update("alignment", event.target.value, scope)
                      }
                    >
                      <option value="start">Start</option>
                      <option value="center">Center</option>
                      <option value="end">End</option>
                      <option value="stretch">Stretch</option>
                    </select>
                  </label>
                )}
                {node.type === "spacer" && (
                  <label>
                    {device} spacing
                    <input
                      type="range"
                      min="0"
                      max="128"
                      value={Number(responsiveSettings.space ?? 16)}
                      onChange={(event) =>
                        update("space", Number(event.target.value), scope)
                      }
                    />
                  </label>
                )}
                {node.type === "divider" && (
                  <>
                    <label>
                      Thickness{" "}
                      <input
                        type="range"
                        min="1"
                        max="8"
                        value={Number(node.settings.thickness ?? 1)}
                        onChange={(event) =>
                          update("thickness", Number(event.target.value))
                        }
                      />
                    </label>
                    <label>
                      Orientation{" "}
                      <select
                        value={String(
                          node.settings.orientation ?? "horizontal",
                        )}
                        onChange={(event) =>
                          update("orientation", event.target.value)
                        }
                      >
                        <option value="horizontal">Horizontal</option>
                        <option value="vertical">Vertical</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "badge" && (
                  <>
                    {textField("text", "Badge text")}
                    <label>
                      Tone{" "}
                      <select
                        value={String(node.settings.tone ?? "accent")}
                        onChange={(event) => update("tone", event.target.value)}
                      >
                        <option value="neutral">Neutral</option>
                        <option value="accent">Accent</option>
                        <option value="success">Success</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "icon" && (
                  <>
                    {textField("label", "Accessible label")}
                    <label>
                      Icon{" "}
                      <select
                        value={String(node.settings.key ?? "star")}
                        onChange={(event) => update("key", event.target.value)}
                      >
                        <option value="star">Star</option>
                        <option value="check">Check</option>
                        <option value="arrow">Arrow</option>
                        <option value="heart">Heart</option>
                      </select>
                    </label>
                    <label>
                      {device} icon size{" "}
                      <input
                        type="range"
                        min="12"
                        max="96"
                        value={Number(responsiveSettings.size ?? 24)}
                        onChange={(event) =>
                          update("size", Number(event.target.value), scope)
                        }
                      />
                    </label>
                  </>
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

function ButtonDestination({
  label,
  value,
  onApply,
}: {
  label: string;
  value: string;
  onApply: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const next = draft.trim();
        if (next) {
          const parsed = URL.parse(next);
          if (
            !parsed ||
            !["https:", "mailto:", "tel:"].includes(parsed.protocol)
          ) {
            setError("Enter an HTTPS, mailto, or tel address.");
            return;
          }
        }
        setError("");
        onApply(next);
      }}
    >
      <label>
        {label}{" "}
        <input
          value={draft}
          placeholder="https://example.com"
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <button className="secondary-button" type="submit">
        Apply link
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

// Repeated structured settings use editable rows, not executable text or HTML.
function RecordFields({ label, fields, value, limit, minimum = 0, onApply }: {
  label: string;
  fields: readonly string[];
  value: unknown;
  limit: number;
  minimum?: number;
  onApply: (rows: Record<string, string>[]) => void;
}) {
  const blank = () => Object.fromEntries(fields.map(field => [field, ""]));
  const [rows, setRows] = useState<Record<string, string>[]>(() =>
    Array.isArray(value) ? value.map(item => Object.fromEntries(fields.map(field =>
      [field, typeof item?.[field] === "string" ? item[field] : ""]))) : []);
  const [error, setError] = useState("");
  return <form className="record-fields" onSubmit={event => {
    event.preventDefault();
    if (fields.includes("channel")) {
      for (const row of rows) {
        if (!["Instagram", "Facebook", "YouTube", "TikTok", "Pinterest", "LinkedIn", "X", "Threads"].includes(row.channel ?? "") || URL.parse(row.url ?? "")?.protocol !== "https:") {
          setError("Choose a channel and enter a valid HTTPS URL.");
          return;
        }
      }
    }
    if (fields.includes("url") && !fields.includes("channel")) {
      for (const row of rows) {
        const url = URL.parse(row.url ?? "");
        if (!row.label?.trim() || !url || !["https:", "mailto:", "tel:"].includes(url.protocol)) {
          setError("Enter a label and a valid HTTPS, mailto or tel link.");
          return;
        }
      }
    }
    setError("");
    onApply(rows);
  }}>
    <h3>{label}</h3>
    {rows.map((row, i) => <fieldset key={i}>
      <legend>Entry {i + 1}</legend>
      {fields.map(field => <label key={field}>{field}
        {field === "channel" ? <select value={row[field] ?? ""} onChange={event => setRows(current => current.map((r, n) => n === i ? {...r, [field]: event.target.value} : r))}>
          <option value="">Choose channel</option>{["Instagram", "Facebook", "YouTube", "TikTok", "Pinterest", "LinkedIn", "X", "Threads"].map(name => <option key={name}>{name}</option>)}
        </select> : <textarea rows={field === "quote" || field === "value" ? 3 : 1} maxLength={field === "quote" || field === "value" ? 5000 : 250} value={row[field] ?? ""} onChange={event => setRows(current => current.map((r, n) => n === i ? {...r, [field]: event.target.value} : r))} />}
      </label>)}
      <button type="button" disabled={rows.length <= minimum} onClick={() => setRows(current => current.filter((_, n) => n !== i))}>Remove entry</button>
    </fieldset>)}
    <button type="button" disabled={rows.length >= limit} onClick={() => setRows(current => [...current, blank()])}>Add entry</button>
    <button type="submit" className="secondary-button">Apply {label.toLowerCase()}</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function RichTextEditor({ value, onApply }: { value: unknown; onApply: (value: ReturnType<typeof parseRichText>) => void }) {
  const [source, setSource] = useState(() => formatRichText(value));
  const [error, setError] = useState("");
  return <form className="record-fields" onSubmit={event => {
    event.preventDefault();
    try {
      const body = parseRichText(source);
      setError("");
      onApply(body);
    } catch {
      setError("Check link schemes and the 64 KiB content limit.");
    }
  }}>
    <label>Formatted text<textarea rows={9} value={source} maxLength={50000} onChange={event => setSource(event.target.value)} /></label>
    <small>Use ## for headings, **bold**, *italic*, - for lists and [label](https://example.com) for links. Raw HTML is displayed as text.</small>
    <button type="submit" className="secondary-button">Apply rich text</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function MarqueeMessages({ value, onApply }: { value: unknown; onApply: (value: string[]) => void }) {
  const [source, setSource] = useState(() => Array.isArray(value) ? value.filter(item => typeof item === "string").join("\n") : "");
  const [error, setError] = useState("");
  return <form className="record-fields" onSubmit={event => {
    event.preventDefault();
    const messages = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (messages.length < 1 || messages.length > 8 || messages.some(line => line.length > 250)) {
      setError("Enter 1–8 messages, up to 250 characters each.");
      return;
    }
    setError("");
    onApply(messages);
  }}>
    <label>Scrolling messages (one per line)<textarea rows={5} value={source} onChange={event => setSource(event.target.value)} /></label>
    <button type="submit" className="secondary-button">Apply messages</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
