/**
 * TomoSeek Product Registry & Kinetic Showcase Renderer (0 -> 1 -> N)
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
        zh: "一款让日常思考与工作明显变轻的原生 AI 工具。",
      },
      summary: {
        en: "Currently in private development. Once ready, product details and direct download links will publish right here.",
        zh: "目前正在内部打磨中。就绪后，产品详情与直接下载入口会第一时间发布在这里。",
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

  function buildVisual(product, seqIndex) {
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

    const stage = el("div", "wave-stage", { "aria-hidden": "true" });
    const canvas = el("canvas", "wave-canvas", {
      "data-wave-canvas": "",
      width: "600",
      height: "420",
    });
    const idx = el("div", "wave-index-overlay");
    idx.textContent = product.index || String(seqIndex + 1).padStart(2, "0");
    stage.appendChild(canvas);
    stage.appendChild(idx);
    return stage;
  }

  function buildArticle(product, layoutClass, seqIndex) {
    const article = el("article", layoutClass, {
      id: "product-" + product.id,
      "data-reveal": "",
    });
    article.appendChild(buildVisual(product, seqIndex));

    const panel = el("div", "product-panel");
    const top = el("div");

    const meta = el("div", "product-meta-top");
    const statusInfo = STATUS_COPY[product.status] || STATUS_COPY.building;
    const statusSpan = el("span", "status-inline");
    statusSpan.appendChild(biSpan(statusInfo));
    meta.appendChild(statusSpan);

    (product.tags || []).forEach((t) => {
      const sep = el("span", null, { "aria-hidden": "true" });
      sep.textContent = "/";
      meta.appendChild(sep);
      const span = el("span");
      span.appendChild(biSpan(t));
      meta.appendChild(span);
    });

    (product.platforms || []).forEach((p) => {
      const sep = el("span", null, { "aria-hidden": "true" });
      sep.textContent = "/";
      meta.appendChild(sep);
      const span = el("span");
      span.textContent = p;
      meta.appendChild(span);
    });

    const name = el("h3", "product-name");
    name.appendChild(biSpan(product.name));

    const tagline = el("p", "product-tagline");
    tagline.appendChild(biSpan(product.tagline));

    const summary = el("p", "product-summary");
    summary.appendChild(biSpan(product.summary));

    top.appendChild(meta);
    top.appendChild(name);
    top.appendChild(tagline);
    top.appendChild(summary);
    panel.appendChild(top);

    const foot = el("div", "product-panel-foot");
    (product.actions || []).forEach((act, idx) => {
      const isPrimary = idx === 0;
      const attrs = { href: act.href };
      if (isPrimary) attrs["data-magnetic"] = "";
      if (act.external) {
        attrs.target = "_blank";
        attrs.rel = "noopener noreferrer";
      }
      if (act.kind === "notify") attrs["data-focus-notify"] = "";
      const link = el("a", isPrimary ? "btn btn-primary" : "btn btn-outline", attrs);
      link.appendChild(biSpan(act.label));
      link.appendChild(arrowSvg());
      foot.appendChild(link);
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
      foot.appendChild(aux);
    }

    panel.appendChild(foot);
    article.appendChild(panel);
    return article;
  }

  function renderProducts() {
    const root = document.getElementById("products-root");
    if (!root) return;

    const live = PRODUCTS.filter((p) => p.status === "live" || p.status === "beta");
    const building = PRODUCTS.filter((p) => p.status === "building");
    const frag = document.createDocumentFragment();

    if (live.length <= 1) {
      const mainItem = live[0] || building.find((p) => p.featured) || building[0];
      if (mainItem) {
        frag.appendChild(buildArticle(mainItem, "product-feature", 0));
      }
    } else {
      const grid = el("div", "products-grid-multi");
      const sorted = [...live].sort(
        (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      );
      sorted.forEach((item, idx) => {
        const spanFull = idx === 0 && item.featured && sorted.length % 2 === 1;
        grid.appendChild(
          buildArticle(
            item,
            spanFull ? "product-feature product-card-span" : "product-card-compact",
            idx
          )
        );
      });
      frag.appendChild(grid);
    }

    root.innerHTML = "";
    root.appendChild(frag);
  }

  window.TOMOSEEK_RENDER_PRODUCTS = renderProducts;
  renderProducts();
})();
