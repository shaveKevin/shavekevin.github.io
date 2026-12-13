(() => {
  const html = document.documentElement;
  const STORAGE_KEY = "tomoseek-lang";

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
  // 1. Declarative Bilingual Synchronization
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

    if (persist) {
      storageSet(STORAGE_KEY, normalized);
    }

    const titleAttr = normalized === "zh" ? "data-title-zh" : "data-title-en";
    const nextTitle = html.getAttribute(titleAttr);
    if (nextTitle) {
      document.title = nextTitle;
    }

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

  // Initialize language from <head> pre-hydrated dataset or fallback
  const stored = storageGet(STORAGE_KEY);
  const initialLang =
    stored === "zh" || stored === "en"
      ? stored
      : html.dataset.lang === "zh"
        ? "zh"
        : (navigator.language || "").toLowerCase().startsWith("zh")
          ? "zh"
          : "en";
  applyLang(initialLang, false);

  // Idempotent segmented language buttons
  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-set-lang");
      if (target && target !== currentLang()) {
        applyLang(target, true);
      }
    });
  });

  // =========================================================================
  // 2. Footer Year Calibration
  // =========================================================================
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = year;
  });

  // =========================================================================
  // 3. Sticky Header Scrolled State
  // =========================================================================
  const header = document.querySelector(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // =========================================================================
  // 4. Mobile Navigation Drawer (full closure & a11y lifecycle)
  // =========================================================================
  function closeMenu(restoreFocus) {
    if (!nav || !nav.classList.contains("is-open")) return;
    nav.classList.remove("is-open");
    syncMenuAria();
    if (restoreFocus && menuBtn) {
      menuBtn.focus();
    }
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      nav.classList.toggle("is-open");
      syncMenuAria();
    });

    // Close when clicking any link inside drawer
    nav.querySelectorAll(".nav-links a").forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    // Close when clicking outside header
    document.addEventListener("click", (e) => {
      if (header && !header.contains(e.target)) {
        closeMenu(false);
      }
    });

    // Close on Escape and restore focus
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMenu(true);
      }
    });

    // Reset state when crossing desktop breakpoint
    const wideMq = window.matchMedia("(min-width: 861px)");
    const onWideChange = (ev) => {
      if (ev.matches) closeMenu(false);
    };
    if (wideMq.addEventListener) {
      wideMq.addEventListener("change", onWideChange);
    } else if (wideMq.addListener) {
      wideMq.addListener(onWideChange);
    }
  }

  // =========================================================================
  // 5. Smooth Focus for #notify Anchor CTAs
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
      () => {
        target.focus({ preventScroll: true });
      },
      reduce ? 0 : 350
    );
  });

  // =========================================================================
  // 6. Accessible Toast & Clipboard Copy (with graceful fallback)
  // =========================================================================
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
        // Fall through to legacy fallback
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
        showToast(
          zh ? `请手动复制：${email}` : `Please copy manually: ${email}`
        );
      }
    });
  });

  // =========================================================================
  // 7. Precision Parametric Orbital Engine (Hero SVG)
  // =========================================================================
  const orbitRoot = document.getElementById("hero-orbit");
  const eclipticDot = document.getElementById("orbit-beacon-ecliptic");
  const eclipticHalo = document.getElementById("orbit-halo-ecliptic");
  const outerDot = document.getElementById("orbit-beacon-outer");

  if (orbitRoot && eclipticDot && outerDot) {
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const CX = 200;
    const CY = 200;
    const RX = 164;
    const RY = 64;
    const TILT = (-28 * Math.PI) / 180;
    const COS_T = Math.cos(TILT);
    const SIN_T = Math.sin(TILT);
    const R_OUTER = 146;

    // Golden static starting angles (upper-right apsis + balanced counter-beacon)
    const START_ECLIPTIC = -0.18;
    const START_OUTER = 2.48;
    const ECLIPTIC_SPEED = (Math.PI * 2) / 30000; // 30s full orbit
    const OUTER_SPEED = -(Math.PI * 2) / 48000;   // 48s slow counter-orbit

    let rafId = null;
    let inView = true;
    let startTime = null;
    let elapsedOffset = 0;

    function placeBeacons(elapsedMs) {
      const tE = START_ECLIPTIC + elapsedMs * ECLIPTIC_SPEED;
      const lx = RX * Math.cos(tE);
      const ly = RY * Math.sin(tE);
      const ex = CX + lx * COS_T - ly * SIN_T;
      const ey = CY + lx * SIN_T + ly * COS_T;
      const depthScale = 1 + 0.1 * Math.sin(tE);

      eclipticDot.setAttribute("cx", ex.toFixed(2));
      eclipticDot.setAttribute("cy", ey.toFixed(2));
      eclipticDot.setAttribute("r", (5.2 * depthScale).toFixed(2));

      if (eclipticHalo) {
        eclipticHalo.setAttribute("cx", ex.toFixed(2));
        eclipticHalo.setAttribute("cy", ey.toFixed(2));
        eclipticHalo.setAttribute("r", (11 * depthScale).toFixed(2));
      }

      const tO = START_OUTER + elapsedMs * OUTER_SPEED;
      const ox = CX + R_OUTER * Math.cos(tO);
      const oy = CY + R_OUTER * Math.sin(tO);
      outerDot.setAttribute("cx", ox.toFixed(2));
      outerDot.setAttribute("cy", oy.toFixed(2));
    }

    function tick(now) {
      if (startTime === null) startTime = now;
      const elapsed = elapsedOffset + (now - startTime);
      placeBeacons(elapsed);
      rafId = window.requestAnimationFrame(tick);
    }

    function stopOrbit() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (startTime !== null) {
        elapsedOffset += performance.now() - startTime;
        startTime = null;
      }
    }

    function startOrbit() {
      if (reduceMq.matches || !inView || document.hidden || rafId !== null) return;
      startTime = null;
      rafId = window.requestAnimationFrame(tick);
    }

    // Set exact golden static coordinates immediately
    placeBeacons(0);

    if ("IntersectionObserver" in window) {
      const heroObserver = new IntersectionObserver(
        (entries) => {
          inView = entries[0] ? entries[0].isIntersecting : true;
          if (inView) startOrbit();
          else stopOrbit();
        },
        { threshold: 0.05 }
      );
      heroObserver.observe(orbitRoot);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopOrbit();
      else startOrbit();
    });

    const onReduceChange = () => {
      if (reduceMq.matches) {
        stopOrbit();
        elapsedOffset = 0;
        placeBeacons(0);
      } else {
        startOrbit();
      }
    };
    if (reduceMq.addEventListener) {
      reduceMq.addEventListener("change", onReduceChange);
    }

    startOrbit();
  }

  // =========================================================================
  // 8. Safe Progressive Scroll Reveal (bound after products.js renders)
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
        { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
      );
      revealNodes.forEach((node) => io.observe(node));
    } else {
      revealNodes.forEach((node) => node.classList.add("is-in"));
    }
  }
})();
