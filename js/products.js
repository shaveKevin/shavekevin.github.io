/**
 * TomoSeek Product Registry & Editorial Ledger Renderer
 *
 * Schema per product item (supports 0 -> 1 -> N releases):
 * {
 *   id: "product-01",
 *   index: "01",
 *   status: "building",                  // "live" | "beta" | "building"
 *   featured: true,
 *   name: { en: "...", zh: "..." },
 *   tagline: { en: "...", zh: "..." },
 *   summary: { en: "...", zh: "..." },
 *   tags: [{ en: "AI", zh: "AI" }],
 *   platforms: [],                       // Populate when confirmed (e.g. ["iOS", "macOS", "Web"])
 *   visual: null,                        // Optional { src, alt: { en, zh } }
 *   actions: [
 *     {
 *       kind: "notify",                  // "primary" | "secondary" | "detail" | "appstore" | "googleplay" | "web" | "notify"
 *       label: { en: "...", zh: "..." },
 *       href: "#notify",
 *       external: false
 *     }
 *   ],
 *   supportUrl: null,
 *   privacyUrl: null
 * }
 */
(() => {
  const PRODUCTS = [
    {
      id: "product-01",
      index: "01",
      status: "building",
      featured: true,
      name: {
        en: "First release",
        zh: "首款产品",
      },
      tagline: {
        en: "An AI tool built to make everyday thinking and work noticeably lighter.",
        zh: "一款让日常思考与工作明显变轻的 AI 工具。",
      },
      summary: {
        en: "Currently in private development. Once ready, product details and direct download links will appear right here.",
        zh: "目前正在内部打磨中。就绪后，产品介绍与直接下载入口会第一时间发布在这里。",
      },
      tags: [{ en: "AI", zh: "AI" }],
      platforms: [],
      visual: null,
      actions: [
        {
          kind: "notify",
          label: { en: "Get notified", zh: "获取上线通知" },
          href: "#notify",
          external: false,
        },
      ],
      supportUrl: null,
      privacyUrl: null,
    },
  ];

  window.TOMOSEEK_PRODUCTS = PRODUCTS;

  const STATUS_COPY = {
    live: { en: "Available", zh: "已发布" },
    beta: { en: "Beta", zh: "公测中" },
    building: { en: "In development", zh: "研发中" },
  };

  function el(tag, className, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        if (attrs[k] !== null && attrs[k] !== undefined) {
          node.setAttribute(k, attrs[k]);
        }
      });
    }
    return node;
  }

  function biSpan(copy) {
    const frag = document.createDocumentFragment();
    const en = el("span", null, { "data-en": "" });
    en.textContent = copy.en;
    const zh = el("span", null, { "data-zh": "" });
    zh.textContent = copy.zh;
    frag.appendChild(en);
    frag.appendChild(zh);
    return frag;
  }

  function arrowSvg() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "link-arrow");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M3.5 8h9m0 0L8.75 4.25M12.5 8l-3.75 3.75");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
    return svg;
  }

  function buildRow(product, seqIndex) {
    const hasMedia = Boolean(product.visual && product.visual.src);
    const row = el(
      "article",
      "product-row" + (hasMedia ? " product-row-has-media" : ""),
      { id: "product-" + product.id, "data-reveal": "" }
    );

    const idx = el("div", "product-idx");
    idx.textContent = product.index || String(seqIndex + 1).padStart(2, "0");
    row.appendChild(idx);

    if (hasMedia) {
      const thumb = el("div", "product-thumb");
      const img = el("img", null, {
        src: product.visual.src,
        alt: product.visual.alt ? product.visual.alt.en : product.name.en,
        loading: "lazy",
        decoding: "async",
      });
      if (product.visual.alt) {
        img.setAttribute("data-alt-en", product.visual.alt.en);
        img.setAttribute("data-alt-zh", product.visual.alt.zh);
      }
      thumb.appendChild(img);
      row.appendChild(thumb);
    }

    const main = el("div", "product-main");
    const headLine = el("div", "product-head-line");
    const name = el("h3", "product-name");
    name.appendChild(biSpan(product.name));
    headLine.appendChild(name);

    const statusInfo = STATUS_COPY[product.status] || STATUS_COPY.building;
    const status = el(
      "span",
      "product-status" + (product.status === "live" ? " product-status-live" : "")
    );
    status.appendChild(biSpan(statusInfo));
    headLine.appendChild(status);
    main.appendChild(headLine);

    const tagline = el("p", "product-tagline");
    tagline.appendChild(biSpan(product.tagline));
    main.appendChild(tagline);

    const summary = el("p", "product-summary");
    summary.appendChild(biSpan(product.summary));
    main.appendChild(summary);

    const metaItems = [];
    (product.tags || []).forEach((t) => metaItems.push({ bi: t }));
    (product.platforms || []).forEach((p) => metaItems.push({ raw: p }));

    if (metaItems.length) {
      const meta = el("div", "product-meta-line");
      metaItems.forEach((m, i) => {
        if (i > 0) {
          const sep = el("span", null, { "aria-hidden": "true" });
          sep.textContent = "·";
          meta.appendChild(sep);
        }
        const span = el("span");
        if (m.bi) span.appendChild(biSpan(m.bi));
        else span.textContent = m.raw;
        meta.appendChild(span);
      });
      main.appendChild(meta);
    }

    row.appendChild(main);

    const actionsCol = el("div", "product-row-actions");
    (product.actions || []).forEach((act) => {
      const attrs = { href: act.href };
      if (act.external) {
        attrs.target = "_blank";
        attrs.rel = "noopener noreferrer";
      }
      if (act.kind === "notify") {
        attrs["data-focus-notify"] = "";
      }
      const link = el("a", "text-link", attrs);
      link.appendChild(biSpan(act.label));
      link.appendChild(arrowSvg());
      actionsCol.appendChild(link);
    });

    if (product.supportUrl || product.privacyUrl) {
      const aux = el("div", "product-aux");
      if (product.supportUrl) {
        const s = el("a", null, { href: product.supportUrl });
        s.appendChild(biSpan({ en: "Support", zh: "支持" }));
        aux.appendChild(s);
      }
      if (product.privacyUrl) {
        const p = el("a", null, { href: product.privacyUrl });
        p.appendChild(biSpan({ en: "Privacy", zh: "隐私" }));
        aux.appendChild(p);
      }
      actionsCol.appendChild(aux);
    }

    row.appendChild(actionsCol);
    return row;
  }

  function renderProducts() {
    const root = document.getElementById("products-root");
    if (!root) return;

    const live = PRODUCTS.filter((p) => p.status === "live" || p.status === "beta");
    const building = PRODUCTS.filter((p) => p.status === "building");
    const ordered = live.length
      ? [...live.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))), ...building]
      : building;

    const frag = document.createDocumentFragment();
    ordered.forEach((item, i) => frag.appendChild(buildRow(item, i)));

    root.innerHTML = "";
    root.appendChild(frag);
  }

  window.TOMOSEEK_RENDER_PRODUCTS = renderProducts;
  renderProducts();
})();
