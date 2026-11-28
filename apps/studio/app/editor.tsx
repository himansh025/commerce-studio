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
import { defaultTheme, validateDocument } from "@commerce-studio/schema";
import type { ColorScheme, Document, Node, Theme } from "@commerce-studio/schema";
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
  video: "Video",
  "video-section": "Video section",
  form: "Form",
  input: "Form input",
  newsletter: "Newsletter",
  "share-button": "Share button",
  embed: "Embed",
  "before-after": "Before & after",
  map: "Store map",
  "blog-posts": "Blog posts",
  "parallax-hero": "Parallax hero",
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
    heading: { text: "New heading", level: 2, scale: "heading" },
    paragraph: { text: "Add your text here.", alignment: "start" },
    button: { label: "Learn more", href: null, style: "primary", newTab: false },
    group: { flow: "column", gap: 16, alignment: "start" },
    row: { flow: "row", gap: 16, alignment: "start", wrap: true },
    column: { flow: "column", gap: 16, alignment: "start" },
    grid: { flow: "grid", gap: 16, alignment: "stretch" },
    spacer: { space: 16 },
    divider: { thickness: 1, orientation: "horizontal" },
    link: { label: "Learn more", href: null, newTab: false },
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
    video: { asset: null, mobileAsset: null, poster: null, captions: null, label: "Product video", playback: "controls" },
    form: { action: "contact", submitLabel: "Send", successText: "Thank you for your message." },
    input: { kind: "text", key: "field", label: "Field", placeholder: "", required: false, choices: [] },
    "share-button": { label: "Share" },
    embed: { label: "Embedded content", ratio: "16:9" },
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
        type === "accordion" && name === "body" ? [block("paragraph")] : type === "button-group" && name === "actions" ? [block("button")] : type === "tabs" && name === "panels" ? [block("tab-panel"), block("tab-panel")] : type === "tab-panel" && name === "body" ? [block("paragraph")] : type === "popup" && name === "panel" ? [block("paragraph")] : type === "form" && name === "fields" ? [block("input")] : [],
      ]),
    ),
  };
}

function duplicateNodeTree(source: Node): Node {
  const clone = structuredClone(source);
  function reid(item: Node): Node {
    return {
      ...item,
      id: createNodeId(),
      slots: Object.fromEntries(
        Object.entries(item.slots).map(([name, children]) => [
          name,
          children.map(reid),
        ]),
      ),
    };
  }
  return reid(clone);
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
  const [tab, setTab] = useState<"Sections" | "Blocks" | "Theme">("Sections");
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [showSectionPicker, setShowSectionPicker] = useState(false);
  const [sectionCategory, setSectionCategory] = useState("All");
  function toggleCollapse(id: string) {
    setCollapsedIds(prev => ({ ...prev, [id]: !prev[id] }));
  }
  function presetCategory(type: string): string {
    if (["hero", "parallax-hero", "promotional-banner", "announcement", "slider"].includes(type)) return "Hero & Banner";
    if (["image-with-text", "gallery", "video-section", "before-after", "logo-list"].includes(type)) return "Media";
    if (["product-grid", "product-carousel", "featured-product", "collection-grid", "collection-carousel", "collection-banner"].includes(type)) return "Commerce";
    if (["newsletter", "map"].includes(type)) return "Forms";
    return "Content";
  }
  const activeTheme: Theme = document.theme ?? defaultTheme;
  const baseScheme = activeTheme.tokens.schemes[activeTheme.tokens.baseScheme] ?? defaultTheme.tokens.schemes.base!;
  const themePresets: { id: string; label: string; tokens: Theme["tokens"] }[] = [
    {
      id: "sand",
      label: "Warm Sand",
      tokens: defaultTheme.tokens,
    },
    {
      id: "editorial",
      label: "Editorial Light",
      tokens: {
        baseScheme: "base",
        schemes: {
          base: { surface: "#ffffff", text: "#182230", muted: "#475467", border: "#d0d5dd", accent: "#185adb" },
          inverse: { surface: "#182230", text: "#ffffff", muted: "#cbd5e1", border: "#334155", accent: "#60a5fa" },
        },
        maxContentWidth: 1200,
        bodyFont: "sans",
        headingFont: "editorial",
      },
    },
    {
      id: "forest",
      label: "Forest",
      tokens: {
        baseScheme: "base",
        schemes: {
          base: { surface: "#f4f6f0", text: "#16261d", muted: "#455a4d", border: "#cbd5c8", accent: "#1f4d36" },
          inverse: { surface: "#16261d", text: "#f4f6f0", muted: "#b7c7bc", border: "#2f4739", accent: "#d9ef9f" },
        },
        maxContentWidth: 1200,
        bodyFont: "sans",
        headingFont: "serif",
      },
    },
    {
      id: "midnight",
      label: "Midnight",
      tokens: {
        baseScheme: "base",
        schemes: {
          base: { surface: "#0f172a", text: "#f8fafc", muted: "#94a3b8", border: "#334155", accent: "#6366f1" },
          inverse: { surface: "#f8fafc", text: "#0f172a", muted: "#475569", border: "#cbd5e1", accent: "#4f46e5" },
        },
        maxContentWidth: 1200,
        bodyFont: "geometric",
        headingFont: "geometric",
      },
    },
    {
      id: "contrast",
      label: "High Contrast",
      tokens: {
        baseScheme: "base",
        schemes: {
          base: { surface: "#ffffff", text: "#000000", muted: "#262626", border: "#000000", accent: "#0000ee" },
          inverse: { surface: "#000000", text: "#ffffff", muted: "#e5e5e5", border: "#ffffff", accent: "#ffdd00" },
        },
        maxContentWidth: 1200,
        bodyFont: "sans",
        headingFont: "sans",
      },
    },
  ];
  function updateThemeTokens(patch: Partial<Theme["tokens"]>, field = "theme") {
    commit((draft) => {
      const current = structuredClone(draft.theme ?? defaultTheme);
      current.tokens = { ...current.tokens, ...patch };
      draft.theme = current;
    }, undefined, field);
  }
  function updateThemeColor(key: keyof ColorScheme, hex: string, targetScheme: "base" | "inverse" = "base") {
    if (!/^#[\da-f]{6}$/i.test(hex)) return;
    const current = structuredClone(activeTheme);
    const schemeKey = targetScheme === "inverse" ? "inverse" : current.tokens.baseScheme;
    const fallbackScheme = targetScheme === "inverse" ? (activeTheme.tokens.schemes.inverse ?? defaultTheme.tokens.schemes.inverse!) : baseScheme;
    const currentScheme = current.tokens.schemes[schemeKey] ?? { ...fallbackScheme };
    current.tokens.schemes = {
      ...current.tokens.schemes,
      [schemeKey]: { ...currentScheme, [key]: hex },
    };
    updateThemeTokens({ schemes: current.tokens.schemes }, `theme:color:${schemeKey}:${key}`);
  }
  const inverseScheme = activeTheme.tokens.schemes.inverse ?? defaultTheme.tokens.schemes.inverse!;
  const [message, setMessage] = useState(
    managed ? "Saved draft" : "Sample draft",
  );
  const [saving, setSaving] = useState(false);
  const latest = useRef(document);
  const [target, setTarget] = useState("");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [slotChoice, setSlotChoice] = useState<{ id: string; name: string } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [liftedId, setLiftedId] = useState("");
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

  function toggleEnabled(id: string) {
    if (managed?.readOnly) return;
    commit((draft) => {
      const info = locate(draft, id);
      if (!info) return;
      info.node.enabled = !info.node.enabled;
    });
  }

  function duplicate(id: string) {
    if (managed?.readOnly) return;
    const entry = locate(document, id);
    if (!entry) return;
    if (registry.get(entry.node.type)?.singleton) {
      setMessage(`${names[entry.node.type] ?? entry.node.type} can appear only once`);
      return;
    }
    const copy = duplicateNodeTree(entry.node);
    commit((draft) => {
      const info = locate(draft, id);
      if (!info) return;
      info.siblings.splice(info.index + 1, 0, copy);
    }, copy.id);
  }

  function removeNode(id: string) {
    if (managed?.readOnly) return;
    const entry = locate(document, id);
    if (!entry) return;
    const fallbackId =
      entry.siblings[entry.index + 1]?.id ??
      entry.siblings[entry.index - 1]?.id ??
      entry.parent?.id ??
      "";
    commit((draft) => {
      const info = locate(draft, id);
      info?.siblings.splice(info.index, 1);
    }, fallbackId);
  }

  function clearOverride(name: string, breakpoint: typeof scope) {
    if (!node) return;
    commit((draft) => {
      const current = locate(draft, node.id)?.node;
      if (!current?.responsive[breakpoint]) return;
      delete current.responsive[breakpoint]![name];
      if (Object.keys(current.responsive[breakpoint]!).length === 0) {
        delete current.responsive[breakpoint];
      }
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
          className={`layer ${row.id === selected ? "is-selected" : ""} ${!row.enabled ? "is-disabled" : ""} ${liftedId === row.id ? "is-lifted" : ""} ${target === row.id + ":before" ? "drop-before" : target === row.id + ":after" ? "drop-after" : ""}`}
          style={{ paddingLeft: 10 + depth * 14 }}
          onContextMenu={(event) => {
            event.preventDefault();
            select(row.id);
            setContextMenu({ id: row.id, x: event.clientX, y: event.clientY });
          }}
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
          <button
            type="button"
            className="grip"
            draggable={!managed?.readOnly}
            aria-label={`Reorder ${row.label || names[row.type] || row.type}`}
            title="Drag or press Space to reorder with arrows"
            onKeyDown={(event) => {
              if (managed?.readOnly) return;
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                setLiftedId((current) => (current === row.id ? "" : row.id));
              } else if (liftedId === row.id && event.key === "ArrowUp") {
                event.preventDefault();
                reorder(row.id, -1);
              } else if (liftedId === row.id && event.key === "ArrowDown") {
                event.preventDefault();
                reorder(row.id, 1);
              } else if (event.key === "Escape" && liftedId) {
                event.preventDefault();
                setLiftedId("");
              }
            }}
            onDragStart={(event) => {
              dragSource.current = row.id;
              event.dataTransfer.setData("application/x-commerce-node", row.id);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => { dragSource.current = ""; setTarget(""); }}
          >
            ⠿
          </button>
          {Object.values(row.slots).some((children) => children.length) && (
            <button
              type="button"
              className="caret-btn"
              aria-label={collapsedIds[row.id] ? `Expand ${names[row.type] ?? row.type}` : `Collapse ${names[row.type] ?? row.type}`}
              aria-expanded={!collapsedIds[row.id]}
              onClick={() => toggleCollapse(row.id)}
            >
              {collapsedIds[row.id] ? "▸" : "▾"}
            </button>
          )}
          <button
            className="layer-label"
            aria-pressed={row.id === selected}
            onKeyDown={(event) => {
              const labels = Array.from(
                event.currentTarget.closest(".layers")?.querySelectorAll<HTMLButtonElement>(".layer-label") ?? [],
              );
              const idx = labels.indexOf(event.currentTarget);
              if (event.key === "ArrowDown" && idx >= 0 && idx < labels.length - 1) {
                event.preventDefault();
                labels[idx + 1]?.focus();
              } else if (event.key === "ArrowUp" && idx > 0) {
                event.preventDefault();
                labels[idx - 1]?.focus();
              } else if (event.key === "Home" && labels.length > 0) {
                event.preventDefault();
                labels[0]?.focus();
              } else if (event.key === "End" && labels.length > 0) {
                event.preventDefault();
                labels[labels.length - 1]?.focus();
              }
            }}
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
          {!managed?.readOnly && (
            <button
              type="button"
              className="tiny"
              aria-label={row.enabled ? `Hide ${names[row.type] ?? row.type}` : `Show ${names[row.type] ?? row.type}`}
              title={row.enabled ? "Hide" : "Show"}
              onClick={() => toggleEnabled(row.id)}
            >
              {row.enabled ? "◉" : "○"}
            </button>
          )}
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
        {!collapsedIds[row.id] && Object.values(row.slots).some((children) => children.length) && (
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

  useEffect(() => {
    function isEditable(el: EventTarget | null): boolean {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    }
    function onKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey;
      if (event.key === "Escape") {
        if (dragSource.current || target) {
          dragSource.current = "";
          setTarget("");
          event.preventDefault();
          return;
        }
        if (contextMenu) {
          setContextMenu(null);
          event.preventDefault();
          return;
        }
        if (liftedId) {
          setLiftedId("");
          event.preventDefault();
          return;
        }
      }
      if (managed?.readOnly) return;
      if (mod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
        return;
      }
      if (event.shiftKey && event.key === "F10" && selected) {
        event.preventDefault();
        setContextMenu({ id: selected, x: 140, y: 180 });
        return;
      }
      if (isEditable(event.target)) return;
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (mod && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      } else if (mod && event.key.toLowerCase() === "d" && selected) {
        event.preventDefault();
        duplicate(selected);
      } else if ((event.key === "Delete" || event.key === "Backspace") && selected) {
        event.preventDefault();
        removeNode(selected);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [contextMenu]);

  return (
    <div className="studio">
      <header className="toolbar">
        <div className="identity">
          <span className="mark" aria-hidden="true">
            C
          </span>
          <strong>Commerce Studio</strong>
          <span className="toolbar-separator" />
          <span className="page-pill">{managed?.title ?? "Home page"}</span>
          <span className={`save-badge ${message.includes("Unsaved") ? "is-dirty" : ""}`}>
            <span className="status-dot" />
            {message}
          </span>
        </div>
        <div className="viewport" aria-label="Preview viewport">
          {(Object.keys(widths) as Device[]).map((mode) => (
            <button
              key={mode}
              aria-pressed={device === mode}
              onClick={() => setDevice(mode)}
            >
              <span aria-hidden="true">{mode === "Desktop" ? "🖥" : mode === "Tablet" ? "▭" : "📱"}</span>
              {mode}
            </button>
          ))}
        </div>
        {!managed?.readOnly && (
          <div className="actions">
            <button
              className="icon-button"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              disabled={!history.past.length}
              onClick={undo}
            >
              ↶
            </button>
            <button
              className="icon-button"
              title="Redo (Ctrl+Shift+Z)"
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
              {preview ? "Exit preview" : "👁 Preview"}
            </button>
            <button className="primary-button" disabled={saving} onClick={save}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        )}
      </header>
      <div className={`workspace ${preview ? "preview-mode" : ""}`}>
        {!preview && (
          <nav className="tool-rail" aria-label="Editor panels">
            <button
              type="button"
              className="rail-btn"
              title="Sections & Outline"
              aria-label="Sections"
              aria-pressed={tab === "Sections"}
              onClick={() => { setTab("Sections"); setCatalogQuery(""); }}
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="14" height="4" rx="1"/><rect x="3" y="9" width="14" height="8" rx="1"/></svg>
              <span>Sections</span>
            </button>
            <button
              type="button"
              className="rail-btn"
              title="Add Blocks"
              aria-label="Blocks"
              aria-pressed={tab === "Blocks"}
              onClick={() => { setTab("Blocks"); setCatalogQuery(""); }}
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><path d="M14 11v6M11 14h6"/></svg>
              <span>Blocks</span>
            </button>
            <button
              type="button"
              className="rail-btn"
              title="Theme Settings (Colors & Typography)"
              aria-label="Theme"
              aria-pressed={tab === "Theme"}
              onClick={() => { setTab("Theme"); setCatalogQuery(""); }}
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M10 3a7 7 0 0 1 0 14V3z" fill="currentColor"/></svg>
              <span>Theme</span>
            </button>
          </nav>
        )}
        {!preview && (
          <aside className="layers" aria-label="Page structure">
            <div className="panel-title">
              <span>{tab === "Sections" ? "Sections" : tab === "Blocks" ? "Add block" : "Theme settings"}</span>
              <span className="quiet">{tab === "Sections" ? "Outline" : tab === "Theme" ? "Global" : container ? names[container.type] : ""}</span>
            </div>
            {tab === "Sections" ? (
              <div className="sections-scroll">
                <div className="tree-section">
                  <div className="tree-heading">Header</div>
                  <ul className="tree">{tree(document.regions.header)}</ul>
                </div>
                <div className="tree-section">
                  <div className="tree-heading">Template</div>
                  <ul className="tree">{tree(document.regions.body)}</ul>
                  <button
                    type="button"
                    className="add-section-inline"
                    onClick={() => setShowSectionPicker(!showSectionPicker)}
                  >
                    <span>⊕</span> {showSectionPicker ? "Close section picker" : "Add section"}
                  </button>
                </div>
                <div className="tree-section">
                  <div className="tree-heading">Footer</div>
                  <ul className="tree">{tree(document.regions.footer)}</ul>
                </div>
                {showSectionPicker && (
                  <div className="library picker-drawer">
                    <div className="tree-heading">Choose a section</div>
                    <input aria-label="Search sections" className="catalog-search" placeholder="Search sections..." value={catalogQuery} onChange={event => setCatalogQuery(event.target.value)} />
                    <div className="category-pills">
                      {["All", "Hero & Banner", "Content", "Media", "Commerce", "Forms"].map(cat => (
                        <button
                          key={cat}
                          type="button"
                          className="cat-pill"
                          aria-pressed={sectionCategory === cat}
                          onClick={() => setSectionCategory(cat)}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    {sectionPresets
                      .filter(preset => (sectionCategory === "All" || presetCategory(preset.type) === sectionCategory))
                      .filter(preset => presetLabel(preset.id, preset.type).toLowerCase().includes(catalogQuery.trim().toLowerCase()))
                      .map(preset => (
                        <button key={preset.id} disabled={Boolean(registry.get(preset.type)?.singleton && document.regions[preset.region].some(item => item.type === preset.type))} aria-label={`Add ${presetLabel(preset.id, preset.type)} section`} onClick={() => { addSection(preset.id); setShowSectionPicker(false); }}>
                          <span>▧</span>{presetLabel(preset.id, preset.type)}<span>+</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            ) : tab === "Blocks" ? (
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
            ) : (
              <div className="theme-panel">
                <div className="tree-heading">Theme presets</div>
                <div className="theme-presets">
                  {themePresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="theme-preset-btn"
                      onClick={() => updateThemeTokens(structuredClone(preset.tokens), `theme:preset:${preset.id}`)}
                    >
                      <span className="theme-swatches" aria-hidden="true">
                        <span style={{ background: preset.tokens.schemes.base!.surface }} />
                        <span style={{ background: preset.tokens.schemes.base!.text }} />
                        <span style={{ background: preset.tokens.schemes.base!.accent }} />
                      </span>
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="tree-heading">Colors</div>
                <div className="theme-fields">
                  {([
                    ["surface", "Background"],
                    ["text", "Text"],
                    ["muted", "Muted text"],
                    ["border", "Border"],
                    ["accent", "Accent"],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="color-row">
                      <span>{label}</span>
                      <span className="color-inputs">
                        <input
                          type="color"
                          aria-label={`${label} color`}
                          value={baseScheme[key]}
                          onChange={(event) => updateThemeColor(key, event.target.value)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                        <code>{baseScheme[key]}</code>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="tree-heading">Typography</div>
                <div className="theme-fields">
                  <label>
                    Heading font
                    <select
                      value={activeTheme.tokens.headingFont}
                      onChange={(event) => updateThemeTokens({ headingFont: event.target.value }, "theme:headingFont")}
                    >
                      <option value="serif">Classic Serif</option>
                      <option value="editorial">Editorial Serif</option>
                      <option value="sans">System Sans</option>
                      <option value="geometric">Geometric Sans</option>
                      <option value="mono">Monospace</option>
                    </select>
                  </label>
                  <label>
                    Body font
                    <select
                      value={activeTheme.tokens.bodyFont}
                      onChange={(event) => updateThemeTokens({ bodyFont: event.target.value }, "theme:bodyFont")}
                    >
                      <option value="sans">System Sans</option>
                      <option value="geometric">Geometric Sans</option>
                      <option value="editorial">Editorial Serif</option>
                      <option value="serif">Classic Serif</option>
                      <option value="mono">Monospace</option>
                    </select>
                  </label>
                </div>
                <div className="tree-heading">Inverse colors</div>
                <div className="theme-fields">
                  {([
                    ["surface", "Inverse background"],
                    ["text", "Inverse text"],
                    ["muted", "Inverse muted"],
                    ["border", "Inverse border"],
                    ["accent", "Inverse accent"],
                  ] as const).map(([key, label]) => (
                    <label key={`inv-${key}`} className="color-row">
                      <span>{label}</span>
                      <span className="color-inputs">
                        <input
                          type="color"
                          aria-label={`${label} color`}
                          value={inverseScheme[key]}
                          onChange={(event) => updateThemeColor(key, event.target.value, "inverse")}
                          onBlur={() => { lastField.current = ""; }}
                        />
                        <code>{inverseScheme[key]}</code>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="tree-heading">Layout</div>
                <div className="theme-fields">
                  <label>
                    Max content width{" "}
                    <span className="setting-value">{activeTheme.tokens.maxContentWidth} px</span>
                    <input
                      type="range"
                      min="640"
                      max="1600"
                      step="40"
                      value={activeTheme.tokens.maxContentWidth}
                      onChange={(event) => updateThemeTokens({ maxContentWidth: Number(event.target.value) }, "theme:maxWidth")}
                      onBlur={() => { lastField.current = ""; }}
                    />
                  </label>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => updateThemeTokens(structuredClone(defaultTheme.tokens), "theme:reset")}
                  >
                    Reset theme to default
                  </button>
                </div>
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
                <div className="inspector-header-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    aria-pressed={!node.enabled}
                    onClick={() => toggleEnabled(node.id)}
                  >
                    {node.enabled ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={Boolean(registry.get(node.type)?.singleton)}
                    onClick={() => duplicate(node.id)}
                  >
                    Duplicate
                  </button>
                </div>
                <label>
                  Layer label
                  <input
                    value={node.label ?? ""}
                    maxLength={250}
                    placeholder={names[node.type] ?? node.type}
                    onBlur={() => {
                      lastField.current = "";
                    }}
                    onChange={(event) => {
                      const next = event.target.value;
                      commit(
                        (draft) => {
                          const current = locate(draft, node.id)?.node;
                          if (!current) return;
                          if (next) current.label = next;
                          else delete current.label;
                        },
                        undefined,
                        node.id + ":label",
                      );
                    }}
                  />
                </label>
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
                {node.type === "paragraph" && (
                  <label>
                    {device} alignment
                    <select
                      value={String(responsiveSettings.alignment ?? "start")}
                      onChange={(event) =>
                        update("alignment", event.target.value, scope)
                      }
                    >
                      <option value="start">Start</option>
                      <option value="center">Center</option>
                      <option value="end">End</option>
                    </select>
                  </label>
                )}
                {node.type === "faq" && (
                  <>
                    {textField("heading", "Section heading")}
                    <button
                      type="button"
                      className="secondary-button add-child"
                      onClick={() => {
                        const child = block("accordion");
                        commit((draft) => {
                          locate(draft, node.id)?.node.slots.entries?.push(child);
                        }, child.id);
                      }}
                    >
                      + Add question
                    </button>
                  </>
                )}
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
                    <label>
                      Scroll speed
                      <span className="setting-value">{Number(node.settings.rate ?? 30)}s</span>
                      <input type="range" min="10" max="60" value={Number(node.settings.rate ?? 30)} onChange={event => update("rate", Number(event.target.value))} />
                    </label>
                    <label><input type="checkbox" checked={Boolean(node.settings.pause ?? true)} onChange={event => update("pause", event.target.checked)} />{" "}Pause when hovered</label>
                  </>
                )}
                {node.type === "tabs" && (
                  <>
                    <p className="quiet">Add or reorder Tab panel blocks in the panels slot.</p>
                    <button
                      type="button"
                      className="secondary-button add-child"
                      onClick={() => {
                        const child = block("tab-panel");
                        commit((draft) => {
                          locate(draft, node.id)?.node.slots.panels?.push(child);
                        }, child.id);
                      }}
                    >
                      + Add tab
                    </button>
                  </>
                )}
                {node.type === "tab-panel" && textField("title", "Tab title")}
                {["product-grid","product-carousel","featured-product","collection-grid","collection-carousel","collection-banner"].includes(node.type) && (
                  <p className="quiet">Fixture catalog preview. Live catalog source selection requires a connected commerce provider.</p>
                )}
                {node.type === "product-grid" && (
                  <>
                    <label>
                      Products to show
                      <span className="setting-value">{Number(node.settings.limit ?? 8)}</span>
                      <input type="range" min="1" max="24" value={Number(node.settings.limit ?? 8)} onChange={event => update("limit", Number(event.target.value))} />
                    </label>
                    <label>
                      {device} columns
                      <select value={String(responsiveSettings.columns ?? 3)} onChange={event => update("columns", Number(event.target.value), scope)}>
                        {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
                    <label>
                      Sort order
                      <select value={String(node.settings.sort ?? "manual")} onChange={event => update("sort", event.target.value)}>
                        <option value="manual">Manual</option>
                        <option value="created">Newest</option>
                        <option value="sales">Bestsellers</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "product-carousel" && (
                  <>
                    <label>
                      Products to show
                      <span className="setting-value">{Number(node.settings.limit ?? 8)}</span>
                      <input type="range" min="1" max="24" value={Number(node.settings.limit ?? 8)} onChange={event => update("limit", Number(event.target.value))} />
                    </label>
                    <label>
                      {device} visible cards
                      <select value={String(responsiveSettings.visible ?? 3)} onChange={event => update("visible", Number(event.target.value), scope)}>
                        {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {node.type === "featured-product" && (
                  <label>
                    Media position
                    <select value={String(node.settings.mediaSide ?? "start")} onChange={event => update("mediaSide", event.target.value)}>
                      <option value="start">Start</option>
                      <option value="end">End</option>
                    </select>
                  </label>
                )}
                {node.type === "collection-grid" && (
                  <label>
                    {device} columns
                    <select value={String(responsiveSettings.columns ?? 3)} onChange={event => update("columns", Number(event.target.value), scope)}>
                      {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                )}
                {node.type === "collection-carousel" && (
                  <label>
                    {device} visible cards
                    <select value={String(responsiveSettings.visible ?? 3)} onChange={event => update("visible", Number(event.target.value), scope)}>
                      {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                )}
                {(node.type === "product-image" || node.type === "collection-image") && (
                  <>
                    <label>
                      Aspect ratio
                      <select value={String(node.settings.ratio ?? (node.type === "product-image" ? "1:1" : "4:3"))} onChange={event => update("ratio", event.target.value)}>
                        <option value="auto">Natural</option>
                        <option value="1:1">1:1 (Square)</option>
                        <option value="4:3">4:3</option>
                      </select>
                    </label>
                    <label>
                      Image fit
                      <select value={String(node.settings.fit ?? (node.type === "product-image" ? "contain" : "cover"))} onChange={event => update("fit", event.target.value)}>
                        <option value="cover">Cover</option>
                        <option value="contain">Contain</option>
                      </select>
                    </label>
                  </>
                )}
                {["product-title","collection-title"].includes(node.type) && (
                  <>
                    <label>Heading level<select value={Number(node.settings.level??2)} onChange={event=>update("level",Number(event.target.value))}>{[1,2,3,4,5,6].map(level=><option key={level} value={level}>H{level}</option>)}</select></label>
                    <label>
                      <input type="checkbox" checked={Boolean(node.type === "product-title" ? node.settings.linkToProduct ?? true : node.settings.linkToCollection ?? true)} onChange={event => update(node.type === "product-title" ? "linkToProduct" : "linkToCollection", event.target.checked)} />{" "}
                      Link to {node.type === "product-title" ? "product" : "collection"}
                    </label>
                  </>
                )}
                {node.type==="product-price" && <label><input type="checkbox" checked={Boolean(node.settings.showCompareAt)} onChange={event=>update("showCompareAt",event.target.checked)} /> Show comparison price</label>}
                {node.type === "product-rating" && (
                  <label><input type="checkbox" checked={Boolean(node.settings.showCount ?? true)} onChange={event => update("showCount", event.target.checked)} />{" "}Show review count</label>
                )}
                {(node.type === "product-sku" || node.type === "vendor") && textField("prefix", "Label prefix")}
                {node.type === "stock-status" && (
                  <>
                    {textField("availableText", "In-stock label")}
                    {textField("unavailableText", "Out-of-stock label")}
                  </>
                )}
                {node.type === "discount" && (
                  <label>
                    Display format
                    <select value={String(node.settings.mode ?? "percent")} onChange={event => update("mode", event.target.value)}>
                      <option value="percent">Percentage off</option>
                      <option value="amount">Amount off</option>
                    </select>
                  </label>
                )}
                {node.type === "variant-picker" && (
                  <>
                    <label>
                      Selector style
                      <select value={String(node.settings.display ?? "select")} onChange={event => update("display", event.target.value)}>
                        <option value="select">Dropdown</option>
                        <option value="buttons">Buttons</option>
                      </select>
                    </label>
                    <label><input type="checkbox" checked={Boolean(node.settings.showUnavailable ?? true)} onChange={event => update("showUnavailable", event.target.checked)} />{" "}Show unavailable options</label>
                  </>
                )}
                {node.type === "quantity" && (
                  <>
                    <label>Minimum<input type="number" min="1" max="99" value={Number(node.settings.minimum ?? 1)} onChange={event => update("minimum", Math.max(1, Math.min(99, Number(event.target.value) || 1)))} /></label>
                    <label>Maximum<input type="number" min="1" max="99" value={Number(node.settings.maximum ?? 10)} onChange={event => update("maximum", Math.max(1, Math.min(99, Number(event.target.value) || 10)))} /></label>
                    <label>Step<input type="number" min="1" max="99" value={Number(node.settings.step ?? 1)} onChange={event => update("step", Math.max(1, Math.min(99, Number(event.target.value) || 1)))} /></label>
                  </>
                )}
                {node.type === "add-to-cart" && (
                  <>
                    {textField("label", "Button label")}
                    <label>Default quantity<input type="number" min="1" max="99" value={Number(node.settings.quantity ?? 1)} onChange={event => update("quantity", Math.max(1, Math.min(99, Number(event.target.value) || 1)))} /></label>
                  </>
                )}
                {node.type === "collection-link" && textField("label", "Label")}
                {["product-description","collection-description"].includes(node.type) && <label>Maximum characters (0 = full)<input type="number" min="0" max="500" value={Number(node.settings.truncate??0)} onChange={event=>update("truncate",Math.max(0, Math.min(500, Number(event.target.value) || 0)))}/></label>}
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
                  <>
                    <label><input type="checkbox" checked={Boolean(node.settings.loop)} onChange={event => update("loop", event.target.checked)} />{" "}Wrap navigation from last to first slide</label>
                    <button
                      type="button"
                      className="secondary-button add-child"
                      onClick={() => {
                        const child = block("group");
                        child.slots.children = [block("heading"), block("paragraph"), block("button")];
                        commit((draft) => {
                          locate(draft, node.id)?.node.slots.slides?.push(child);
                        }, child.id);
                      }}
                    >
                      + Add slide
                    </button>
                  </>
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
                    <label>{device} gap<span className="setting-value">{Number(responsiveSettings.gap ?? 8)} px</span><input type="range" min="0" max="96" value={Number(responsiveSettings.gap ?? 8)} onChange={event => update("gap", Number(event.target.value), scope)} /></label>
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
                    <label>{device} icon size<span className="setting-value">{Number(responsiveSettings.size ?? 24)} px</span><input type="range" min="16" max="48" value={Number(responsiveSettings.size ?? 24)} onChange={event => update("size", Number(event.target.value), scope)} /></label>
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
                  <>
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
                    <label>
                      Visual scale
                      <select
                        value={String(node.settings.scale ?? "heading")}
                        onChange={(event) =>
                          update("scale", event.target.value)
                        }
                      >
                        <option value="heading">Heading</option>
                        <option value="body">Body</option>
                        <option value="label">Label</option>
                      </select>
                    </label>
                  </>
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
                    {(node.type === "button" || node.type === "link") && (
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(node.settings.newTab)}
                          onChange={(event) =>
                            update("newTab", event.target.checked)
                          }
                        />{" "}
                        Open in new tab
                      </label>
                    )}
                  </>
                )}
                {node.type === "image" && (
                  <>
                    <label>
                      Image source
                      <select
                        value={node.settings.asset === sampleAsset ? "sample" : "none"}
                        onChange={(event) =>
                          update("asset", event.target.value === "sample" ? sampleAsset : null)
                        }
                      >
                        <option value="none">No image</option>
                        <option value="sample">Bundled sample image</option>
                      </select>
                    </label>
                    <label>
                      Mobile image override
                      <select
                        value={node.settings.mobileAsset === sampleAsset ? "sample" : "inherit"}
                        onChange={(event) =>
                          update("mobileAsset", event.target.value === "sample" ? sampleAsset : null)
                        }
                      >
                        <option value="inherit">Same as desktop</option>
                        <option value="sample">Bundled sample image</option>
                      </select>
                    </label>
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
                  node.type === "parallax-hero" ||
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
                    <label className="color-row">
                      <span>Overlay color</span>
                      <span className="color-inputs">
                        <input
                          type="color"
                          aria-label="Overlay color"
                          value={typeof node.settings.overlayColor === "string" ? node.settings.overlayColor : "#101b19"}
                          onChange={(event) => update("overlayColor", event.target.value)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                        {node.settings.overlayColor ? (
                          <button type="button" className="reset-override" onClick={() => update("overlayColor", null)}>Reset</button>
                        ) : (
                          <code>Default</code>
                        )}
                      </span>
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
                    {(node.type === "hero" || node.type === "parallax-hero") && (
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
                {node.type === "video" && (
                  <>
                    {textField("label", "Video label")}
                    <label>
                      Playback
                      <select value={String(node.settings.playback ?? "controls")} onChange={event => update("playback", event.target.value)}>
                        <option value="controls">Player controls</option>
                        <option value="muted-loop">Muted autoplay loop</option>
                      </select>
                    </label>
                    <ButtonDestination key={node.id + String(node.settings.asset)} label="Video HTTPS URL" value={typeof node.settings.asset === "string" ? node.settings.asset : ""} onApply={value => update("asset", value || null)} />
                  </>
                )}
                {node.type === "video-section" && (
                  <>
                    {textField("heading", "Section heading")}
                    <label>
                      Aspect ratio
                      <select value={String(node.settings.aspect ?? "16:9")} onChange={event => update("aspect", event.target.value)}>
                        <option value="16:9">16:9</option>
                        <option value="4:3">4:3</option>
                        <option value="1:1">1:1</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "form" && (
                  <>
                    <label>
                      Form action
                      <select value={String(node.settings.action ?? "contact")} onChange={event => update("action", event.target.value)}>
                        <option value="contact">Contact</option>
                        <option value="newsletter">Newsletter</option>
                      </select>
                    </label>
                    {textField("submitLabel", "Submit button label")}
                    {textField("successText", "Success message")}
                    <button
                      type="button"
                      className="secondary-button add-child"
                      onClick={() => {
                        const child = block("input");
                        commit((draft) => {
                          locate(draft, node.id)?.node.slots.fields?.push(child);
                        }, child.id);
                      }}
                    >
                      + Add form field
                    </button>
                  </>
                )}
                {node.type === "input" && (
                  <>
                    <label>
                      Field type
                      <select value={String(node.settings.kind ?? "text")} onChange={event => update("kind", event.target.value)}>
                        <option value="text">Text</option>
                        <option value="email">Email</option>
                        <option value="tel">Phone</option>
                        <option value="textarea">Text area</option>
                        <option value="select">Dropdown</option>
                        <option value="checkbox">Checkbox</option>
                      </select>
                    </label>
                    {textField("label", "Field label")}
                    {textField("key", "Field key")}
                    {textField("placeholder", "Placeholder")}
                    <label><input type="checkbox" checked={Boolean(node.settings.required)} onChange={event => update("required", event.target.checked)} />{" "}Required</label>
                    {node.settings.kind === "select" && (
                      <RecordFields
                        key={node.id + JSON.stringify(node.settings.choices)}
                        label="Dropdown options"
                        fields={["value", "label"]}
                        value={node.settings.choices}
                        limit={30}
                        onApply={value => update("choices", value)}
                      />
                    )}
                  </>
                )}
                {node.type === "newsletter" && textField("title", "Newsletter heading")}
                {node.type === "share-button" && textField("label", "Button label")}
                {node.type === "embed" && (
                  <>
                    {textField("label", "Embed label")}
                    <label>
                      Aspect ratio
                      <select value={String(node.settings.ratio ?? "16:9")} onChange={event => update("ratio", event.target.value)}>
                        <option value="16:9">16:9</option>
                        <option value="4:3">4:3</option>
                        <option value="1:1">1:1</option>
                      </select>
                    </label>
                  </>
                )}
                {node.type === "before-after" && (
                  <>
                    {textField("label", "Comparison label")}
                    <label>
                      Initial split <span className="setting-value">{Number(node.settings.start ?? 50)}%</span>
                      <input type="range" min="0" max="100" value={Number(node.settings.start ?? 50)} onChange={event => update("start", Number(event.target.value))} />
                    </label>
                  </>
                )}
                {node.type === "map" && (
                  <>
                    {textField("label", "Location heading")}
                    {textField("address", "Store address", true)}
                  </>
                )}
                {node.type === "blog-posts" && (
                  <>
                    {textField("heading", "Section heading")}
                    <label>
                      {device} columns
                      <select value={String(responsiveSettings.columns ?? 3)} onChange={event => update("columns", Number(event.target.value), scope)}>
                        {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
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
                    {device} width
                    <select
                      value={String(responsiveSettings.width ?? "contained")}
                      onChange={(event) => update("width", event.target.value, scope)}
                    >
                      <option value="contained">Contained</option>
                      <option value="full">Full width</option>
                    </select>
                  </label>
                )}
                {(containerBlock || node.type === "custom-layout") && (
                  <>
                    <label>
                      {device} gap
                      <span className="setting-value">{Number(responsiveSettings.gap ?? 16)} px</span>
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
                    <label>
                      {device} justify
                      <select
                        value={String(responsiveSettings.distribution ?? "start")}
                        onChange={(event) => update("distribution", event.target.value, scope)}
                      >
                        <option value="start">Start</option>
                        <option value="center">Center</option>
                        <option value="end">End</option>
                        <option value="space-between">Space between</option>
                      </select>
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
                {(node.type === "hero" || node.type === "parallax-hero" || containerBlock || node.type === "custom-layout") && (
                  <label>
                    {device} alignment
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
                    <span className="setting-value">{Number(responsiveSettings.space ?? 16)} px</span>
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
                      <span className="setting-value">{Number(node.settings.thickness ?? 1)} px</span>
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
                    <label>
                      Placement{" "}
                      <select
                        value={String(node.settings.placement ?? "flow")}
                        onChange={(event) => update("placement", event.target.value)}
                      >
                        <option value="flow">Inline flow</option>
                        <option value="corner">Anchor to container corner</option>
                      </select>
                    </label>
                    {node.settings.placement === "corner" && (
                      <>
                        <label>
                          Horizontal corner
                          <select
                            value={String(node.settings.cornerInline ?? "end")}
                            onChange={(event) => update("cornerInline", event.target.value)}
                          >
                            <option value="start">Start</option>
                            <option value="end">End</option>
                          </select>
                        </label>
                        <label>
                          Vertical corner
                          <select
                            value={String(node.settings.cornerBlock ?? "start")}
                            onChange={(event) => update("cornerBlock", event.target.value)}
                          >
                            <option value="start">Top</option>
                            <option value="end">Bottom</option>
                          </select>
                        </label>
                      </>
                    )}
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
                      <span className="setting-value">{Number(responsiveSettings.size ?? 24)} px</span>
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
                {Object.keys(node.responsive[scope] ?? {}).length > 0 && (
                  <div className="responsive-overrides">
                    <span className="quiet">{device} overrides active</span>
                    {Object.keys(node.responsive[scope] ?? {}).map((key) => (
                      <button
                        key={key}
                        type="button"
                        className="reset-override"
                        onClick={() => clearOverride(key, scope)}
                      >
                        Reset {key}
                      </button>
                    ))}
                  </div>
                )}
                <details className="style-group" open>
                  <summary>Sizing &amp; Responsive ({device})</summary>
                  <div className="style-group-body">
                    <label>
                      <input
                        type="checkbox"
                        checked={responsiveSettings.visible !== false}
                        onChange={(event) => update("visible", event.target.checked, scope)}
                      />{" "}
                      Visible on {device}
                    </label>
                    <label>
                      {device} width mode
                      <select
                        value={String(responsiveSettings.widthMode ?? "fit")}
                        onChange={(event) => update("widthMode", event.target.value, scope)}
                      >
                        <option value="fit">Fit content</option>
                        <option value="fill">Fill container (100%)</option>
                        <option value="fixed">Fixed px</option>
                      </select>
                    </label>
                    {responsiveSettings.widthMode === "fixed" && (
                      <label>
                        {device} fixed width{" "}
                        <span className="setting-value">{Number(responsiveSettings.fixedWidth ?? 320)} px</span>
                        <input
                          type="range"
                          min="80"
                          max="1600"
                          step="10"
                          value={Number(responsiveSettings.fixedWidth ?? 320)}
                          onChange={(event) => update("fixedWidth", Number(event.target.value), scope)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                      </label>
                    )}
                    <label>
                      {device} self alignment
                      <select
                        value={String(responsiveSettings.selfAlign ?? "auto")}
                        onChange={(event) => update("selfAlign", event.target.value, scope)}
                      >
                        <option value="auto">Auto</option>
                        <option value="start">Start</option>
                        <option value="center">Center</option>
                        <option value="end">End</option>
                        <option value="stretch">Stretch</option>
                      </select>
                    </label>
                  </div>
                </details>
                <details className="style-group" open>
                  <summary>Colors</summary>
                  <div className="style-group-body">
                    <label>
                      Color scheme
                      <select
                        value={String(node.settings.scheme ?? "inherit")}
                        onChange={(event) => update("scheme", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="base">Base</option>
                        <option value="inverse">Inverse</option>
                        <option value="accent">Accent</option>
                      </select>
                    </label>
                    <label className="color-row">
                      <span>Background color</span>
                      <span className="color-inputs">
                        <input
                          type="color"
                          aria-label="Background color"
                          value={typeof node.settings.surfaceColor === "string" ? node.settings.surfaceColor : baseScheme.surface}
                          onChange={(event) => update("surfaceColor", event.target.value)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                        {node.settings.surfaceColor ? (
                          <button type="button" className="reset-override" onClick={() => update("surfaceColor", null)}>Reset</button>
                        ) : (
                          <code>Inherit</code>
                        )}
                      </span>
                    </label>
                    <label className="color-row">
                      <span>Text color</span>
                      <span className="color-inputs">
                        <input
                          type="color"
                          aria-label="Text color"
                          value={typeof node.settings.textColor === "string" ? node.settings.textColor : baseScheme.text}
                          onChange={(event) => update("textColor", event.target.value)}
                          onBlur={() => { lastField.current = ""; }}
                        />
                        {node.settings.textColor ? (
                          <button type="button" className="reset-override" onClick={() => update("textColor", null)}>Reset</button>
                        ) : (
                          <code>Inherit</code>
                        )}
                      </span>
                    </label>
                    <label>
                      Text tone
                      <select
                        value={String(node.settings.textTone ?? "inherit")}
                        onChange={(event) => update("textTone", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="default">Default</option>
                        <option value="muted">Muted</option>
                        <option value="accent">Accent</option>
                      </select>
                    </label>
                  </div>
                </details>
                <details className="style-group" open>
                  <summary>Typography &amp; Shape</summary>
                  <div className="style-group-body">
                    <label>
                      Typography role
                      <select
                        value={String(node.settings.typographyRole ?? "inherit")}
                        onChange={(event) => update("typographyRole", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="body">Body font</option>
                        <option value="heading">Heading font</option>
                        <option value="label">Label (uppercase)</option>
                      </select>
                    </label>
                    <label>
                      Text alignment
                      <select
                        value={String(node.settings.textAlign ?? "inherit")}
                        onChange={(event) => update("textAlign", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="start">Start</option>
                        <option value="center">Center</option>
                        <option value="end">End</option>
                      </select>
                    </label>
                    <label>
                      {device} font size{" "}
                      <span className="setting-value">
                        {typeof responsiveSettings.fontSize === "number" ? `${responsiveSettings.fontSize} px` : "Auto"}
                      </span>
                      <input
                        type="range"
                        min="12"
                        max="96"
                        value={Number(responsiveSettings.fontSize ?? 16)}
                        onChange={(event) => update("fontSize", Number(event.target.value), scope)}
                        onBlur={() => { lastField.current = ""; }}
                      />
                    </label>
                    <label>
                      Font weight
                      <select
                        value={String(node.settings.fontWeight ?? "inherit")}
                        onChange={(event) => update("fontWeight", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="normal">Regular (400)</option>
                        <option value="medium">Medium (500)</option>
                        <option value="semibold">Semibold (600)</option>
                        <option value="bold">Bold (700)</option>
                      </select>
                    </label>
                    <label>
                      {device} padding{" "}
                      <span className="setting-value">
                        {typeof responsiveSettings.padding === "number" ? `${responsiveSettings.padding} px` : "Auto"}
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="64"
                        step="4"
                        value={Number(responsiveSettings.padding ?? 0)}
                        onChange={(event) => update("padding", Number(event.target.value), scope)}
                        onBlur={() => { lastField.current = ""; }}
                      />
                    </label>
                    <label>
                      Corner radius
                      <select
                        value={String(node.settings.radius ?? "inherit")}
                        onChange={(event) => update("radius", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="none">None (0)</option>
                        <option value="sm">Small (4 px)</option>
                        <option value="md">Medium (8 px)</option>
                        <option value="lg">Large (16 px)</option>
                        <option value="pill">Pill</option>
                      </select>
                    </label>
                    <label>
                      Shadow
                      <select
                        value={String(node.settings.shadow ?? "inherit")}
                        onChange={(event) => update("shadow", event.target.value)}
                      >
                        <option value="inherit">Inherit</option>
                        <option value="none">None</option>
                        <option value="sm">Subtle</option>
                        <option value="md">Elevated</option>
                      </select>
                    </label>
                    <label>
                      Border
                      <select
                        value={String(node.settings.borderStyle ?? "none")}
                        onChange={(event) => update("borderStyle", event.target.value)}
                      >
                        <option value="none">None</option>
                        <option value="solid">Solid</option>
                      </select>
                    </label>
                    {node.settings.borderStyle === "solid" && (
                      <>
                        <label>
                          Border width{" "}
                          <span className="setting-value">{Number(node.settings.borderWidth ?? 1)} px</span>
                          <input
                            type="range"
                            min="1"
                            max="4"
                            value={Number(node.settings.borderWidth ?? 1)}
                            onChange={(event) => update("borderWidth", Number(event.target.value))}
                          />
                        </label>
                        <label className="color-row">
                          <span>Border color</span>
                          <span className="color-inputs">
                            <input
                              type="color"
                              aria-label="Border color"
                              value={typeof node.settings.borderColor === "string" ? node.settings.borderColor : baseScheme.border}
                              onChange={(event) => update("borderColor", event.target.value)}
                              onBlur={() => { lastField.current = ""; }}
                            />
                            {node.settings.borderColor ? (
                              <button type="button" className="reset-override" onClick={() => update("borderColor", null)}>Reset</button>
                            ) : (
                              <code>Theme</code>
                            )}
                          </span>
                        </label>
                      </>
                    )}
                  </div>
                </details>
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
                  onClick={() => removeNode(node.id)}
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
      {contextMenu && !managed?.readOnly && (() => {
        const targetEntry = locate(document, contextMenu.id);
        if (!targetEntry) return null;
        const targetNode = targetEntry.node;
        const isSingleton = Boolean(registry.get(targetNode.type)?.singleton);
        return (
          <div
            role="menu"
            className="context-menu"
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(event) => event.stopPropagation()}
          >
            <button role="menuitem" onClick={() => { toggleEnabled(targetNode.id); setContextMenu(null); }}>
              {targetNode.enabled ? "Hide" : "Show"}
            </button>
            <button role="menuitem" disabled={isSingleton} onClick={() => { duplicate(targetNode.id); setContextMenu(null); }}>
              Duplicate
            </button>
            <button role="menuitem" disabled={targetEntry.index === 0} onClick={() => { reorder(targetNode.id, -1); setContextMenu(null); }}>
              Move up
            </button>
            <button role="menuitem" disabled={targetEntry.index >= targetEntry.siblings.length - 1} onClick={() => { reorder(targetNode.id, 1); setContextMenu(null); }}>
              Move down
            </button>
            <button role="menuitem" className="delete-item" onClick={() => { removeNode(targetNode.id); setContextMenu(null); }}>
              Remove
            </button>
          </div>
        );
      })()}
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
