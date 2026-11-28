import { createNodeId, instantiatePreset, richBody } from "@commerce-studio/registry";
import { defaultTheme } from "@commerce-studio/schema";
import type { Document, Node, Theme } from "@commerce-studio/schema";

export const sampleImage =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=82";
export const sampleAsset = "6d2822a9-2c12-4c55-9465-d7889f6bc989";

export function createSample(makeId = createNodeId): Document {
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

export type CommerceProduct = { id:string; title:string; description:string; url:string; image?:string; alt?:string; currency:string; variants: {id:string; title:string; price:number; compareAt?:number; available:boolean; sku?:string}[]; vendor?:string; rating?:number; ratingCount?:number };
export type CommerceCollection = {id:string;title:string;description:string;url:string;image?:string;alt?:string;productIds:string[]};
export type CommerceCatalog = {products:CommerceProduct[];collections:CommerceCollection[]};
export const fixtureCatalog: CommerceCatalog = {
 products:[{id:"fixture:pack",title:"Sample daypack",description:"Illustrative catalog data for editor preview.",url:"https://example.com/products/daypack",image:sampleImage,alt:"Mountain landscape",currency:"USD",variants:[{id:"fixture:pack-standard",title:"Standard",price:7900,compareAt:9900,available:true,sku:"DEMO-01"},{id:"fixture:pack-large",title:"Large",price:9900,available:false}],vendor:"Sample brand"},{id:"fixture:travel",title:"Sample travel bag",description:"Illustrative catalog data.",url:"https://example.com/products/travel",currency:"USD",variants:[{id:"fixture:travel-standard",title:"Standard",price:12900,available:true}]}],
 collections:[{id:"fixture:outdoor",title:"Sample outdoor collection",description:"Illustrative collection",url:"https://example.com/collections/outdoor",image:sampleImage,alt:"Mountain landscape",productIds:["fixture:pack","fixture:travel"]}]
};
type Options = { selected?: string; editor?: boolean; title?: string; now?: number; theme?: Theme; catalog?: CommerceCatalog; product?: CommerceProduct; collection?:CommerceCollection };

function safeHex(value: unknown): string | undefined {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value : undefined;
}

const fontStacks: Record<string, string> = {
  sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  editorial: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  geometric: '"Avenir Next", Avenir, "Century Gothic", system-ui, sans-serif',
};

function fontStack(token: string | undefined, fallback: string): string {
  return (token && fontStacks[token]) || fallback;
}

function themeCssVars(theme: Theme): string {
  const schemes = theme.tokens.schemes;
  const base = schemes[theme.tokens.baseScheme] ?? defaultTheme.tokens.schemes.base!;
  const inverse = schemes.inverse ?? defaultTheme.tokens.schemes.inverse!;
  const width = Math.min(1600, Math.max(640, theme.tokens.maxContentWidth));
  return `:root{--cs-surface:${base.surface};--cs-text:${base.text};--cs-muted:${base.muted};--cs-border:${base.border};--cs-accent:${base.accent};--cs-inv-surface:${inverse.surface};--cs-inv-text:${inverse.text};--cs-inv-muted:${inverse.muted};--cs-inv-border:${inverse.border};--cs-inv-accent:${inverse.accent};--cs-font-body:${fontStack(theme.tokens.bodyFont, fontStacks.sans)};--cs-font-heading:${fontStack(theme.tokens.headingFont, fontStacks.serif)};--cs-max-width:${width}px;}`;
}
function money(amount:number,currency:string){try{const format=new Intl.NumberFormat("en",{style:"currency",currency});return format.format(amount/10**(format.resolvedOptions().maximumFractionDigits??2));}catch{return "";}}
function mediaUrl(value:unknown){const url=safeLink(value);return url?.startsWith("https:")?url:undefined;}
const viewportScopes = ["mobile", "tablet", "desktop"] as const;

function menuLinks(value: unknown, editor?: boolean): string {
  if (!Array.isArray(value)) return "";
  return value.map(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return "";
    const url = safeLink(item.url);
    const label = escape(item.label);
    if (!url || !label) return "";
    return editor ? `<span>${label}</span>` : `<a href="${escape(url)}">${label}</a>`;
  }).join("");
}

function renderPicture(
  asset: unknown,
  mobileAsset: unknown,
  alt: string,
  className: string,
  extraAttrs: string,
): string {
  const desktopSrc = asset === sampleAsset ? sampleImage : mediaUrl(asset);
  if (!desktopSrc) return "";
  const mobileSrc = mobileAsset === sampleAsset ? sampleImage : mediaUrl(mobileAsset);
  const img = `<img class="${className}" ${extraAttrs} src="${escape(desktopSrc)}" alt="${escape(alt)}">`;
  if (mobileSrc && mobileSrc !== desktopSrc) {
    return `<picture><source media="(max-width:639px)" srcset="${escape(mobileSrc)}">${img}</picture>`;
  }
  return img;
}

function renderRichAst(
  bodyValue: unknown,
  editor: boolean | undefined,
  attributes: string,
  emptyHint: string,
): string {
  const parsed = richBody.safeParse(bodyValue);
  if (!parsed.success) return editor ? `<div class="rich-content" ${attributes}>${emptyHint}</div>` : "";
  const inline = (runs: { text: string; strong?: boolean; em?: boolean; link?: string }[]) =>
    runs
      .map((run) => {
        let text = escape(run.text);
        if (run.strong) text = `<strong>${text}</strong>`;
        if (run.em) text = `<em>${text}</em>`;
        const href = safeLink(run.link);
        if (href && !editor) text = `<a href="${escape(href)}">${text}</a>`;
        return text;
      })
      .join("");
  const body = parsed.data
    .map((block) => {
      if (block.kind === "list") {
        const tag = block.ordered ? "ol" : "ul";
        return `<${tag}>${block.items.map((item) => `<li>${inline(item)}</li>`).join("")}</${tag}>`;
      }
      const tag = block.kind === "heading" ? "h" + block.level : "p";
      return `<${tag}>${inline(block.runs)}</${tag}>`;
    })
    .join("");
  return body || editor
    ? `<div class="rich-content" ${attributes}>${body || emptyHint}</div>`
    : "";
}

function renderNode(node: Node, options: Options): string {
  if (!node.enabled) return "";
  const styleSections = viewportScopes.map((scope) => ({
    ...node.settings,
    ...node.responsive.mobile,
    ...(scope !== "mobile" && node.responsive.tablet),
    ...(scope === "desktop" && node.responsive.desktop),
  }));
  const hiddenAttrs = styleSections
    .map((s, i) => (s.visible === false ? ` data-hide-${i}="true"` : ""))
    .join("");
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
      const distribution =
        settings.distribution === "center"
          ? "center"
          : settings.distribution === "end"
            ? "flex-end"
            : settings.distribution === "space-between"
              ? "space-between"
              : "flex-start";
      const defaultFlow =
        node.type === "row" ? "row" : node.type === "grid" ? "grid" : "column";
      const flow =
        settings.flow === "row"
          ? "row"
          : settings.flow === "grid"
            ? "grid"
            : settings.flow === "column"
              ? "column"
              : defaultFlow;
      const height =
        typeof settings.minHeight === "number"
          ? Math.min(900, Math.max(160, settings.minHeight))
          : 360;
      const gap =
        typeof settings.gap === "number"
          ? Math.min(96, Math.max(0, settings.gap))
          : 16;
      const integer = (
        value: unknown,
        min: number,
        max: number,
        fallback: number,
      ) =>
        typeof value === "number" && Number.isInteger(value)
          ? Math.min(max, Math.max(min, value))
          : fallback;
      const ratio = typeof settings.ratio === "string" &&
        ["1:1", "3:4", "4:5", "4:3", "16:9", "9:16"].includes(settings.ratio)
        ? settings.ratio.replace(":", " / ")
        : "auto";
      // Smart uses a conservative contain fallback until asset analysis exists.
      const fit = settings.fit === "contain" || settings.fit === "smart" ? "contain" : "cover";
      const visibleCount = integer(settings.visible, 1, 4, i === 0 ? 1 : i === 1 ? 2 : 3);
      return [
        `--image-ratio${i}:${settings.fit === "original" ? "auto" : ratio}`,
        `--image-fit${i}:${fit}`,
        `--image-x${i}:${integer(settings.focalX, 0, 100, 50)}%`,
        `--image-y${i}:${integer(settings.focalY, 0, 100, 50)}%`,
        `--grid${i}:${integer(settings.columns, 1, 12, i + 1)}`,
        `--vis${i}:${visibleCount}`,
        `--wrap${i}:${settings.wrap === true || (settings.wrap === undefined && node.type === "row") ? "wrap" : "nowrap"}`,
        `--space${i}:${integer(settings.space, 0, 128, 16)}px`,
        `--icon${i}:${integer(settings.size, 12, 96, 24)}px`,
        `--a${i}:${alignment}`,
        `--dist${i}:${distribution}`,
        `--h${i}:${height}px`,
        `--g${i}:${gap}px`,
        `--f${i}:${flow === "grid" ? "row" : flow}`,
        `--d${i}:${flow === "grid" ? "grid" : "flex"}`,
        ...(typeof settings.fontSize === "number" && Number.isInteger(settings.fontSize)
          ? [`--node-fs${i}:${Math.min(96, Math.max(12, settings.fontSize))}px`]
          : []),
        ...(typeof settings.padding === "number" && Number.isInteger(settings.padding)
          ? [`--node-pad${i}:${Math.min(64, Math.max(0, settings.padding))}px`]
          : []),
        ...(settings.widthMode === "fixed" && typeof settings.fixedWidth === "number" && Number.isInteger(settings.fixedWidth)
          ? [`--node-w${i}:${Math.min(1920, Math.max(1, settings.fixedWidth))}px`]
          : settings.widthMode === "fill"
            ? [`--node-w${i}:100%`]
            : []),
      ];
    });
  const baseSettings = node.settings;
  const surfaceHex = safeHex(baseSettings.surfaceColor);
  const textHex = safeHex(baseSettings.textColor);
  const borderHex = safeHex(baseSettings.borderColor);
  const borderW = typeof baseSettings.borderWidth === "number" && Number.isInteger(baseSettings.borderWidth)
    ? Math.min(4, Math.max(0, baseSettings.borderWidth))
    : 1;
  const extraVars: string[] = [];
  if (surfaceHex) extraVars.push(`--node-surface:${surfaceHex}`);
  if (textHex) extraVars.push(`--node-color:${textHex}`);
  if (borderHex) extraVars.push(`--node-border-color:${borderHex}`);
  if (baseSettings.borderStyle === "solid") extraVars.push(`--node-border-width:${borderW}px`);
  const styleAttr = [...styles, ...extraVars].join(";");
  const styleAttrs = [
    typeof baseSettings.scheme === "string" && baseSettings.scheme !== "inherit" ? ` data-scheme="${escape(baseSettings.scheme)}"` : "",
    typeof baseSettings.textTone === "string" && baseSettings.textTone !== "inherit" ? ` data-tone="${escape(baseSettings.textTone)}"` : "",
    typeof baseSettings.textAlign === "string" && baseSettings.textAlign !== "inherit" ? ` data-text-align="${escape(baseSettings.textAlign)}"` : "",
    typeof baseSettings.typographyRole === "string" && baseSettings.typographyRole !== "inherit" ? ` data-typo="${escape(baseSettings.typographyRole)}"` : "",
    typeof baseSettings.fontWeight === "string" && baseSettings.fontWeight !== "inherit" ? ` data-font-weight="${escape(baseSettings.fontWeight)}"` : "",
    typeof baseSettings.selfAlign === "string" && baseSettings.selfAlign !== "auto" ? ` data-self-align="${escape(baseSettings.selfAlign)}"` : "",
    typeof baseSettings.radius === "string" && baseSettings.radius !== "inherit" ? ` data-radius="${escape(baseSettings.radius)}"` : "",
    typeof baseSettings.shadow === "string" && baseSettings.shadow !== "inherit" ? ` data-shadow="${escape(baseSettings.shadow)}"` : "",
    baseSettings.borderStyle === "solid" ? ' data-border="solid"' : "",
    surfaceHex ? ' data-has-surface="true"' : "",
    textHex ? ' data-has-color="true"' : "",
    styleSections.some(s => typeof s.fontSize === "number") ? ' data-has-fs="true"' : "",
    styleSections.some(s => typeof s.padding === "number") ? ' data-has-pad="true"' : "",
    styleSections.some(s => s.widthMode === "fixed" || s.widthMode === "fill") ? ' data-has-w="true"' : "",
  ].join("");
  const attributes = `data-node="${escape(node.id)}"${hiddenAttrs}${styleAttrs}${options.editor ? ' draggable="true"' : ""} style="${styleAttr}"${options.editor && options.selected === node.id ? ' data-selected="true"' : ""}`;
  const children = Object.values(node.slots)
    .flat()
    .map((child) => renderNode(child, options))
    .join("");
  const settings = node.settings;
  switch (node.type) {
    case "hero":
    case "parallax-hero":
    case "3d-hero":
    case "promotional-banner": {
      const background = settings.background;
      const bgObj =
        typeof background === "object" &&
        background !== null &&
        !Array.isArray(background)
          ? (background as Record<string, unknown>)
          : undefined;
      const image =
        bgObj && bgObj.kind === "image"
          ? renderPicture(
              bgObj.asset,
              bgObj.mobileAsset,
              "",
              "hero-image",
              'fetchpriority="high"',
            )
          : "";
      const opacity =
        typeof settings.overlayOpacity === "number"
          ? Math.min(80, Math.max(0, settings.overlayOpacity)) / 100
          : 0;
      const overlayHex = safeHex(settings.overlayColor);
      return `<section class="hero${node.type === "promotional-banner" ? " promo promo-" + (settings.width === "full" ? "full" : "contained") : ""}${node.type === "parallax-hero" ? " hero-parallax" : ""}" ${attributes}>${image}<div class="overlay" style="opacity:${opacity}${overlayHex ? `;background:${overlayHex}` : ""}"></div><div class="hero-content">${children}</div></section>`;
    }
    case "image-with-text": {
      const media = (node.slots.media ?? []).map(child => renderNode(child, options)).join("");
      const copy = (node.slots.content ?? []).map(child => renderNode(child, options)).join("");
      return `<section class="split-section ${settings.mediaSide === "end" ? "media-end" : ""}" ${attributes}><div class="split-media">${media}</div><div class="split-copy">${copy}</div></section>`;
    }
    case "testimonials": {
      const entries = Array.isArray(settings.entries) ? settings.entries : [];
      const quotes = entries.map(item => {
        if (!item || typeof item !== "object" || Array.isArray(item) || typeof item.quote !== "string" || !item.quote.trim()) return "";
        return `<figure class="quote-card"><blockquote>${escape(item.quote)}</blockquote>${item.author ? `<figcaption>${escape(item.author)}</figcaption>` : ""}</figure>`;
      }).join("");
      return quotes || options.editor ? `<section class="testimonials catalog-section" aria-label="Testimonials" ${attributes}>${quotes || '<p>Add an authentic customer quotation in Settings.</p>'}</section>` : "";
    }
    case "review":
      return typeof settings.quote === "string" && settings.quote.trim() ? `<figure class="quote-card" ${attributes}><blockquote>${escape(settings.quote)}</blockquote>${settings.author ? `<figcaption>${escape(settings.author)}</figcaption>` : ""}</figure>` : options.editor ? `<div class="empty-layout" ${attributes}>Add a customer quotation</div>` : "";
    case "specifications": {
      const rows = Array.isArray(settings.rows) ? settings.rows : [];
      const pairs = rows.map(item => item && typeof item === "object" && !Array.isArray(item) && item.label ? `<dt>${escape(item.label)}</dt><dd>${escape(item.value)}</dd>` : "").join("");
      return pairs || options.editor ? `<section class="catalog-section" ${attributes}><h2>Specifications</h2><dl class="spec-list">${pairs}</dl>${!pairs ? "<p>Add specification rows in Settings.</p>" : ""}</section>` : "";
    }
    case "size-guide": {
      const rows = Array.isArray(settings.rows) ? settings.rows : [];
      const unit = settings.unit === "in" ? "in" : "cm";
      const cells = rows.map(item => item && typeof item === "object" && !Array.isArray(item) && item.label ? `<tr><th scope="row">${escape(item.label)}</th><td>${escape(item.chest)}</td><td>${escape(item.waist)}</td></tr>` : "").join("");
      return cells || options.editor ? `<section class="catalog-section" ${attributes}><h2>Size guide</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Size guide"><table class="size-table"><caption>Measurements (${unit})</caption><thead><tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Waist</th></tr></thead><tbody>${cells}</tbody></table></div></section>` : "";
    }
    case "logo-list":
      return children || options.editor ? `<section class="catalog-section logo-list" aria-label="Logos" ${attributes}>${children}</section>` : "";
    case "button-group":
      return `<div class="button-group" ${attributes}>${children}</div>`;
    case "icon-button": {
      const glyph = settings.icon === "heart" ? "♥" : settings.icon === "star" ? "★" : settings.icon === "check" ? "✓" : "→";
      const url = safeLink(settings.href);
      const label = escape(settings.label) || "Details";
      const icon = `<span aria-hidden="true">${glyph}</span>`;
      return url && !options.editor ? `<a class="icon-button" ${attributes} href="${escape(url)}" aria-label="${label}">${icon}</a>` : options.editor ? `<span class="icon-button" ${attributes} title="${label}">${icon}</span>` : "";
    }
    case "social-icons": {
      const channels = Array.isArray(settings.channels) ? settings.channels : [];
      const links = channels.map(item => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return "";
        const url = safeLink(item.url);
        const label = escape(item.channel);
        if (!url?.startsWith("https:") || !label) return "";
        const initials = label === "YouTube" ? "▶" : label === "Instagram" ? "◎" : label.slice(0, 1);
        return options.editor ? `<span title="${label}">${initials}</span>` : `<a href="${escape(url)}" aria-label="${label}">${initials}</a>`;
      }).join("");
      return links || options.editor ? `<div class="social-icons" ${attributes} aria-label="Social links">${links || "Add social links in Settings"}</div>` : "";
    }
    case "rich-text":
      return renderRichAst(settings.body, options.editor, attributes, "Add rich text in Settings");
    case "custom-html":
      return renderRichAst(settings.body, options.editor, attributes, "Add custom content in Settings");
    case "marquee": {
      const messages = Array.isArray(settings.messages) ? settings.messages.filter((m): m is string => typeof m === "string" && Boolean(m.trim())) : [];
      if (!messages.length) return "";
      const rate = typeof settings.rate === "number" ? Math.max(10, Math.min(60, settings.rate)) : 30;
      const duration = Math.max(8, Math.min(120, messages.reduce((sum, message) => sum + message.length * 8 + 48, 0) / rate));
      const items = messages.map(message => `<span>${escape(message)}</span>`).join("");
      const id = "pause-" + escape(node.id);
      return `<div class="marquee-block${settings.pause ? " pause-hover" : ""}" ${attributes}><input class="marquee-pause" type="checkbox" id="${id}"${options.editor ? " checked" : ""}><label for="${id}">Pause scrolling</label><div class="marquee-window"><div class="marquee-track" style="--duration:${duration}s"><div class="marquee-items">${items}</div><div class="marquee-items duplicate" aria-hidden="true">${items}</div></div></div></div>`;
    }
    case "slider": {
      const slides = (node.slots.slides ?? []).filter(slide => slide.enabled);
      const slideId = (index: number) => "slide-" + escape(node.id) + "-" + index;
      const cards = slides.map((slide, index) => {
        const previous = index > 0 ? index - 1 : settings.loop ? slides.length - 1 : null;
        const next = index < slides.length - 1 ? index + 1 : settings.loop ? 0 : null;
        const controls = !options.editor && slides.length > 1 ? `<nav class="slide-controls" aria-label="Slide navigation">${previous === null ? "" : `<a href="#${slideId(previous)}" aria-label="Previous slide">←</a>`}<span>${index + 1} / ${slides.length}</span>${next === null ? "" : `<a href="#${slideId(next)}" aria-label="Next slide">→</a>`}</nav>` : "";
        return `<div class="slide-card" id="${slideId(index)}">${renderNode(slide, options)}${controls}</div>`;
      }).join("");
      return `<section class="slider-section${options.editor ? " slider-edit" : ""}" aria-label="Slideshow" ${attributes}><div class="slide-track" tabindex="0" aria-label="Slides">${cards}</div></section>`;
    }
    case "header": {
      const brand = escape(settings.brand);
      const links = menuLinks(settings.links, options.editor);
      const logo = settings.logo === sampleAsset ? `<img class="store-logo" src="${escape(sampleImage)}" alt="${brand}">` : `<strong class="brand">${brand}</strong>`;
      return `<header class="store-header${settings.sticky ? " sticky-header" : ""}" ${attributes}><div class="header-main">${logo}${links ? `<nav class="desktop-nav" aria-label="Main navigation">${links}</nav><details class="mobile-nav"${options.editor ? " open" : ""}><summary>Menu</summary><nav aria-label="Main navigation">${links}</nav></details>` : ""}</div><div class="header-extras">${children}</div></header>`;
    }
    case "footer": {
      const links = menuLinks(settings.links, options.editor);
      const legal = menuLinks(settings.legalLinks, options.editor);
      return `<footer class="store-footer" ${attributes}>${settings.brand ? `<strong class="brand">${escape(settings.brand)}</strong>` : ""}<div class="footer-extras">${children}</div>${links ? `<nav aria-label="Footer links">${links}</nav>` : ""}${legal ? `<nav aria-label="Legal links">${legal}</nav>` : ""}${settings.copyright ? `<small>${escape(settings.copyright)}</small>` : ""}</footer>`;
    }
    case "tabs": {
      const panels = (node.slots.panels ?? []).filter(panel => panel.enabled);
      return `<div class="tab-set${options.editor ? " tab-edit" : ""}" ${attributes}>${panels.map((panel, i) => {
        const id = "tab-" + escape(panel.id);
        return options.editor ? renderNode(panel, options) : `<input type="radio" class="tab-radio" name="tabs-${escape(node.id)}" id="${id}"${i === 0 ? " checked" : ""}><label class="tab-label" for="${id}">${escape(panel.settings.title)}</label><div class="tab-content">${renderNode(panel, options)}</div>`;
      }).join("")}</div>`;
    }
    case "tab-panel":
      return `<div class="tab-panel" ${attributes}>${options.editor ? `<strong>${escape(settings.title)}</strong>` : ""}${children}</div>`;
    case "countdown": {
      const end = typeof settings.endsAt === "string" ? Date.parse(settings.endsAt) : NaN;
      if (!Number.isFinite(end)) return options.editor ? `<div class="empty-layout" ${attributes}>Set an end date in Settings</div>` : "";
      const remaining = Math.max(0, Math.ceil((end - (options.now ?? Date.now())) / 1000));
      const duration = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
      const time = duration.map((value,i) => `<span><strong>${String(value).padStart(2,"0")}</strong><small>${["Days","Hours","Minutes","Seconds"][i]}</small></span>`).join("");
      return `<div class="countdown" ${attributes} data-countdown="${end}" data-finished="${escape(settings.finishedText ?? "Offer ended")}"><div class="countdown-values">${remaining ? time : escape(settings.finishedText ?? "Offer ended")}</div><small>Ends <time datetime="${new Date(end).toISOString()}">${escape(new Date(end).toISOString().slice(0,16).replace("T"," ") + " UTC")}</time></small></div>`;
    }
    case "popup": {
      const id = "dialog-" + escape(node.id);
      return options.editor
        ? `<div class="popup-edit" ${attributes}><strong>${escape(settings.label)}</strong>${children}</div>`
        : `<div ${attributes}><button class="cta primary" type="button" data-open-dialog="${id}">${escape(settings.label)}</button><dialog id="${id}" aria-labelledby="${id}-label"><form method="dialog"><button type="submit" aria-label="Close dialog">×</button></form><h2 id="${id}-label">${escape(settings.label)}</h2>${children}</dialog></div>`;
    }
    case "tooltip": {
      const id = "tip-" + escape(node.id);
      return `<span class="help-tip" ${attributes}><button type="button" aria-describedby="${id}">${escape(settings.label)}</button><span class="tip-text" id="${id}" role="tooltip">${escape(settings.text)}</span></span>`;
    }
    case "product-grid":
    case "product-carousel":
    case "recommendations":
    case "quick-shop":
    case "featured-product":
    case "collection-grid":
    case "collection-carousel":
    case "collection-banner": {
      const catalog=options.catalog ?? (options.editor?fixtureCatalog:undefined);
      if(!catalog)return "";
      const featured=node.type==="featured-product";
      const isProduct=node.type.startsWith("product-")||node.type==="recommendations"||node.type==="quick-shop"||featured;
      const source=catalog.collections.find(c=>c.id===settings.source)??(options.editor?catalog.collections[0]:undefined);
      const product= catalog.products.find(p=>p.id===settings.product)??options.product??(options.editor?catalog.products[0]:undefined);
      const collection=catalog.collections.find(c=>c.id===settings.collection)??options.collection??(options.editor?catalog.collections[0]:undefined);
      const ids=Array.isArray(settings.collections)?settings.collections:[];
      const products=featured?(product?[product]:[]):(source?.productIds??[]).slice(0,Number(settings.limit??8)).map(id=>catalog.products.find(p=>p.id===id)).filter((p):p is CommerceProduct=>!!p);
      const collections=node.type==="collection-banner"?(collection?[collection]:[]):(ids.length?ids.map(id=>catalog.collections.find(c=>c.id===id)).filter((c):c is CommerceCollection=>!!c):options.editor?catalog.collections:[]);
      const card=node.slots[featured?"details":"card"]??[];
      const carousel=node.type.endsWith("carousel");
      const items=isProduct?products.map(p=>`<article class="commerce-card">${card.map(child=>renderNode(child,{...options,product:p,collection:undefined})).join("")}</article>`):collections.map(c=>`<article class="commerce-card">${card.map(child=>renderNode(child,{...options,collection:c,product:undefined})).join("")}</article>`);
      return items.length||options.editor?`<section class="catalog-section commerce-list ${carousel?"commerce-carousel":""} ${featured?"featured-product":""}" ${attributes}>${options.editor?"<small>Fixture catalog preview · purchase disabled</small>":""}<div class="commerce-cards">${items.join("")||"<p>Select a catalog source</p>"}</div></section>`:"";
    }
    case "product-image":
    case "collection-image": {
      const item=node.type==="product-image"?options.product:options.collection;
      const src=mediaUrl(item?.image);
      return src?`<img class="image commerce-image" ${attributes} src="${escape(src)}" alt="${escape(item?.alt??item?.title)}">`:"";
    }
    case "product-title":
    case "collection-title": {
      const item=node.type==="product-title"?options.product:options.collection;
      if(!item)return "";
      const level=typeof settings.level==="number"&&Number.isInteger(settings.level)&&settings.level>=1&&settings.level<=6?settings.level:2;
      const url=safeLink(item.url);
      const link=node.type==="product-title"?settings.linkToProduct:settings.linkToCollection;
      return `<h${level} ${attributes}>${url&&link&&!options.editor?`<a href="${escape(url)}">${escape(item.title)}</a>`:escape(item.title)}</h${level}>`;
    }
    case "product-description":
    case "collection-description": {
      const item=node.type==="product-description"?options.product:options.collection;
      const value=item?.description??"";
      const length=Number(settings.truncate??0);
      return value?`<p ${attributes}>${escape(length>0?Array.from(value).slice(0,length).join(""):value)}</p>`:"";
    }
    case "collection-link": {
      const url=safeLink(options.collection?.url);
      return url?`<a class="cta secondary" ${attributes}${options.editor?"":` href="${escape(url)}"`}>${escape(settings.label)}</a>`:"";
    }
    case "product-price":
    case "product-rating":
    case "product-sku":
    case "stock-status":
    case "vendor":
    case "discount":
    case "variant-picker":
    case "quantity":
    case "buy-now":
    case "wishlist":
    case "add-to-cart": {
      const p=options.product;
      if(!p)return "";
      const v=p.variants.find(v=>v.available)??p.variants[0];
      if(node.type==="product-rating")return typeof p.rating==="number"?`<span ${attributes}>${escape(p.rating)} / 5${settings.showCount&&p.ratingCount!==undefined?` (${escape(p.ratingCount)})`:""}</span>`:"";
      if(node.type==="vendor")return p.vendor?`<span ${attributes}>${escape(settings.prefix)}${escape(p.vendor)}</span>`:"";
      if(node.type==="wishlist")return `<button class="cta secondary" ${attributes} disabled type="button">${escape(settings.label || "Save item")}</button>`;
      if(!v)return "";
      if(node.type==="product-price")return `<p class="commerce-price" ${attributes}>${escape(money(v.price,p.currency))}${settings.showCompareAt&&v.compareAt!==undefined&&v.compareAt>v.price?` <del>${escape(money(v.compareAt,p.currency))}</del>`:""}</p>`;
      if(node.type==="product-sku")return v.sku?`<span ${attributes}>${escape(settings.prefix)}${escape(v.sku)}</span>`:"";
      if(node.type==="stock-status")return `<span ${attributes}>${escape(v.available?settings.availableText:settings.unavailableText)}</span>`;
      if(node.type==="discount")return v.compareAt!==undefined&&v.compareAt>v.price?`<span ${attributes}>${escape(settings.mode==="amount"?money(v.compareAt-v.price,p.currency):Math.round((v.compareAt-v.price)/v.compareAt*100)+"%")} off</span>`:"";
      if(node.type==="variant-picker"){
        const list=p.variants.filter(vr=>settings.showUnavailable||vr.available);
        if(settings.display==="buttons"){
          return `<div class="variant-picker" ${attributes}><strong>Variant</strong><div class="variant-pills">${list.map(vr=>`<button type="button" class="variant-pill" data-variant-id="${escape(vr.id)}" data-variant-price="${escape(money(vr.price,p.currency))}" data-variant-available="${vr.available?"1":"0"}" aria-pressed="${vr.id===v.id?"true":"false"}"${!vr.available?" disabled":""}>${escape(vr.title)}</button>`).join("")}</div></div>`;
        }
        return `<label class="variant-picker" ${attributes}><strong>Variant</strong><select class="variant-select"${options.editor?" disabled":""}>${list.map(vr=>`<option value="${escape(vr.id)}" data-variant-price="${escape(money(vr.price,p.currency))}" data-variant-available="${vr.available?"1":"0"}"${vr.id===v.id?" selected":""}${!vr.available?" disabled":""}>${escape(vr.title)}${vr.available?"":" — sold out"}</option>`).join("")}</select></label>`;
      }
      if(node.type==="quantity"){
        const min=Number(settings.minimum??1),max=Number(settings.maximum??10),step=Number(settings.step??1);
        return `<div class="qty-stepper" ${attributes}><span>Quantity</span><div class="qty-controls"><button type="button" data-qty-step="-${step}"${options.editor?" disabled":""} aria-label="Decrease quantity">−</button><input type="number" min="${min}" max="${max}" step="${step}" value="${min}"${options.editor?" disabled":""} aria-label="Quantity"><button type="button" data-qty-step="${step}"${options.editor?" disabled":""} aria-label="Increase quantity">+</button></div></div>`;
      }
      if(node.type==="buy-now")return `<button class="cta primary" ${attributes} disabled type="button">${escape(settings.label || "Buy now")} — unavailable</button>`;
      return `<button class="cta primary" ${attributes} disabled type="button">${escape(settings.label)} — unavailable</button>`;
    }
    case "gallery":
      return `<section class="gallery-section" aria-label="Image gallery" ${attributes}>${children}</section>`;
    case "faq":
      return `<section class="faq-section" ${attributes}><h2>${escape(settings.heading)}</h2>${children}</section>`;
    case "accordion":
      return `<details class="disclosure" ${attributes}${settings.defaultOpen || options.editor ? " open" : ""}><summary>${escape(settings.label)}</summary><div class="disclosure-body">${children}</div></details>`;
    case "custom-layout":
      return `<section class="custom ${settings.width === "full" ? "" : "contained"}" ${attributes}>${children || (options.editor ? '<span class="empty-layout">Empty layout. Add a block to get started.</span>' : "")}</section>`;
    case "row":
    case "column":
    case "grid":
    case "group":
      return `<div class="group" ${attributes}>${children || (options.editor ? '<span class="empty-layout">Empty group. Add a block to get started.</span>' : "")}</div>`;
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
    case "announcement": {
      const url = safeLink(settings.href);
      const text = escape(settings.text);
      return `<section class="announcement" ${attributes}>${url && !options.editor ? `<a href="${escape(url)}">${text}</a>` : text}</section>`;
    }
    case "spacer":
      return `<div class="spacer" ${attributes} aria-hidden="true"></div>`;
    case "divider": {
      const vertical = settings.orientation === "vertical";
      const thickness =
        typeof settings.thickness === "number"
          ? Math.min(8, Math.max(1, settings.thickness))
          : 1;
      return `<div class="divider ${vertical ? "vertical" : ""}" ${attributes.replace('style="', `style="--thickness:${thickness}px;`)} role="separator" aria-orientation="${vertical ? "vertical" : "horizontal"}"></div>`;
    }
    case "badge": {
      const tone =
        settings.tone === "success" || settings.tone === "neutral"
          ? settings.tone
          : "accent";
      const corner = settings.placement === "corner"
        ? ` badge-corner corner-i-${settings.cornerInline === "start" ? "start" : "end"} corner-b-${settings.cornerBlock === "end" ? "end" : "start"}`
        : "";
      return `<span class="badge badge-${tone}${corner}" ${attributes}>${escape(settings.text)}</span>`;
    }
    case "icon": {
      const glyphs = { star: "★", check: "✓", arrow: "→", heart: "♥" };
      const symbol =
        typeof settings.key === "string" && Object.hasOwn(glyphs, settings.key)
          ? glyphs[settings.key as keyof typeof glyphs]
          : glyphs.star;
      return `<span class="glyph-icon" ${attributes} ${settings.label ? `role="img" aria-label="${escape(settings.label)}"` : 'aria-hidden="true"'}>${symbol}</span>`;
    }
    case "link":
    case "button": {
      const url = safeLink(settings.href);
      const variant =
        settings.style === "secondary" || settings.style === "text"
          ? settings.style
          : "primary";
      const className = node.type === "link" ? "plain-link" : `cta ${variant}`;
      return url && !options.editor
        ? `<a class="${className}" ${attributes} href="${escape(url)}"${settings.newTab ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escape(settings.label)}</a>`
        : `<span class="${className}" ${attributes}>${escape(settings.label)}</span>`;
    }
    case "image": {
      const alt = settings.decorative ? "" : escape(settings.alt);
      const rendered = renderPicture(settings.asset, settings.mobileAsset, alt, "image", attributes);
      return rendered || (options.editor ? `<div class="empty-image" ${attributes}>Choose an image</div>` : "");
    }
    case "svg":
    case "gif": {
      const src = settings.asset === sampleAsset ? sampleImage : mediaUrl(settings.asset);
      const poster = mediaUrl(settings.poster);
      if (src) {
        return `<img class="image" ${attributes} src="${escape(src)}" alt="${escape(settings.alt)}">`;
      }
      if (poster) {
        return `<img class="image" ${attributes} src="${escape(poster)}" alt="${escape(settings.alt)}">`;
      }
      return options.editor ? `<div class="empty-image" ${attributes}>Choose media</div>` : "";
    }
    case "video": {
      const src = mediaUrl(settings.asset);
      const mobileSrc = mediaUrl(settings.mobileAsset);
      const poster = mediaUrl(settings.poster);
      const captions = mediaUrl(settings.captions);
      const label = escape(settings.label) || "Video";
      if (!src) {
        return options.editor ? `<div class="empty-image" ${attributes}>Choose a video</div>` : "";
      }
      const loop = settings.playback === "muted-loop";
      const attrs = loop ? "autoplay muted loop playsinline" : "controls playsinline";
      const posterAttr = poster ? ` poster="${escape(poster)}"` : "";
      const track = captions ? `<track kind="captions" src="${escape(captions)}" label="Captions">` : "";
      const mobileSource = mobileSrc && mobileSrc !== src ? `<source src="${escape(mobileSrc)}" media="(max-width:639px)">` : "";
      return `<video class="video-media" ${attributes} ${attrs}${posterAttr} preload="metadata" aria-label="${label}">${mobileSource}<source src="${escape(src)}">${track}</video>`;
    }
    case "video-section": {
      const aspect = settings.aspect === "4:3" ? "4 / 3" : settings.aspect === "1:1" ? "1 / 1" : "16 / 9";
      return `<section class="catalog-section video-section" ${attributes}>${settings.heading ? `<h2>${escape(settings.heading)}</h2>` : ""}<div class="video-frame" style="--video-ratio:${aspect}">${children}</div></section>`;
    }
    case "model-3d": {
      const poster = mediaUrl(settings.poster);
      const label = escape(settings.label) || "Product model";
      return poster || options.editor
        ? `<div class="model-3d" ${attributes} role="region" aria-label="${label}">${poster ? `<img class="image" src="${escape(poster)}" alt="${label}">` : '<div class="empty-image">3D model preview</div>'}</div>`
        : "";
    }
    case "form": {
      const submitLabel = escape(settings.submitLabel) || "Send";
      const successText = escape(settings.successText) || "Thanks";
      const action = settings.action === "newsletter" ? "newsletter" : "contact";
      return options.editor
        ? `<form class="studio-form" ${attributes}>${children}<button class="cta primary" type="button" disabled>${submitLabel}</button></form>`
        : `<form class="studio-form" ${attributes} data-form-action="${action}" data-success="${successText}" novalidate>${children}<div class="form-status" role="status" aria-live="polite"></div><button class="cta primary" type="submit">${submitLabel}</button></form>`;
    }
    case "input": {
      const key = escape(settings.key) || "field";
      const label = escape(settings.label) || "Field";
      const id = `field-${escape(node.id)}`;
      const required = settings.required ? " required" : "";
      const placeholder = typeof settings.placeholder === "string" && settings.placeholder ? ` placeholder="${escape(settings.placeholder)}"` : "";
      const disabled = options.editor ? " disabled" : "";
      const kind = settings.kind;
      if (kind === "checkbox") {
        return `<div class="form-field form-checkbox" ${attributes}><input type="checkbox" id="${id}" name="${key}"${required}${disabled}><label for="${id}">${label}</label></div>`;
      }
      if (kind === "textarea") {
        return `<div class="form-field" ${attributes}><label for="${id}">${label}</label><textarea id="${id}" name="${key}" rows="4"${required}${placeholder}${disabled}></textarea></div>`;
      }
      if (kind === "select") {
        const choices = Array.isArray(settings.choices) ? settings.choices : [];
        const opts = choices.map((c: unknown) => {
          if (!c || typeof c !== "object" || Array.isArray(c)) return "";
          const item = c as { value?: unknown; label?: unknown };
          return `<option value="${escape(item.value)}">${escape(item.label ?? item.value)}</option>`;
        }).join("");
        return `<div class="form-field" ${attributes}><label for="${id}">${label}</label><select id="${id}" name="${key}"${required}${disabled}>${opts}</select></div>`;
      }
      const inputType = kind === "email" ? "email" : kind === "tel" ? "tel" : "text";
      return `<div class="form-field" ${attributes}><label for="${id}">${label}</label><input type="${inputType}" id="${id}" name="${key}"${required}${placeholder}${disabled}></div>`;
    }
    case "newsletter": {
      return `<section class="catalog-section newsletter-section" ${attributes}>${settings.title ? `<h2>${escape(settings.title)}</h2>` : ""}${children}</section>`;
    }
    case "share-button": {
      const label = escape(settings.label) || "Share";
      return `<button class="cta secondary share-btn" ${attributes} type="button"${options.editor ? " disabled" : " data-share-button"}>${label}</button>`;
    }
    case "app-block": {
      return children || options.editor
        ? `<div class="app-block" ${attributes} data-app-installation="${escape(settings.installationId)}" data-app-extension="${escape(settings.extensionId)}">${children || `<span class="empty-layout">App block: ${escape(settings.extensionId || "unconfigured")}</span>`}</div>`
        : "";
    }
    case "embed": {
      const label = escape(settings.label) || "Embedded content";
      const ratio = typeof settings.ratio === "string" && ["1:1", "4:3", "16:9"].includes(settings.ratio) ? settings.ratio.replace(":", " / ") : "16 / 9";
      return `<div class="embed-placeholder" ${attributes} style="--video-ratio:${ratio}" role="region" aria-label="${label}"><span>${label}</span></div>`;
    }
    case "custom-css":
      return "";
    case "before-after": {
      const beforeSrc = settings.before === sampleAsset ? sampleImage : mediaUrl(settings.before);
      const afterSrc = settings.after === sampleAsset ? sampleImage : mediaUrl(settings.after);
      const label = escape(settings.label) || "Compare";
      const start = typeof settings.start === "number" ? Math.min(100, Math.max(0, settings.start)) : 50;
      if (!beforeSrc || !afterSrc) {
        return options.editor ? `<section class="catalog-section before-after" ${attributes}><div class="empty-image">Select before and after images</div></section>` : "";
      }
      return `<section class="catalog-section before-after" aria-label="${label}" ${attributes}><div class="compare-stage" style="--split:${start}%"><img class="image compare-after" src="${escape(afterSrc)}" alt="After"><img class="image compare-before" src="${escape(beforeSrc)}" alt="Before"><div class="compare-line" aria-hidden="true"></div></div><label class="compare-control">${label}<input type="range" min="0" max="100" value="${start}" aria-label="${label}" data-compare-range${options.editor ? " disabled" : ""}></label></section>`;
    }
    case "product-comparison": {
      const catalog = options.catalog ?? (options.editor ? fixtureCatalog : undefined);
      if (!catalog) return "";
      const ids = Array.isArray(settings.products) ? settings.products : [];
      const products = (ids.length ? ids.map(id => catalog.products.find(p => p.id === id)).filter((p): p is CommerceProduct => !!p) : options.editor ? catalog.products : []);
      if (!products.length) return options.editor ? `<section class="catalog-section" ${attributes}><p>Select products to compare</p></section>` : "";
      const headers = products.map(p => `<th scope="col">${escape(p.title)}</th>`).join("");
      const prices = products.map(p => {
        const v = p.variants.find(vr => vr.available) ?? p.variants[0];
        return `<td>${v ? escape(money(v.price, p.currency)) : "—"}</td>`;
      }).join("");
      const stock = products.map(p => {
        const avail = p.variants.some(vr => vr.available);
        return `<td>${avail ? "In stock" : "Sold out"}</td>`;
      }).join("");
      return `<section class="catalog-section" ${attributes}><h2>Compare products</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Product comparison"><table class="size-table"><thead><tr><th scope="col">Feature</th>${headers}</tr></thead><tbody><tr><th scope="row">Price</th>${prices}</tr><tr><th scope="row">Availability</th>${stock}</tr></tbody></table></div></section>`;
    }
    case "reviews":
      return options.editor ? `<section class="catalog-section" aria-label="Reviews" ${attributes}><p>Verified product reviews appear here when connected.</p></section>` : "";
    case "shoppable-image":
    case "lookbook": {
      const src = settings.image === sampleAsset ? sampleImage : mediaUrl(settings.image);
      const hotspots = Array.isArray(settings.hotspots) ? settings.hotspots : [];
      if (!src && !options.editor) return "";
      const list = hotspots.map((h: unknown, idx: number) => {
        if (!h || typeof h !== "object" || Array.isArray(h)) return "";
        const item = h as { label?: unknown; product?: unknown };
        return `<li>${escape(item.label || `Product ${idx + 1}`)}</li>`;
      }).join("");
      return `<section class="catalog-section shoppable-section" ${attributes}>${src ? `<img class="image" src="${escape(src)}" alt="${escape(settings.alt)}">` : '<div class="empty-image">Choose an image</div>'}${list ? `<ol class="hotspot-list">${list}</ol>` : ""}</section>`;
    }
    case "bundle-offers":
      return options.editor ? `<section class="catalog-section" ${attributes}><p>Configure bundle products in Settings.</p></section>` : "";
    case "map": {
      const label = escape(settings.label) || "Store location";
      const address = escape(settings.address);
      return `<section class="catalog-section map-section" ${attributes}><h2>${label}</h2>${address ? `<p>${address}</p>` : options.editor ? "<p>Add store address or coordinates in Settings.</p>" : ""}</section>`;
    }
    case "blog-posts":
      return options.editor ? `<section class="catalog-section" ${attributes}><p>Blog posts appear here when connected.</p></section>` : "";
    case "mega-menu":
      return `<nav class="mega-menu" aria-label="Mega menu" ${attributes}>${children}</nav>`;
  }
  return "";
}

const css = `
*{box-sizing:border-box}body{margin:0;background:var(--cs-surface,#f7f6f2);color:var(--cs-text,#1c2924);font-family:var(--cs-font-body,Arial,sans-serif);font-size:15px;line-height:1.5}a{color:inherit}
.top{height:68px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 clamp(18px,5vw,65px);background:var(--cs-surface,#faf9f5);border-block-end:1px solid var(--cs-border,#e7e7df)}
.brand{font-weight:750;font-size:16px;letter-spacing:.14em;text-transform:uppercase}.top span:last-child{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--cs-muted,#536158)}
.hero{position:relative;isolation:isolate;display:grid;align-items:center;min-height:var(--height);padding:clamp(24px,6vw,86px);background:var(--cs-accent,#263e35);color:var(--cs-inv-text,#fff);overflow:hidden}
.hero-image,.overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
.overlay{background:#101b19}.hero-content{position:relative;display:flex;flex-direction:column;align-items:var(--align);z-index:1}
.group,.custom{display:var(--display);flex-direction:var(--flow);gap:var(--gap);align-items:var(--align);justify-content:var(--dist);min-inline-size:0;max-inline-size:100%;grid-template-columns:repeat(var(--grid-count),minmax(0,1fr));flex-wrap:var(--wrap-mode)}
.custom{padding:clamp(16px,4vw,32px)}.contained{max-inline-size:var(--cs-max-width,1200px);margin-inline:auto}.group{max-inline-size:100%}.group>*{min-inline-size:0;max-inline-size:100%}h1,h2,h3,h4,h5,h6,p{margin:0;overflow-wrap:anywhere;white-space:pre-line}
h1,h2{font-family:var(--cs-font-heading,Georgia,serif);font-weight:500;font-size:clamp(34px,6vw,76px);line-height:.99;letter-spacing:-.048em}.hero p{font-size:clamp(13px,2vw,16px);color:inherit}
.cta{display:inline-flex;align-items:center;justify-content:center;min-block-size:44px;border-radius:4px;background:var(--cs-accent,#263e35);color:var(--cs-inv-text,#fff);padding:12px 17px;font-weight:bold;font-size:13px;text-decoration:none;border:0;cursor:pointer}.secondary{background:var(--cs-surface,#fff);color:var(--cs-text,#1c2924);border:1px solid var(--cs-border,#d0d5dd)}.text{background:transparent;color:inherit;text-decoration:underline}
.cta:focus-visible,a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,[tabindex]:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.image,.video-media{display:block;inline-size:100%;max-inline-size:100%;block-size:auto;aspect-ratio:var(--media-ratio);object-fit:var(--media-fit);object-position:var(--media-x) var(--media-y)}.empty-image{padding:24px;background:#ecebe5}.foot{padding:26px clamp(18px,5vw,65px);font-size:12px;color:#536158;border-block-start:1px solid #e7e7df}.foot strong{display:block;color:#27342d}
[data-node]{--align:var(--a0);--dist:var(--dist0);--height:var(--h0);--gap:var(--g0);--flow:var(--f0);--display:var(--d0);--grid-count:var(--grid0);--vis-count:var(--vis0);--wrap-mode:var(--wrap0);--spacing:var(--space0);--icon-size:var(--icon0);--media-ratio:var(--image-ratio0);--media-fit:var(--image-fit0);--media-x:var(--image-x0);--media-y:var(--image-y0)}
@media(max-width:639px){[data-hide-0="true"]{display:none}}
@media(min-width:640px) and (max-width:1023px){[data-hide-1="true"]{display:none}}
@media(min-width:1024px){[data-hide-2="true"]{display:none}}
@media(min-width:640px){[data-node]{--align:var(--a1);--dist:var(--dist1);--height:var(--h1);--gap:var(--g1);--flow:var(--f1);--display:var(--d1);--grid-count:var(--grid1);--vis-count:var(--vis1);--wrap-mode:var(--wrap1);--spacing:var(--space1);--icon-size:var(--icon1);--media-ratio:var(--image-ratio1);--media-fit:var(--image-fit1);--media-x:var(--image-x1);--media-y:var(--image-y1)}}
@media(min-width:1024px){[data-node]{--align:var(--a2);--dist:var(--dist2);--height:var(--h2);--gap:var(--g2);--flow:var(--f2);--display:var(--d2);--grid-count:var(--grid2);--vis-count:var(--vis2);--wrap-mode:var(--wrap2);--spacing:var(--space2);--icon-size:var(--icon2);--media-ratio:var(--image-ratio2);--media-fit:var(--image-fit2);--media-x:var(--image-x2);--media-y:var(--image-y2)}}
.promo{min-height:180px}.promo-contained{max-width:1200px;margin-inline:auto}.announcement{text-align:center;background:#eaf4c8;padding:12px 20px;color:#213026;overflow-wrap:anywhere}
.spacer{min-height:var(--spacing);min-width:0}.divider{width:100%;height:var(--thickness);flex-shrink:0;background:currentColor;opacity:.45}.divider.vertical{width:var(--thickness);height:auto;min-height:32px;align-self:stretch}
.glyph-icon{font-size:var(--icon-size);line-height:1}.badge{font-weight:650;padding:4px 9px;border-radius:999px;background:#eaf4c8;color:#213026;overflow-wrap:anywhere}.badge-neutral{background:#f2f0ed}.badge-success{background:#d8f4e6}.plain-link{text-decoration:underline;overflow-wrap:anywhere}
.empty-layout{padding:14px;border:1px dashed #8c859d;border-radius:5px}
 .split-section,.gallery-section,.faq-section{max-width:1200px;margin-inline:auto;padding:clamp(20px,5vw,64px)}
.split-section{display:grid;grid-template-columns:minmax(0,1fr);gap:clamp(20px,4vw,48px);align-items:center;--split-ratio:var(--media-ratio)}
.split-media,.split-copy{min-width:0}.split-media .image{aspect-ratio:var(--split-ratio)}.split-copy{display:flex;flex-direction:column;align-items:flex-start;gap:16px}
.split-copy h2,.faq-section h2{font-size:clamp(24px,4vw,48px);line-height:1.12}
.gallery-section{display:grid;grid-template-columns:repeat(var(--grid-count),minmax(0,1fr));gap:var(--gap);align-items:start}.gallery-section>*{min-width:0}
.faq-section{display:grid;gap:12px;max-width:900px}.disclosure{border-bottom:1px solid #d3d5cd;width:100%}.disclosure summary{cursor:pointer;font-weight:650;padding:16px 0;overflow-wrap:anywhere}.disclosure-body{display:flex;flex-direction:column;gap:12px;padding:0 0 16px}
@media(min-width:640px){.split-section{grid-template-columns:repeat(2,minmax(0,1fr))}.split-section.media-end>.split-media{grid-column:2;grid-row:1}.split-section.media-end>.split-copy{grid-column:1;grid-row:1}}
.catalog-section{max-width:1200px;margin-inline:auto;padding:clamp(20px,5vw,64px);min-width:0}
.catalog-section h2{font-size:clamp(24px,4vw,48px);margin-bottom:20px}
.testimonials,.logo-list{display:grid;grid-template-columns:repeat(var(--grid-count),minmax(0,1fr));gap:var(--gap)}
.quote-card{margin:0;padding:24px;background:#eeeee7;border-radius:8px;color:#1c2924;min-width:0;overflow-wrap:anywhere}
.quote-card blockquote{margin:0;white-space:pre-line;font-size:1.1em}.quote-card figcaption{margin-top:12px;font-weight:650}
.logo-list .image{object-fit:contain;max-height:120px}
.spec-list{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);margin:0;gap:1px;background:#d3d5cd;overflow-wrap:anywhere}
.spec-list dt,.spec-list dd{margin:0;background:#f7f6f2;padding:12px}.spec-list dt{font-weight:650}
.table-scroll{overflow-x:auto;max-width:100%}.size-table{width:100%;border-collapse:collapse;text-align:start}.size-table caption{text-align:start;padding:8px}.size-table th,.size-table td{padding:10px;border:1px solid #d3d5cd;text-align:start;overflow-wrap:anywhere}
.button-group,.social-icons{display:flex;flex-wrap:wrap;gap:var(--gap);align-items:center;justify-content:var(--align);min-width:0}
.icon-button,.social-icons a,.social-icons span{display:inline-grid;place-items:center;min-width:44px;min-height:44px;background:#eaf4c8;color:#213026;border-radius:50%;text-decoration:none;font-weight:700}
.social-icons a,.social-icons span{font-size:var(--icon-size)}.icon-button{font-size:22px}
.rich-content{min-width:0;max-width:100%;overflow-wrap:anywhere;line-height:1.65}.rich-content>*+*{margin-top:12px}.rich-content h2,.rich-content h3{font-size:clamp(24px,4vw,44px);line-height:1.2}.rich-content a{text-decoration:underline}.rich-content ul,.rich-content ol{padding-inline-start:24px}
.marquee-block{width:100%;min-width:0;color:inherit}.marquee-window{overflow:hidden;max-width:100%;padding:12px 0;border-block:1px solid #d3d5cd}.marquee-track{display:flex;width:max-content;animation:marquee-scroll var(--duration) linear infinite}.marquee-items{display:flex;flex-shrink:0;gap:48px;padding-inline-end:48px;align-items:center}.marquee-items span{font-weight:650;white-space:nowrap}.marquee-pause:checked~.marquee-window .marquee-track,.marquee-block:focus-within .marquee-track,.marquee-block.pause-hover:hover .marquee-track{animation-play-state:paused}
@keyframes marquee-scroll{to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.marquee-track{animation:none;width:100%}.marquee-items{flex-wrap:wrap;gap:16px;padding:0;flex-shrink:1}.marquee-items span{white-space:normal;overflow-wrap:anywhere}.marquee-items.duplicate{display:none}}
.slider-section{padding:clamp(16px,4vw,48px);max-width:1200px;margin-inline:auto}.slide-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:16px;scroll-behavior:smooth}.slide-card{min-width:0;flex:0 0 100%;scroll-snap-align:start;padding:clamp(24px,5vw,64px);background:#eeeee7;display:flex;flex-direction:column;justify-content:center;gap:16px;min-height:260px}.slide-card .group{max-width:100%}.slide-controls{display:flex;align-items:center;justify-content:center;gap:16px}.slide-controls a{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid #8b958e;border-radius:50%;text-decoration:none}.slider-edit .slide-track{display:grid;overflow:visible}.slider-edit .slide-card{min-height:160px}
@media(prefers-reduced-motion:reduce){.slide-track{scroll-behavior:auto}}
.store-header,.store-footer{padding:20px clamp(16px,5vw,64px);background:#f7f6f2;color:#1c2924;min-width:0}.store-header{border-bottom:1px solid #d3d5cd}.sticky-header{position:sticky;top:0;z-index:20}
.header-main{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.store-logo{max-width:120px;max-height:64px;object-fit:contain}.store-header .brand,.store-footer .brand{overflow-wrap:anywhere}.desktop-nav,.mobile-nav nav,.store-footer nav{display:flex;gap:16px;flex-wrap:wrap;align-items:center}.desktop-nav a,.mobile-nav a,.store-footer a{color:inherit;overflow-wrap:anywhere}.mobile-nav{display:none;max-width:100%}.mobile-nav summary{cursor:pointer;padding:12px}.mobile-nav nav{padding:12px 0}.header-extras,.footer-extras{display:flex;flex-direction:column;gap:12px;min-width:0}.store-footer{display:grid;gap:16px;border-top:1px solid #d3d5cd}.store-footer small{color:inherit}
@media(max-width:1023px){.desktop-nav{display:none}.mobile-nav{display:block}}
.tab-set{display:flex;flex-wrap:wrap;gap:8px;min-width:0;width:100%}.tab-radio{position:absolute;opacity:0;width:1px;height:1px}.tab-label{order:0;padding:12px;cursor:pointer;border-bottom:2px solid transparent}.tab-radio:focus-visible+.tab-label{outline:2px solid currentColor}.tab-radio:checked+.tab-label{border-color:currentColor;font-weight:700}.tab-content{display:none;order:1;width:100%;min-width:0;padding:16px 0}.tab-radio:checked+.tab-label+.tab-content{display:block}.tab-panel{display:grid;gap:12px;min-width:0}.tab-edit{display:grid}.tab-edit .tab-panel{padding:12px;border:1px solid #d3d5cd}
.countdown{display:grid;gap:12px;text-align:center}.countdown-values{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}.countdown-values span{display:grid;min-width:64px;gap:4px}.countdown-values strong{font-size:clamp(22px,4vw,40px);font-variant-numeric:tabular-nums}.countdown-values small{font-size:12px}.popup-edit{padding:16px;border:1px solid #d3d5cd;display:grid;gap:12px}dialog{width:min(90vw,600px);max-height:85vh;overflow:auto;padding:24px;border:0;border-radius:12px}dialog::backdrop{background:#0008}dialog form{display:flex;justify-content:flex-end}dialog button,.help-tip button{min-height:44px;min-width:44px;cursor:pointer}dialog h2{margin-bottom:16px}.help-tip{position:relative;display:inline-flex;max-width:100%;flex-wrap:wrap}.tip-text{display:none;max-width:240px;background:#213026;color:white;padding:8px 12px;border-radius:5px;overflow-wrap:anywhere}.help-tip:hover .tip-text,.help-tip:focus-within .tip-text{display:block}.help-tip[data-dismissed] .tip-text{display:none}
.commerce-cards{display:grid;grid-template-columns:repeat(var(--grid-count),minmax(0,1fr));gap:16px}.commerce-card{min-inline-size:0;display:grid;align-content:start;gap:12px;overflow-wrap:anywhere}.commerce-carousel .commerce-cards{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}.commerce-carousel .commerce-card{flex:0 0 calc((100% - (var(--vis-count) - 1) * 16px) / var(--vis-count));scroll-snap-align:start}.featured-product .commerce-cards{grid-template-columns:1fr}.commerce-price{font-weight:700}.commerce-price del{font-weight:400;opacity:.7}.commerce-card button:disabled{opacity:.6;cursor:not-allowed}@media(max-width:639px){.commerce-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.featured-product .commerce-cards{grid-template-columns:1fr}}
.video-frame,.embed-placeholder{position:relative;inline-size:100%;aspect-ratio:var(--video-ratio,16 / 9);background:#ecebe5;display:grid;place-items:center;overflow:hidden}.studio-form{display:grid;gap:16px;max-inline-size:560px}.form-field{display:grid;gap:6px;min-inline-size:0}.form-field input,.form-field textarea,.form-field select{padding:10px 12px;border:1px solid #8b958e;border-radius:4px;font:inherit;min-block-size:44px;background:#fff;color:#1c2924}.form-checkbox{display:flex;align-items:center;gap:10px}.form-checkbox input{inline-size:20px;block-size:20px;min-block-size:0}.compare-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.compare-control{display:grid;gap:8px;margin-block-start:12px}.hotspot-list{display:grid;gap:8px;padding-inline-start:20px}.mega-menu{display:flex;flex-wrap:wrap;gap:16px;padding:16px clamp(16px,5vw,64px);background:#faf9f5;border-block-end:1px solid #d3d5cd}
.compare-stage{position:relative;overflow:hidden;border-radius:8px}.compare-after{display:block;width:100%}.compare-before{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:inset(0 calc(100% - var(--split,50%)) 0 0)}.compare-line{position:absolute;inset-block:0;left:var(--split,50%);width:2px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.25);pointer-events:none}
.variant-picker{display:grid;gap:8px}.variant-pills{display:flex;flex-wrap:wrap;gap:8px}.variant-pill{min-height:36px;padding:6px 14px;border:1px solid var(--cs-border,#d0d5dd);border-radius:999px;background:var(--cs-surface,#fff);color:inherit;cursor:pointer;font-size:13px}.variant-pill[aria-pressed="true"]{background:var(--cs-accent,#185adb);color:var(--cs-inv-text,#fff);border-color:transparent}.variant-pill:disabled{opacity:.45;cursor:not-allowed}.variant-select{padding:8px 12px;border:1px solid var(--cs-border,#d0d5dd);border-radius:6px;background:var(--cs-surface,#fff);color:inherit;min-height:40px}.qty-stepper{display:grid;gap:6px}.qty-controls{display:inline-flex;align-items:center;border:1px solid var(--cs-border,#d0d5dd);border-radius:6px;width:fit-content;overflow:hidden}.qty-controls button{width:36px;height:36px;border:0;background:transparent;cursor:pointer;font-size:16px}.qty-controls input{width:48px;text-align:center;border:0;border-inline:1px solid var(--cs-border,#d0d5dd);height:36px;background:transparent}
[data-node][data-has-color="true"].divider{background:var(--node-color)}
[draggable="true"][data-node]:hover{outline:1px dashed #005bd3;outline-offset:-1px}
[data-selected]{outline:2px solid #005bd3 !important;outline-offset:-2px}
[draggable="true"][data-node]{cursor:grab}
[data-drop-marker="inside"]{outline:3px solid #005bd3;outline-offset:-3px}
[data-drop-marker="before-y"]{box-shadow:inset 0 3px #005bd3}
[data-drop-marker="after-y"]{box-shadow:inset 0 -3px #005bd3}
[data-drop-marker="before-x"]{box-shadow:inset 3px 0 #005bd3}
[data-drop-marker="after-x"]{box-shadow:inset -3px 0 #005bd3}
[data-node]{--node-fs:var(--node-fs0);--node-pad:var(--node-pad0);--node-w:var(--node-w0)}
@media(min-width:640px){[data-node]{--node-fs:var(--node-fs1);--node-pad:var(--node-pad1);--node-w:var(--node-w1)}}
@media(min-width:1024px){[data-node]{--node-fs:var(--node-fs2);--node-pad:var(--node-pad2);--node-w:var(--node-w2)}}
[data-node][data-has-w="true"]{inline-size:var(--node-w);max-inline-size:100%}
[data-node][data-self-align="start"]{align-self:flex-start}
[data-node][data-self-align="center"]{align-self:center}
[data-node][data-self-align="end"]{align-self:flex-end}
[data-node][data-self-align="stretch"]{align-self:stretch}
.group,.custom{position:relative}
.badge-corner{position:absolute;z-index:3}
.corner-i-start{inset-inline-start:8px}.corner-i-end{inset-inline-end:8px}
.corner-b-start{inset-block-start:8px}.corner-b-end{inset-block-end:8px}
[data-node][data-scheme="base"]{background:var(--cs-surface);color:var(--cs-text)}
[data-node][data-scheme="inverse"]{background:var(--cs-inv-surface);color:var(--cs-inv-text)}
[data-node][data-scheme="accent"]{background:var(--cs-accent);color:var(--cs-inv-text)}
[data-node][data-tone="default"]{color:var(--cs-text)}
[data-node][data-tone="muted"]{color:var(--cs-muted)}
[data-node][data-tone="accent"]{color:var(--cs-accent)}
[data-node][data-text-align="start"]{text-align:start}
[data-node][data-text-align="center"]{text-align:center}
[data-node][data-text-align="end"]{text-align:end}
[data-node][data-typo="body"]{font-family:var(--cs-font-body)}
[data-node][data-typo="heading"]{font-family:var(--cs-font-heading)}
[data-node][data-typo="label"]{font-family:var(--cs-font-body);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
[data-node][data-font-weight="normal"]{font-weight:400}
[data-node][data-font-weight="medium"]{font-weight:500}
[data-node][data-font-weight="semibold"]{font-weight:600}
[data-node][data-font-weight="bold"]{font-weight:700}
[data-node][data-radius="none"]{border-radius:0}
[data-node][data-radius="sm"]{border-radius:4px}
[data-node][data-radius="md"]{border-radius:8px}
[data-node][data-radius="lg"]{border-radius:16px}
[data-node][data-radius="pill"]{border-radius:999px}
[data-node][data-shadow="none"]{box-shadow:none}
[data-node][data-shadow="sm"]{box-shadow:0 1px 3px rgba(16,24,40,.12)}
[data-node][data-shadow="md"]{box-shadow:0 8px 24px rgba(16,24,40,.14)}
[data-node][data-border="solid"]{border:var(--node-border-width,1px) solid var(--node-border-color,var(--cs-border,#d0d5dd))}
[data-node][data-has-surface="true"]{background:var(--node-surface)}
[data-node][data-has-color="true"]{color:var(--node-color)}
[data-node][data-has-fs="true"]{font-size:var(--node-fs)}
[data-node][data-has-pad="true"]{padding:var(--node-pad)}
`;

const interactiveRuntime = `<script>
(function(){
  const tick = () => document.querySelectorAll("[data-countdown]").forEach(el => {
    const remaining = Math.max(0, Math.ceil((Number(el.dataset.countdown) - Date.now()) / 1000));
    const target = el.querySelector(".countdown-values");
    if (!target) return;
    if (!remaining) { target.textContent = el.dataset.finished || "Offer ended"; return; }
    const values = [Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60];
    target.querySelectorAll("strong").forEach((part,i) => {part.textContent=String(values[i]).padStart(2,"0");});
  });
  if(document.querySelector("[data-countdown]")) {tick();setInterval(tick,1000);}
  document.addEventListener("click", event => {
    const opener=event.target.closest("[data-open-dialog]");
    if(opener){const dialog=document.getElementById(opener.dataset.openDialog);if(dialog instanceof HTMLDialogElement&&!dialog.open)dialog.showModal();}
  });
  document.querySelectorAll(".help-tip").forEach(tip=>{
    tip.addEventListener("keydown",event=>{if(event.key==="Escape")tip.setAttribute("data-dismissed","");});
    tip.addEventListener("focusout",()=>tip.removeAttribute("data-dismissed"));
    tip.addEventListener("mouseleave",()=>tip.removeAttribute("data-dismissed"));
  });
  document.querySelectorAll("[data-share-button]").forEach(btn=>{
    btn.addEventListener("click",async()=>{
      const url=location.href;
      if(navigator.share){try{await navigator.share({title:document.title,url});return;}catch{}}
      if(navigator.clipboard){try{await navigator.clipboard.writeText(url);btn.textContent="Copied";}catch{}}
    });
  });
  document.querySelectorAll("[data-compare-range]").forEach(input=>{
    input.addEventListener("input",()=>{
      const stage=input.closest(".before-after")?.querySelector(".compare-stage");
      if(stage instanceof HTMLElement)stage.style.setProperty("--split",input.value+"%");
    });
  });
  document.querySelectorAll("form[data-form-action]").forEach(form=>{
    form.addEventListener("submit",event=>{
      event.preventDefault();
      if(!(form instanceof HTMLFormElement))return;
      const status=form.querySelector(".form-status");
      if(!form.checkValidity()){form.reportValidity();return;}
      if(status)status.textContent=form.dataset.success||"Submitted";
      form.reset();
    });
  });
  document.querySelectorAll("[data-qty-step]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const input=btn.closest(".qty-controls")?.querySelector("input");
      if(!(input instanceof HTMLInputElement))return;
      const min=Number(input.min||1),max=Number(input.max||99),delta=Number(btn.getAttribute("data-qty-step")||1);
      input.value=String(Math.min(max,Math.max(min,(Number(input.value)||min)+delta)));
    });
  });
  document.querySelectorAll("[data-variant-id]").forEach(pill=>{
    pill.addEventListener("click",()=>{
      const wrap=pill.closest(".variant-pills");
      wrap?.querySelectorAll("[data-variant-id]").forEach(el=>el.setAttribute("aria-pressed",el===pill?"true":"false"));
      const priceEl=pill.closest(".commerce-card")?.querySelector(".commerce-price");
      const nextPrice=pill.getAttribute("data-variant-price");
      if(priceEl&&nextPrice)priceEl.textContent=nextPrice;
    });
  });
  document.querySelectorAll(".variant-select").forEach(sel=>{
    sel.addEventListener("change",()=>{
      if(!(sel instanceof HTMLSelectElement))return;
      const opt=sel.selectedOptions[0];
      const priceEl=sel.closest(".commerce-card")?.querySelector(".commerce-price");
      const nextPrice=opt?.getAttribute("data-variant-price");
      if(priceEl&&nextPrice)priceEl.textContent=nextPrice;
    });
  });
})();
</script>`;

export function renderStorefront(
  document: Document,
  options: Options = {},
): string {
  const theme = options.theme ?? document.theme ?? defaultTheme;
  const policy = options.editor
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https://images.unsplash.com; base-uri 'none'; form-action 'none'">`
    : "";
  const region = (name: keyof Document["regions"]) =>
    document.regions[name].map((node) => renderNode(node, options)).join("");
  const customHeader = document.regions.header.some(node => node.enabled && node.type === "header");
  const customFooter = document.regions.footer.some(node => node.enabled && node.type === "footer");
  const headerHtml = region("header");
  const bodyHtml = region("body");
  const footerHtml = region("footer");
  const needsRuntime = !options.editor && /data-countdown=|data-open-dialog=|class="help-tip"|data-share-button|data-compare-range|data-form-action|data-qty-step|data-variant-id|class="variant-select"/.test(headerHtml + bodyHtml + footerHtml);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${policy}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(options.title ?? "Fieldwork Supply")}</title><style>${themeCssVars(theme)}${css}</style></head><body>${customHeader ? "" : '<header class="top"><span class="brand">Fieldwork Supply</span><span>Outdoor goods</span></header>'}${headerHtml}<main>${bodyHtml}</main>${footerHtml}${customFooter ? "" : '<footer class="foot"><strong>Fieldwork Supply</strong>Equipment for being out there.</footer>'}${needsRuntime ? interactiveRuntime : ""}</body></html>`;
}
