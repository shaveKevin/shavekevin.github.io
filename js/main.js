(() => {
  const html = document.documentElement;
  const LANG_KEY = "tomoseek-lang";

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function currentLang() {
    return html.dataset.lang === "zh" ? "zh" : "en";
  }

  // =========================================================================
  // 1. Declarative Bilingual Engine
  // =========================================================================
  const nav = document.querySelector(".nav");
  const menuBtn = document.querySelector("[data-menu]");

  function syncMenuAria() {
    if (!menuBtn || !nav) return;
    const isOpen = nav.classList.contains("is-open");
    const zh = currentLang() === "zh";
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    const label = isOpen
      ? zh
        ? menuBtn.getAttribute("data-aria-close-zh") || "关闭菜单"
        : menuBtn.getAttribute("data-aria-close-en") || "Close menu"
      : zh
        ? menuBtn.getAttribute("data-aria-open-zh") || "打开菜单"
        : menuBtn.getAttribute("data-aria-open-en") || "Open menu";
    menuBtn.setAttribute("aria-label", label);
  }

  function applyLang(lang, persist) {
    const normalized = lang === "zh" ? "zh" : "en";
    html.dataset.lang = normalized;
    html.lang = normalized === "zh" ? "zh-CN" : "en";
    if (persist) storageSet(LANG_KEY, normalized);

    const titleAttr = normalized === "zh" ? "data-title-zh" : "data-title-en";
    const nextTitle = html.getAttribute(titleAttr);
    if (nextTitle) document.title = nextTitle;

    const ariaAttr = normalized === "zh" ? "data-aria-zh" : "data-aria-en";
    document.querySelectorAll("[data-aria-en][data-aria-zh]").forEach((node) => {
      const val = node.getAttribute(ariaAttr);
      if (val) node.setAttribute("aria-label", val);
    });

    const altAttr = normalized === "zh" ? "data-alt-zh" : "data-alt-en";
    document.querySelectorAll("[data-alt-en][data-alt-zh]").forEach((img) => {
      const val = img.getAttribute(altAttr);
      if (val) img.setAttribute("alt", val);
    });

    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-set-lang") === normalized;
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    syncMenuAria();
  }

  const stored = storageGet(LANG_KEY);
  const initialLang =
    stored === "zh" || stored === "en"
      ? stored
      : html.dataset.lang === "zh"
        ? "zh"
        : (navigator.language || "").toLowerCase().startsWith("zh")
          ? "zh"
          : "en";
  applyLang(initialLang, false);

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-set-lang");
      if (target && target !== currentLang()) {
        applyLang(target, true);
      }
    });
  });

  // =========================================================================
  // 2. Year Calibration & Sticky Header
  // =========================================================================
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = year;
  });

  const header = document.querySelector(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // =========================================================================
  // 3. Mobile Navigation Drawer
  // =========================================================================
  function closeMenu(restoreFocus) {
    if (!nav || !nav.classList.contains("is-open")) return;
    nav.classList.remove("is-open");
    syncMenuAria();
    if (restoreFocus && menuBtn) menuBtn.focus();
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      nav.classList.toggle("is-open");
      syncMenuAria();
    });

    nav.querySelectorAll(".nav-links a").forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    document.addEventListener("click", (e) => {
      if (header && !header.contains(e.target)) closeMenu(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu(true);
    });

    const wideMq = window.matchMedia("(min-width: 861px)");
    const onWideChange = (ev) => {
      if (ev.matches) closeMenu(false);
    };
    if (wideMq.addEventListener) wideMq.addEventListener("change", onWideChange);
    else if (wideMq.addListener) wideMq.addListener(onWideChange);
  }

  // =========================================================================
  // 4. Smooth Focus for #notify & Copy Email Toast
  // =========================================================================
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-focus-notify]");
    if (!trigger) return;
    const target = document.getElementById("notify");
    if (!target) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    window.setTimeout(
      () => target.focus({ preventScroll: true }),
      reduce ? 0 : 350
    );
  });

  const toastEl = document.getElementById("site-toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2600);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    let resetTimer = null;
    const defaultEn = btn.querySelector("[data-copy-default][data-en]");
    const defaultZh = btn.querySelector("[data-copy-default][data-zh]");
    const doneEn = btn.querySelector("[data-copy-done][data-en]");
    const doneZh = btn.querySelector("[data-copy-done][data-zh]");

    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-copy-email") || "hello@tomoseek.com";
      const ok = await copyText(email);
      const zh = currentLang() === "zh";

      if (ok) {
        if (defaultEn && doneEn) {
          defaultEn.hidden = true;
          doneEn.hidden = false;
        }
        if (defaultZh && doneZh) {
          defaultZh.hidden = true;
          doneZh.hidden = false;
        }
        showToast(zh ? `已复制 ${email}` : `Copied ${email}`);
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          if (defaultEn && doneEn) {
            defaultEn.hidden = false;
            doneEn.hidden = true;
          }
          if (defaultZh && doneZh) {
            defaultZh.hidden = false;
            doneZh.hidden = true;
          }
        }, 2000);
      } else {
        showToast(zh ? `请手动复制：${email}` : `Please copy manually: ${email}`);
      }
    });
  });

  // =========================================================================
  // 5. Widescreen Optical Orbital Horizon Canvas (Pure Light & Geometry)
  // =========================================================================
  const canvas = document.getElementById("horizon-canvas");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    let w = 1120;
    let h = 490;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let inView = true;
    let startTime = null;
    let elapsed = 0;

    // Subtle organic pointer light drift along horizon
    let targetShift = 0;
    let currentShift = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMq.matches || rafId === null) draw(elapsed);
    }

    function draw(ms) {
      const t = ms * 0.001;
      currentShift += (targetShift - currentShift) * 0.04;

      // 1. Deep Space Silk Base (#071A45 -> #030B1F)
      const bgGrad = ctx.createLinearGradient(0, 0, w * 0.8, h);
      bgGrad.addColorStop(0, "#051230");
      bgGrad.addColorStop(0.55, "#071A45");
      bgGrad.addColorStop(1, "#030A1C");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Giant planetary limb geometry positioned beneath canvas
      const cx = w * (0.52 + currentShift * 0.08);
      const R = Math.max(w, h) * 1.18;
      const cy = h * 0.72 + R;

      // 2. Dawn Light Bloom breaking over the horizon ("Bring tomorrow into today")
      const dawnAngle = -Math.PI / 2 + Math.sin(t * 0.22) * 0.1 + currentShift * 0.18;
      const dx = cx + Math.cos(dawnAngle) * R;
      const dy = cy + Math.sin(dawnAngle) * R;

      const outerBloom = ctx.createRadialGradient(dx, dy, 0, dx, dy, w * 0.56);
      outerBloom.addColorStop(0, "rgba(0, 229, 204, 0.26)");
      outerBloom.addColorStop(0.24, "rgba(0, 102, 255, 0.34)");
      outerBloom.addColorStop(0.58, "rgba(0, 102, 255, 0.08)");
      outerBloom.addColorStop(1, "rgba(7, 26, 69, 0)");
      ctx.fillStyle = outerBloom;
      ctx.fillRect(0, 0, w, h);

      // 3. Concentric Precision Celestial Arcs (ultra-fine gallery hairlines)
      const arcOffsets = [0, 44, 108, 192];
      arcOffsets.forEach((offset, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, R + offset, -Math.PI * 0.85, -Math.PI * 0.15);
        if (idx === 0) {
          // Razor-sharp illuminated horizon rim
          const rimGrad = ctx.createLinearGradient(dx - w * 0.42, dy, dx + w * 0.42, dy);
          rimGrad.addColorStop(0, "rgba(0, 102, 255, 0.05)");
          rimGrad.addColorStop(0.32, "rgba(0, 102, 255, 0.75)");
          rimGrad.addColorStop(0.5, "rgba(0, 229, 204, 0.98)");
          rimGrad.addColorStop(0.68, "rgba(0, 102, 255, 0.75)");
          rimGrad.addColorStop(1, "rgba(0, 102, 255, 0.05)");
          ctx.strokeStyle = rimGrad;
          ctx.lineWidth = 1.6;
        } else {
          ctx.strokeStyle = `rgba(180, 212, 255, ${(0.15 - idx * 0.032).toFixed(3)})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      });

      // 4. Sweeping -28deg Signature Ecliptic Curve across the canvas
      ctx.save();
      ctx.translate(w * 0.5, h * 0.54);
      ctx.rotate((-18 * Math.PI) / 180);
      const rx = w * 0.48;
      const ry = h * 0.42;

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(140, 190, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Luminous transit beacon gliding smoothly along the ecliptic arc
      const bAngle = -0.58 + t * 0.22;
      const bx = Math.cos(bAngle) * rx;
      const by = Math.sin(bAngle) * ry;

      // Delicate fading orbital light wake
      for (let i = 18; i >= 1; i--) {
        const frac = i / 18;
        const a0 = bAngle - frac * 0.46;
        const a1 = bAngle - ((i - 1) / 18) * 0.46;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * rx, Math.sin(a0) * ry);
        ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * ry);
        ctx.strokeStyle = `rgba(0, 229, 204, ${((1 - frac) * 0.7).toFixed(3)})`;
        ctx.lineWidth = (1 - frac * 0.7) * 2.2;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      const bGlow = ctx.createRadialGradient(bx, by, 0, bx, by, 26);
      bGlow.addColorStop(0, "rgba(0, 229, 204, 0.85)");
      bGlow.addColorStop(0.35, "rgba(0, 102, 255, 0.35)");
      bGlow.addColorStop(1, "rgba(0, 102, 255, 0)");
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(bx, by, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Dark Planetary Body Mask below the Horizon Rim (clean architectural silhouette)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
      const planetGrad = ctx.createLinearGradient(0, dy, 0, h);
      planetGrad.addColorStop(0, "#051332");
      planetGrad.addColorStop(0.35, "#040D24");
      planetGrad.addColorStop(1, "#020817");
      ctx.fillStyle = planetGrad;
      ctx.fill();
      ctx.restore();

      // 6. Sharp Optical Specular Highlight at Dawn Apex
      const apexGlow = ctx.createRadialGradient(dx, dy, 0, dx, dy, 46);
      apexGlow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      apexGlow.addColorStop(0.22, "rgba(0, 229, 204, 0.58)");
      apexGlow.addColorStop(0.6, "rgba(0, 102, 255, 0.16)");
      apexGlow.addColorStop(1, "rgba(0, 102, 255, 0)");
      ctx.fillStyle = apexGlow;
      ctx.beginPath();
      ctx.arc(dx, dy, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    function tick(now) {
      if (startTime === null) startTime = now;
      elapsed += Math.min(now - startTime, 48);
      startTime = now;
      draw(elapsed);
      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      startTime = null;
    }

    function start() {
      if (reduceMq.matches || !inView || document.hidden || rafId !== null) return;
      startTime = null;
      rafId = window.requestAnimationFrame(tick);
    }

    if (finePointer && !reduceMq.matches) {
      canvas.addEventListener(
        "pointermove",
        (e) => {
          const rect = canvas.getBoundingClientRect();
          targetShift = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        },
        { passive: true }
      );
      canvas.addEventListener("pointerleave", () => {
        targetShift = 0;
      });
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0] ? entries[0].isIntersecting : true;
          if (inView) start();
          else stop();
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    window.addEventListener("resize", resize, { passive: true });
    if (reduceMq.addEventListener) {
      reduceMq.addEventListener("change", () => {
        if (reduceMq.matches) {
          stop();
          draw(elapsed);
        } else {
          start();
        }
      });
    }

    resize();
    if (reduceMq.matches) draw(0);
    else start();
  }

  // =========================================================================
  // 6. Subtle Progressive Scroll Reveal
  // =========================================================================
  const revealNodes = document.querySelectorAll("[data-reveal]");
  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (revealNodes.length) {
    if (!prefersReduced && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
      );
      revealNodes.forEach((node) => io.observe(node));
    } else {
      revealNodes.forEach((node) => node.classList.add("is-in"));
    }
  }
})();
