(() => {
  const html = document.documentElement;
  const LANG_KEY = "tomoseek-lang";
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");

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
      if (target && target !== currentLang()) applyLang(target, true);
    });
  });

  // =========================================================================
  // 2. Year Calibration, Sticky Header & Mobile Drawer
  // =========================================================================
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = year;
  });

  const header = document.querySelector(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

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
  // 3. Magnetic Spring Buttons & Subtle Optical Cursor Aura
  // =========================================================================
  if (finePointer && !reduceMq.matches) {
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });

    const aura = document.querySelector(".cursor-aura");
    if (aura) {
      let ax = -500, ay = -500, tx = -500, ty = -500;
      let auraActive = false;
      document.addEventListener(
        "pointermove",
        (e) => {
          tx = e.clientX - 170;
          ty = e.clientY - 170;
          if (!auraActive) {
            auraActive = true;
            aura.classList.add("is-active");
          }
        },
        { passive: true }
      );
      document.addEventListener("pointerleave", () => {
        auraActive = false;
        aura.classList.remove("is-active");
      });
      const stepAura = () => {
        if (auraActive) {
          ax += (tx - ax) * 0.14;
          ay += (ty - ay) * 0.14;
          aura.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0)`;
        }
        window.requestAnimationFrame(stepAura);
      };
      window.requestAnimationFrame(stepAura);
    }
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
    target.scrollIntoView({ behavior: reduceMq.matches ? "auto" : "smooth", block: "start" });
    window.setTimeout(
      () => target.focus({ preventScroll: true }),
      reduceMq.matches ? 0 : 380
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
  // 5. Engine 1: Full-Viewport 1,600-Particle 3D Magnetic Orbital Galaxy
  // =========================================================================
  const heroCanvas = document.getElementById("hero-canvas");
  if (heroCanvas && heroCanvas.getContext) {
    const ctx = heroCanvas.getContext("2d");
    const heroEl = document.querySelector(".hero");
    const isMobile = window.innerWidth < 768;
    const COUNT = isMobile ? 750 : 1550;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let inView = true;
    let startTime = null;
    let elapsed = 0;

    // Interactive pointer vortex state
    const pointer = { x: -9999, y: -9999, active: false, vx: 0, vy: 0, nx: 0, ny: 0 };
    let smoothNX = 0;
    let smoothNY = 0;
    let scrollProgress = 0;

    // Build deterministic 3D cosmic orbital particle distribution
    const particles = new Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      // Deterministic PRNG via golden ratio hash
      const h1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 39.346 + 11.135) * 24634.6345;
      const r2 = h2 - Math.floor(h2);
      const h3 = Math.sin(i * 73.156 + 52.235) * 19532.4567;
      const r3 = h3 - Math.floor(h3);

      let type; // 0 = core sphere, 1 = primary tilted blue ring, 2 = secondary cyan ring, 3 = star dust
      if (i < COUNT * 0.24) type = 0;
      else if (i < COUNT * 0.62) type = 1;
      else if (i < COUNT * 0.88) type = 2;
      else type = 3;

      let baseRadius, angle, spreadY, spreadR, speed, color;
      if (type === 0) {
        // Luminous dense spherical core
        const phi = Math.acos(1 - 2 * r1);
        const theta = r2 * Math.PI * 2;
        const rad = 0.08 + Math.pow(r3, 0.7) * 0.24;
        particles[i] = {
          type,
          bx: rad * Math.sin(phi) * Math.cos(theta),
          by: rad * Math.sin(phi) * Math.sin(theta),
          bz: rad * Math.cos(phi),
          ox: 0, oy: 0, vx: 0, vy: 0,
          size: 1.0 + r1 * 1.5,
          color: r2 > 0.68 ? "#FFFFFF" : r2 > 0.3 ? "#00E5CC" : "#4DA6FF",
          alpha: 0.45 + r3 * 0.5,
        };
        continue;
      } else if (type === 1) {
        // Primary wide electric-blue galactic orbital ribbon
        baseRadius = 0.48 + (r1 - 0.5) * 0.26;
        angle = r2 * Math.PI * 2;
        spreadY = (r3 - 0.5) * 0.065;
        spreadR = 0;
        speed = (0.14 + (1 - baseRadius) * 0.14) * (r3 > 0.15 ? 1 : 0.7);
        color = r1 > 0.78 ? "#99D6FF" : r1 > 0.25 ? "#0066FF" : "#3B8BFF";
      } else if (type === 2) {
        // Secondary razor-sharp cyan intersecting ring
        baseRadius = 0.72 + (r1 - 0.5) * 0.14;
        angle = r2 * Math.PI * 2;
        spreadY = (r3 - 0.5) * 0.04;
        spreadR = 0;
        speed = -(0.11 + (1 - baseRadius) * 0.1);
        color = r3 > 0.72 ? "#E0FFFA" : "#00E5CC";
      } else {
        // Deep-space starlight dust
        baseRadius = 0.9 + r1 * 0.85;
        angle = r2 * Math.PI * 2;
        spreadY = (r3 - 0.5) * 1.1;
        spreadR = 0;
        speed = 0.03;
        color = r2 > 0.5 ? "#B8D4FF" : "#5A86CC";
      }

      particles[i] = {
        type,
        baseRadius,
        angle,
        spreadY,
        spreadR,
        speed,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        size: type === 3 ? 0.8 + r1 * 1.1 : 1.0 + r3 * 1.65,
        color,
        alpha: type === 3 ? 0.22 + r2 * 0.35 : 0.4 + r1 * 0.58,
      };
    }

    function rotate3D(x, y, z, rx, ry, rz) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x2 = x * cy + z1 * sy;
      const z2 = -x * sy + z1 * cy;
      const cz = Math.cos(rz), sz = Math.sin(rz);
      return {
        x: x2 * cz - y1 * sz,
        y: x2 * sz + y1 * cz,
        z: z2,
      };
    }

    function resizeHero() {
      const rect = heroCanvas.getBoundingClientRect();
      if (!rect.width) return;
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      heroCanvas.width = Math.round(w * dpr);
      heroCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMq.matches || rafId === null) renderHero(elapsed);
    }

    function updateScrollProgress() {
      if (!heroEl) return;
      const maxS = Math.max(heroEl.offsetHeight, 1);
      scrollProgress = Math.min(Math.max(window.scrollY / maxS, 0), 1.2);
    }

    function renderHero(ms) {
      const t = ms * 0.001;
      smoothNX += (pointer.nx - smoothNX) * 0.05;
      smoothNY += (pointer.ny - smoothNY) * 0.05;

      // Clear void canvas
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#020612";
      ctx.fillRect(0, 0, w, h);

      // Focal center slightly upper-right for cinematic balance above bottom display title
      const centerX = w * (w < 860 ? 0.52 : 0.64);
      const centerY = h * (w < 860 ? 0.36 : 0.44);
      const zoom = 1 + scrollProgress * 0.82;
      const scale = Math.min(w, h) * 0.62 * zoom;
      const focal = 2.6;

      // Volumetric core ambient optical bloom
      const coreGlow = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        scale * 0.72
      );
      coreGlow.addColorStop(0, "rgba(0, 229, 204, 0.24)");
      coreGlow.addColorStop(0.28, "rgba(0, 102, 255, 0.28)");
      coreGlow.addColorStop(0.62, "rgba(7, 26, 69, 0.16)");
      coreGlow.addColorStop(1, "rgba(2, 6, 18, 0)");
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, w, h);

      // Additive optical light blending for luminous overlapping particles!
      ctx.globalCompositeOperation = "lighter";

      const tiltX = smoothNY * 0.36 + scrollProgress * 0.35;
      const tiltY = smoothNX * 0.42 + t * 0.08;

      const energized = [];
      const interactRadius = isMobile ? 95 : 155;
      const interactSq = interactRadius * interactRadius;

      for (let i = 0; i < COUNT; i++) {
        const p = particles[i];
        let x3, y3, z3;

        if (p.type === 0) {
          const r = rotate3D(p.bx, p.by, p.bz, t * 0.24 + tiltX, t * 0.32 + tiltY, 0.2);
          x3 = r.x; y3 = r.y; z3 = r.z;
        } else if (p.type === 1) {
          const a = p.angle + t * p.speed;
          const lx = Math.cos(a) * p.baseRadius;
          const lz = Math.sin(a) * p.baseRadius;
          const ly = p.spreadY + Math.sin(a * 3 + t) * 0.015;
          const r = rotate3D(lx, ly, lz, 0.92 + tiltX, tiltY * 0.6, -0.45);
          x3 = r.x; y3 = r.y; z3 = r.z;
        } else if (p.type === 2) {
          const a = p.angle + t * p.speed;
          const lx = Math.cos(a) * p.baseRadius;
          const lz = Math.sin(a) * p.baseRadius;
          const ly = p.spreadY;
          const r = rotate3D(lx, ly, lz, 0.42 - tiltX * 0.7, 0.45 + tiltY * 0.7, 0.56);
          x3 = r.x; y3 = r.y; z3 = r.z;
        } else {
          const a = p.angle + t * p.speed;
          const r = rotate3D(
            Math.cos(a) * p.baseRadius,
            p.spreadY,
            Math.sin(a) * p.baseRadius,
            tiltX * 0.25,
            tiltY * 0.25,
            0
          );
          x3 = r.x; y3 = r.y; z3 = r.z;
        }

        const depth = focal - z3;
        if (depth <= 0.2) continue;
        const persp = focal / depth;
        let sx = centerX + x3 * scale * persp;
        let sy = centerY + y3 * scale * persp;

        // Fluid magnetic vortex pointer physics
        if (pointer.active && !reduceMq.matches) {
          const dx = sx + p.ox - pointer.x;
          const dy = sy + p.oy - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < interactSq && dSq > 1) {
            const dist = Math.sqrt(dSq);
            const force = (1 - dist / interactRadius);
            const push = force * force * 6.5;
            // Radial push + tangential vortex swirl
            p.vx += (dx / dist) * push - (dy / dist) * force * 2.4 + pointer.vx * force * 0.14;
            p.vy += (dy / dist) * push + (dx / dist) * force * 2.4 + pointer.vy * force * 0.14;
            if (energized.length < 44 && force > 0.35) {
              energized.push({ x: sx + p.ox, y: sy + p.oy, f: force });
            }
          }
        }

        // Elastic spring damping back to true orbital path
        p.vx += -p.ox * 0.055;
        p.vy += -p.oy * 0.055;
        p.vx *= 0.84;
        p.vy *= 0.84;
        p.ox += p.vx;
        p.oy += p.vy;

        sx += p.ox;
        sy += p.oy;

        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

        const depthAlpha = Math.min(1, Math.max(0.12, (z3 + 1.35) / 2.2));
        const rSize = Math.max(0.6, p.size * persp * (0.75 + depthAlpha * 0.45));

        ctx.globalAlpha = p.alpha * depthAlpha * Math.max(0.15, 1 - scrollProgress * 0.55);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, rSize, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous energy filaments connecting energized vortex particles near cursor
      if (energized.length > 2) {
        ctx.lineWidth = 0.85;
        for (let i = 0; i < energized.length; i++) {
          for (let j = i + 1; j < energized.length; j++) {
            const a = energized[i];
            const b = energized[j];
            const distSq = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
            if (distSq < 5400) {
              const strength = (1 - distSq / 5400) * Math.min(a.f, b.f);
              ctx.globalAlpha = strength * 0.55;
              ctx.strokeStyle = "#00E5CC";
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;
    }

    function tickHero(now) {
      if (startTime === null) startTime = now;
      elapsed += Math.min(now - startTime, 48);
      startTime = now;
      renderHero(elapsed);
      rafId = window.requestAnimationFrame(tickHero);
    }

    function stopHero() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      startTime = null;
    }

    function startHero() {
      if (reduceMq.matches || !inView || document.hidden || rafId !== null) return;
      startTime = null;
      rafId = window.requestAnimationFrame(tickHero);
    }

    if (heroEl && !reduceMq.matches) {
      heroEl.addEventListener(
        "pointermove",
        (e) => {
          const rect = heroCanvas.getBoundingClientRect();
          const nxPos = e.clientX - rect.left;
          const nyPos = e.clientY - rect.top;
          if (pointer.active) {
            pointer.vx = Math.max(-24, Math.min(24, nxPos - pointer.x));
            pointer.vy = Math.max(-24, Math.min(24, nyPos - pointer.y));
          }
          pointer.x = nxPos;
          pointer.y = nyPos;
          pointer.nx = (nxPos / rect.width - 0.5) * 2;
          pointer.ny = (nyPos / rect.height - 0.5) * 2;
          pointer.active = true;
        },
        { passive: true }
      );
      heroEl.addEventListener("pointerleave", () => {
        pointer.active = false;
        pointer.nx = 0;
        pointer.ny = 0;
      });
    }

    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    updateScrollProgress();

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0] ? entries[0].isIntersecting : true;
          if (inView) startHero();
          else stopHero();
        },
        { threshold: 0.02 }
      );
      io.observe(heroCanvas);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopHero();
      else startHero();
    });

    window.addEventListener("resize", resizeHero, { passive: true });
    resizeHero();
    if (reduceMq.matches) renderHero(0);
    else startHero();
  }

  // =========================================================================
  // 6. Engine 2: Real-Time 3D Flowing Topological Silk-Wave Canvas (Products)
  // =========================================================================
  document.querySelectorAll("[data-wave-canvas]").forEach((canvas) => {
    if (!canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    let w = 600, h = 420, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null, inView = true, startTime = null, elapsed = 0;
    let mx = 0.5, my = 0.5, smx = 0.5, smy = 0.5;

    function resizeWave() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMq.matches || rafId === null) drawWave(elapsed);
    }

    function drawWave(ms) {
      const t = ms * 0.001;
      smx += (mx - smx) * 0.06;
      smy += (my - smy) * 0.06;

      ctx.globalCompositeOperation = "source-over";
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#040C24");
      bg.addColorStop(0.5, "#061538");
      bg.addColorStop(1, "#020714");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric bloom tracking wave peak
      const bloom = ctx.createRadialGradient(
        w * (0.35 + smx * 0.35),
        h * (0.3 + smy * 0.35),
        0,
        w * 0.5,
        h * 0.5,
        w * 0.72
      );
      bloom.addColorStop(0, "rgba(0, 229, 204, 0.22)");
      bloom.addColorStop(0.35, "rgba(0, 102, 255, 0.24)");
      bloom.addColorStop(1, "rgba(2, 7, 20, 0)");
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = "lighter";

      const lines = 24;
      const segs = 56;
      for (let i = 0; i < lines; i++) {
        const frac = i / (lines - 1);
        const baseY = h * (0.18 + frac * 0.68);
        const phase = t * 1.15 + frac * 3.8;

        ctx.beginPath();
        for (let j = 0; j <= segs; j++) {
          const u = j / segs;
          const x = u * w;
          const distCursor = Math.hypot(u - smx, frac - smy);
          const cursorLift = Math.exp(-distCursor * distCursor * 7.5) * 34;

          const wave1 = Math.sin(u * 5.2 + phase) * (20 + frac * 18);
          const wave2 = Math.cos(u * 2.8 - t * 0.7 + frac * 2.4) * 14;
          const y = baseY + wave1 + wave2 - cursorLift;

          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const rCol = Math.round(0 + frac * 0);
        const gCol = Math.round(110 + (1 - Math.abs(frac - 0.5) * 2) * 120);
        const bCol = Math.round(255 - frac * 45);
        const alpha = 0.12 + (1 - Math.abs(frac - 0.48) * 1.6) * 0.42;
        ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${Math.max(0.08, alpha).toFixed(3)})`;
        ctx.lineWidth = i % 4 === 0 ? 1.5 : 0.9;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function tickWave(now) {
      if (startTime === null) startTime = now;
      elapsed += Math.min(now - startTime, 48);
      startTime = now;
      drawWave(elapsed);
      rafId = window.requestAnimationFrame(tickWave);
    }

    function stopWave() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      startTime = null;
    }

    function startWave() {
      if (reduceMq.matches || !inView || document.hidden || rafId !== null) return;
      startTime = null;
      rafId = window.requestAnimationFrame(tickWave);
    }

    if (finePointer && !reduceMq.matches) {
      canvas.addEventListener(
        "pointermove",
        (e) => {
          const rect = canvas.getBoundingClientRect();
          mx = (e.clientX - rect.left) / rect.width;
          my = (e.clientY - rect.top) / rect.height;
        },
        { passive: true }
      );
      canvas.addEventListener("pointerleave", () => {
        mx = 0.5;
        my = 0.5;
      });
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0] ? entries[0].isIntersecting : true;
          if (inView) startWave();
          else stopWave();
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopWave();
      else startWave();
    });

    window.addEventListener("resize", resizeWave, { passive: true });
    resizeWave();
    if (reduceMq.matches) drawWave(0);
    else startWave();
  });

  // =========================================================================
  // 7. Progressive Scroll Reveal
  // =========================================================================
  const revealNodes = document.querySelectorAll("[data-reveal]");
  if (revealNodes.length) {
    if (!reduceMq.matches && "IntersectionObserver" in window) {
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
