import { instantiatePreset } from "@commerce-studio/registry";
import type { Document, Node } from "@commerce-studio/schema";

export const sampleImage =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=82";
export const sampleAsset = "6d2822a9-2c12-4c55-9465-d7889f6bc989";

export function createSample(makeId = () => crypto.randomUUID()): Document {
  const hero = instantiatePreset("hero-centered", 1, makeId);
  delete hero.responsive.mobile;
  hero.settings = {
    ...hero.settings,
    minHeight: 460,
    alignment: "start",
    overlayOpacity: 35,
    background: { kind: "image", asset: sampleAsset },
  };
  const group = hero.slots.foreground?.[0];
  if (!group) throw Error("Hero preset requires a foreground group");
  group.settings.alignment = "start";
  const heading = group.slots.children?.[0];
  const button = group.slots.children?.[1];
  if (!heading || !button)
    throw Error("Hero group requires a heading and button");
  heading.settings = {
    ...heading.settings,
    level: 1,
    text: "Made for the\nlong way home.",
  };
  button.settings = { ...button.settings, label: "Explore the collection" };
  group.slots.children?.splice(1, 0, {
    id: makeId(),
    type: "paragraph",
    schemaVersion: 1,
    enabled: true,
    settings: { text: "Considered gear for days spent outside." },
    responsive: {},
    bindings: {},
    slots: {},
  });
  return {
    schemaVersion: 1,
    regions: { header: [], body: [hero], footer: [] },
  };
}

function escape(value: unknown): string {
  return typeof value === "string"
    ? value.replace(
        /[&<>"']/g,
        (character) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[character] ?? character,
      )
    : "";
}

function safeLink(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (["https:", "mailto:", "tel:"].includes(url.protocol)) return url.href;
  } catch {
    return;
  }
}

type Options = { selected?: string; editor?: boolean; title?: string };
const viewportScopes = ["mobile", "tablet", "desktop"] as const;

function renderNode(node: Node, options: Options): string {
  if (!node.enabled) return "";
  const styleSections = viewportScopes.map((scope) => ({
    ...node.settings,
    ...node.responsive.mobile,
    ...(scope !== "mobile" && node.responsive.tablet),
    ...(scope === "desktop" && node.responsive.desktop),
  }));
  const styles = styleSections
    .flatMap((settings, i) => {
      const alignment =
        settings.alignment === "center"
          ? "center"
          : settings.alignment === "end"
            ? "end"
            : settings.alignment === "stretch"
              ? "stretch"
              : "start";
      const flow =
        settings.flow === "row"
          ? "row"
          : settings.flow === "grid"
            ? "grid"
            : "column";
      const height =
        typeof settings.minHeight === "number"
          ? Math.min(900, Math.max(160, settings.minHeight))
          : 360;
      const gap =
        typeof settings.gap === "number"
          ? Math.min(96, Math.max(0, settings.gap))
          : 16;
      return [
        `--a${i}:${alignment}`,
        `--h${i}:${height}px`,
        `--g${i}:${gap}px`,
        `--f${i}:${flow === "grid" ? "row" : flow}`,
        `--d${i}:${flow === "grid" ? "grid" : "flex"}`,
      ];
    })
    .join(";");
  const attributes = `data-node="${escape(node.id)}" style="${styles}"${options.editor && options.selected === node.id ? ' data-selected="true"' : ""}`;
  const children = Object.values(node.slots)
    .flat()
    .map((child) => renderNode(child, options))
    .join("");
  const settings = node.settings;
  switch (node.type) {
    case "hero": {
      const background = settings.background;
      const hasImage =
        typeof background === "object" &&
        background !== null &&
        !Array.isArray(background) &&
        background.asset === sampleAsset;
      const image = hasImage
        ? `<img class="hero-image" src="${escape(sampleImage)}" alt="" fetchpriority="high">`
        : "";
      const opacity =
        typeof settings.overlayOpacity === "number"
          ? Math.min(80, Math.max(0, settings.overlayOpacity)) / 100
          : 0;
      return `<section class="hero" ${attributes}>${image}<div class="overlay" style="opacity:${opacity}"></div><div class="hero-content">${children}</div></section>`;
    }
    case "custom-layout":
      return `<section class="custom ${settings.width === "full" ? "" : "contained"}" ${attributes}>${children || (options.editor ? "<span>Empty layout</span>" : "")}</section>`;
    case "group":
      return `<div class="group" ${attributes}>${children || (options.editor ? "<span>Empty group</span>" : "")}</div>`;
    case "heading": {
      const level =
        typeof settings.level === "number" &&
        Number.isInteger(settings.level) &&
        settings.level >= 1 &&
        settings.level <= 6
          ? settings.level
          : 2;
      return `<h${level} ${attributes}>${escape(settings.text)}</h${level}>`;
    }
    case "paragraph":
      return `<p ${attributes}>${escape(settings.text)}</p>`;
    case "button": {
      const url = safeLink(settings.href);
      const variant =
        settings.style === "secondary" || settings.style === "text"
          ? settings.style
          : "primary";
      return url && !options.editor
        ? `<a class="cta ${variant}" ${attributes} href="${escape(url)}"${settings.newTab ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escape(settings.label)}</a>`
        : `<span class="cta ${variant}" ${attributes}>${escape(settings.label)}</span>`;
    }
    case "image":
      return settings.asset === sampleAsset
        ? `<img class="image" ${attributes} src="${escape(sampleImage)}" alt="${settings.decorative ? "" : escape(settings.alt)}">`
        : options.editor
          ? `<div class="empty-image" ${attributes}>Choose an image</div>`
          : "";
  }
  return "";
}

const css = `
*{box-sizing:border-box}body{margin:0;background:#f7f6f2;color:#1c2924;font:15px/1.5 Arial,sans-serif}a{color:inherit}
.top{height:68px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 clamp(18px,5vw,65px);background:#faf9f5}
.brand{font-weight:750;font-size:16px;letter-spacing:.14em;text-transform:uppercase}.top span:last-child{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#536158}
.hero{position:relative;isolation:isolate;display:grid;align-items:center;min-height:var(--height);padding:clamp(24px,6vw,86px);background:#263e35;color:#fff;overflow:hidden}
.hero-image,.overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
.overlay{background:#101b19}.hero-content{position:relative;display:flex;flex-direction:column;align-items:var(--align);z-index:1}
.group,.custom{display:var(--display);flex-direction:var(--flow);gap:var(--gap);align-items:var(--align);min-width:0;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))}
.custom{padding:32px}.contained{max-width:1200px;margin:auto}.group{max-width:100%}h1,h2,h3,h4,h5,h6,p{margin:0;overflow-wrap:anywhere;white-space:pre-line}
h1,h2{font:500 clamp(34px,6vw,76px)/.99 Georgia,serif;letter-spacing:-.048em}.hero p{font-size:clamp(13px,2vw,16px);color:#fff}
.cta{display:inline-flex;align-items:center;border-radius:4px;background:#eaf4c8;color:#213026;padding:12px 17px;font-weight:bold;font-size:13px;text-decoration:none}.secondary{background:white}.text{background:transparent;color:inherit;text-decoration:underline}
.image{max-width:100%;height:auto}.empty-image{padding:24px;background:#ecebe5}.foot{padding:26px clamp(18px,5vw,65px);font-size:12px;color:#536158;border-top:1px solid #e7e7df}.foot strong{display:block;color:#27342d}
[data-node]{--align:var(--a0);--height:var(--h0);--gap:var(--g0);--flow:var(--f0);--display:var(--d0)}
@media(min-width:640px){[data-node]{--align:var(--a1);--height:var(--h1);--gap:var(--g1);--flow:var(--f1);--display:var(--d1)}}
@media(min-width:1024px){[data-node]{--align:var(--a2);--height:var(--h2);--gap:var(--g2);--flow:var(--f2);--display:var(--d2)}}
[data-selected]{outline:2px solid #a798ff;outline-offset:-2px}
`;

export function renderStorefront(
  document: Document,
  options: Options = {},
): string {
  const region = (name: keyof Document["regions"]) =>
    document.regions[name].map((node) => renderNode(node, options)).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(options.title ?? "Fieldwork Supply")}</title><style>${css}</style></head><body><header class="top"><span class="brand">Fieldwork Supply</span><span>Outdoor goods</span></header>${region("header")}<main>${region("body")}</main>${region("footer")}<footer class="foot"><strong>Fieldwork Supply</strong>Equipment for being out there.</footer></body></html>`;
}
