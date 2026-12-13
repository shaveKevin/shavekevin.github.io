/**
 * TomoSeek Product Registry & Progressive Renderer
 *
 * Schema per product item (supports 0 -> 1 -> N products smoothly):
 * {
 *   id: "product-01",
 *   index: "01",                         // Specimen plate index when visual is null
 *   status: "building",                  // "live" | "beta" | "building"
 *   featured: true,                      // Featured spotlight slot
 *   name: { en: "...", zh: "..." },
 *   tagline: { en: "...", zh: "..." },
 *   summary: { en: "...", zh: "..." },
 *   tags: [{ en: "AI", zh: "AI" }],      // Verified category/attribute tags only
 *   platforms: [],                       // Only populate when confirmed (e.g. ["iOS", "macOS", "Web"])
 *   visual: null,                        // null -> Specimen Plate; or { src, alt: { en, zh } }
 *   actions: [
 *     {
 *       kind: "notify",                  // "primary" | "secondary" | "detail" | "appstore" | "googleplay" | "web" | "notify"
 *       label: { en: "...", zh: "..." },
 *       href: "#notify",
 *       external: false
 *     }
 *   ],
 *   supportUrl: null,                    // Optional product help URL
 *   privacyUrl: null                     // Optional product-specific privacy notice URL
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
        en: "First release in progress",
        zh: "首款产品正在研发中",
      },
      tagline: {
        en: "An AI-native tool built for clear thinking and everyday momentum.",
        zh: "一款面向日常思考与高效执行的原生 AI 工具。",
      },
      summary: {
        en: "We are shaping the first release under TomoSeek with an emphasis on speed, calm interaction, and practical utility. Product details and direct download links will publish here on launch day.",
        zh: "TomoSeek 首款产品正在紧锣密鼓地打磨，聚焦流畅速度、冷静交互与真实实用价值。正式发布后，产品详情与直接下载入口将第一时间在此上线。",
      },
      tags: [{ en: "AI", zh: "AI" }],
      platforms: [],
      visual: null,
      actions: [
        {
          kind: "notify",
          label: { en: "Get launch updates", zh: "获取上线通知" },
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
    live: { en: "Available", zh: "已上线", plate: "LIVE" },
    beta: { en: "Public Beta", zh: "公测中", plate: "PUBLIC BETA" },
    building: { en: "In Active Build", zh: "研发中", plate: "IN ACTIVE BUILD" },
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
    svg.setAttribute("class", "btn-arrow");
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

  function buildVisual(product) {
    if (product.visual && product.visual.src) {
      const wrap = el("div", "product-media");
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
      wrap.appendChild(img);
      return wrap;
    }

    const plate = el("div", "specimen-plate", { "aria-hidden": "true" });
    const top = el("div", "specimen-top");
    const code = el("span", "specimen-code");
    code.textContent = "TOMOSEEK / SPECIMEN";
    const statusInfo = STATUS_COPY[product.status] || STATUS_COPY.building;
    const beacon = el("span", "status-beacon");
    beacon.textContent = statusInfo.plate;
    top.appendChild(code);
    top.appendChild(beacon);

    const num = el("div", "specimen-num");
    num.textContent = product.index || "01";

    const foot = el("div", "specimen-foot");
    const left = el("span");
    left.textContent = "PORTAL RELEASE " + (product.index || "01");
    const right = el("span");
    right.textContent = "TOMOSEEK.COM";
    foot.appendChild(left);
    foot.appendChild(right);

    plate.appendChild(top);
    plate.appendChild(num);
    plate.appendChild(foot);
    return plate;
  }

  function buildProductArticle(product, layoutClass) {
    const article = el("article", layoutClass, {
      id: "product-" + product.id,
      "data-reveal": "",
    });
    article.appendChild(buildVisual(product));

    const body = el("div", "product-body");
    const content = el("div");

    const kicker = el("div", "product-kicker");
    const statusInfo = STATUS_COPY[product.status] || STATUS_COPY.building;
    const statusTag = el(
      "span",
      "tag " + (product.status === "live" ? "tag-live" : "tag-status")
    );
    statusTag.appendChild(biSpan(statusInfo));
    kicker.appendChild(statusTag);

    (product.tags || []).forEach((t) => {
      const tag = el("span", "tag");
      tag.appendChild(biSpan(t));
      kicker.appendChild(tag);
    });

    (product.platforms || []).forEach((p) => {
      const pTag = el("span", "tag");
      pTag.textContent = p;
      kicker.appendChild(pTag);
    });

    const title = el("h3", "product-title");
    title.appendChild(biSpan(product.name));

    const tagline = el("p", "product-tagline");
    tagline.appendChild(biSpan(product.tagline));

    const summary = el("p", "product-summary");
    summary.appendChild(biSpan(product.summary));

    content.appendChild(kicker);
    content.appendChild(title);
    content.appendChild(tagline);
    content.appendChild(summary);
    body.appendChild(content);

    const actionsWrap = el("div", "product-actions");
    (product.actions || []).forEach((act, idx) => {
      const isPrimary =
        idx === 0 ||
        act.kind === "primary" ||
        act.kind === "appstore" ||
        act.kind === "googleplay" ||
        act.kind === "web" ||
        act.kind === "notify";
      const linkAttrs = { href: act.href };
      if (act.external) {
        linkAttrs.target = "_blank";
        linkAttrs.rel = "noopener noreferrer";
      }
      if (act.kind === "notify") {
        linkAttrs["data-focus-notify"] = "";
      }
      const btn = el(
        "a",
        "btn " + (isPrimary ? "btn-primary" : "btn-ghost"),
        linkAttrs
      );
      btn.appendChild(biSpan(act.label));
      if (isPrimary) btn.appendChild(arrowSvg());
      actionsWrap.appendChild(btn);
    });

    if (product.supportUrl || product.privacyUrl) {
      const aux = el("div", "product-aux-links");
      if (product.supportUrl) {
        const sLink = el("a", null, { href: product.supportUrl });
        sLink.appendChild(biSpan({ en: "Support", zh: "支持" }));
        aux.appendChild(sLink);
      }
      if (product.privacyUrl) {
        const pLink = el("a", null, { href: product.privacyUrl });
        pLink.appendChild(biSpan({ en: "Privacy", zh: "隐私" }));
        aux.appendChild(pLink);
      }
      actionsWrap.appendChild(aux);
    }

    body.appendChild(actionsWrap);
    article.appendChild(body);
    return article;
  }

  function renderProducts() {
    const root = document.getElementById("products-root");
    if (!root) return;

    const liveItems = PRODUCTS.filter(
      (p) => p.status === "live" || p.status === "beta"
    );
    const buildingItems = PRODUCTS.filter((p) => p.status === "building");

    // 0 -> 1 -> N layout rules
    const frag = document.createDocumentFragment();

    if (liveItems.length === 0) {
      // 0 live: render primary building spotlight
      const spotlight = buildingItems.find((p) => p.featured) || buildingItems[0];
      if (spotlight) {
        frag.appendChild(buildProductArticle(spotlight, "product-spotlight"));
      }
    } else if (liveItems.length === 1) {
      // 1 live: promote live product to spotlight; show building item subtly if needed
      frag.appendChild(buildProductArticle(liveItems[0], "product-spotlight"));
    } else {
      // 2+ live: responsive multi-card grid (featured spans full width when odd)
      const grid = el("div", "products-grid-multi");
      const sorted = [...liveItems].sort(
        (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      );
      sorted.forEach((item, idx) => {
        const spanFull = idx === 0 && item.featured && sorted.length % 2 === 1;
        grid.appendChild(
          buildProductArticle(
            item,
            spanFull ? "product-spotlight product-card-featured" : "product-card"
          )
        );
      });
      frag.appendChild(grid);

      // Hide pre-launch Focus Areas when 2+ live products are shipping
      const focusAreas = document.getElementById("focus-areas");
      if (focusAreas) focusAreas.hidden = true;
    }

    root.innerHTML = "";
    root.appendChild(frag);
  }

  window.TOMOSEEK_RENDER_PRODUCTS = renderProducts;
  renderProducts();
})();
