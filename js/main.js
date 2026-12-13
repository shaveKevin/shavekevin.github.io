(() => {
  const html = document.documentElement;
  const LANG_KEY = "tomoseek-lang";
  const THEME_KEY = "tomoseek-theme";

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

  function currentTheme() {
    return html.dataset.theme === "light" ? "light" : "dark";
  }

  // =========================================================================
  // 1. Declarative Bilingual + Theme Synchronization
  // =========================================================================
  const nav = document.querySelector(".nav");
  const menuBtn = document.querySelector("[data-menu]");
  const themeBtn = document.querySelector("[data-theme-toggle]");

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

  function syncThemeAria() {
    if (!themeBtn) return;
    const zh = currentLang() === "zh";
    const isLight = currentTheme() === "light";
    const label = isLight
      ? zh
        ? "切换深空暗色模式"
        : "Switch to dark mode"
      : zh
        ? "切换浅色模式"
        : "Switch to light mode";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }

  function applyTheme(theme, persist) {
    const next = theme === "light" ? "light" : "dark";
    html.dataset.theme = next;
    if (persist) storageSet(THEME_KEY, next);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", next === "light" ? "#FFFFFF" : "#030917");
    }
    syncThemeAria();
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
    syncThemeAria();
  }

  const storedTheme = storageGet(THEME_KEY);
  applyTheme(storedTheme === "light" ? "light" : html.dataset.theme || "dark", false);

  const storedLang = storageGet(LANG_KEY);
  const initialLang =
    storedLang === "zh" || storedLang === "en"
      ? storedLang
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

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(currentTheme() === "light" ? "dark" : "light", true);
    });
  }

  // =========================================================================
  // 2. Footer Year Calibration & Sticky Header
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
  // 4. Spotlight Mouse-Tracking Cards (Linear / Vercel feel)
  // =========================================================================
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (finePointer && !prefersReduced) {
    document.addEventListener(
      "pointermove",
      (e) => {
        const card = e.target.closest(".tech-card");
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
      },
      { passive: true }
    );
  }

  // =========================================================================
  // 5. Smooth Focus for #notify & Copy Email Toast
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
  // 6. 60fps 3D-Projected Celestial Orbital Engine (Hero Canvas)
  // =========================================================================
  const canvas = document.getElementById("orbit-canvas");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 460;
    let height = 460;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let inView = true;
    let startTime = null;
    let elapsed = 0;

    // Smooth gyroscope tilt following cursor inside hero
    let targetTiltX = 0;
    let targetTiltY = 0;
    let tiltX = 0;
    let tiltY = 0;

    // Deterministic ambient 3D particles
    const particles = [];
    for (let i = 0; i < 48; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 48);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 0.62 + (i % 5) * 0.095;
      particles.push({
        x: rad * Math.sin(phi) * Math.cos(theta),
        y: rad * Math.sin(phi) * Math.sin(theta),
        z: rad * Math.cos(phi),
        size: 1 + (i % 3) * 0.45,
        cyan: i % 4 === 0,
      });
    }

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMq.matches || rafId === null) renderFrame(elapsed);
    }

    function rotate3D(p, rx, ry, rz) {
      let { x, y, z } = p;
      // Rotate X
      const cx = Math.cos(rx), sx = Math.sin(rx);
      let y1 = y * cx - z * sx;
      let z1 = y * sx + z * cx;
      // Rotate Y
      const cy = Math.cos(ry), sy = Math.sin(ry);
      let x2 = x * cy + z1 * sy;
      let z2 = -x * sy + z1 * cy;
      // Rotate Z
      const cz = Math.cos(rz), sz = Math.sin(rz);
      let x3 = x2 * cz - y1 * sz;
      let y3 = x2 * sz + y1 * cz;
      return { x: x3, y: y3, z: z2 };
    }

    function project(p, scale, halfW, halfH) {
      const focal = 3.2;
      const persp = focal / (focal - p.z);
      return {
        x: halfW + p.x * scale * persp,
        y: halfH + p.y * scale * persp,
        z: p.z,
        s: persp,
      };
    }

    function drawOrbitRing(radius, rx, ry, rz, color, lineWidth, isFront, scale, halfW, halfH, dashed) {
      const steps = 128;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([4, 6]);
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const p3 = rotate3D({ x: Math.cos(a) * radius, y: 0, z: Math.sin(a) * radius }, rx, ry, rz);
        const matchSide = isFront ? p3.z >= 0 : p3.z < 0;
        const p2 = project(p3, scale, halfW, halfH);
        if (matchSide) {
          if (!drawing) {
            ctx.moveTo(p2.x, p2.y);
            drawing = true;
          } else {
            ctx.lineTo(p2.x, p2.y);
          }
        } else {
          drawing = false;
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawBeaconWithTrail(radius, angle, rx, ry, rz, colorRgb, coreColor, scale, halfW, halfH, isFront) {
      const trailSteps = 22;
      const trailSpan = 0.72;
      for (let i = trailSteps; i >= 1; i--) {
        const frac = i / trailSteps;
        const a0 = angle - frac * trailSpan;
        const a1 = angle - ((i - 1) / trailSteps) * trailSpan;
        const p0 = rotate3D({ x: Math.cos(a0) * radius, y: 0, z: Math.sin(a0) * radius }, rx, ry, rz);
        const p1 = rotate3D({ x: Math.cos(a1) * radius, y: 0, z: Math.sin(a1) * radius }, rx, ry, rz);
        if ((isFront && p1.z < 0) || (!isFront && p1.z >= 0)) continue;
        const s0 = project(p0, scale, halfW, halfH);
        const s1 = project(p1, scale, halfW, halfH);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.strokeStyle = `rgba(${colorRgb}, ${((1 - frac) * 0.75).toFixed(3)})`;
        ctx.lineWidth = (1 - frac * 0.65) * 2.6 * s1.s;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      const head3 = rotate3D({ x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius }, rx, ry, rz);
      if ((isFront && head3.z < 0) || (!isFront && head3.z >= 0)) return;
      const head2 = project(head3, scale, halfW, halfH);
      const r = 4.6 * head2.s;

      const glow = ctx.createRadialGradient(head2.x, head2.y, 0, head2.x, head2.y, r * 4.2);
      glow.addColorStop(0, `rgba(${colorRgb}, 0.7)`);
      glow.addColorStop(0.4, `rgba(${colorRgb}, 0.22)`);
      glow.addColorStop(1, `rgba(${colorRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(head2.x, head2.y, r * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(head2.x, head2.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function renderFrame(ms) {
      const t = ms * 0.001;
      const isLight = currentTheme() === "light";
      const halfW = width * 0.5;
      const halfH = height * 0.5;
      const scale = Math.min(width, height) * 0.39;

      // Damped gyroscope smoothing
      tiltX += (targetTiltX - tiltX) * 0.06;
      tiltY += (targetTiltY - tiltY) * 0.06;

      ctx.clearRect(0, 0, width, height);

      // Orbit plane angles (classic TomoSeek -28deg signature + counter-ring)
      const rx1 = 1.12 + tiltY * 0.28;
      const ry1 = tiltX * 0.32;
      const rz1 = -0.49;

      const rx2 = 0.68 - tiltY * 0.22;
      const ry2 = 0.52 + tiltX * 0.26;
      const rz2 = 0.62;

      const rx3 = 1.48 + tiltY * 0.14;
      const ry3 = -0.3 + tiltX * 0.16;
      const rz3 = -0.14;

      const a1 = -0.35 + t * 0.52;
      const a2 = 2.15 - t * 0.36;
      const a3 = 0.9 + t * 0.24;

      // 1. Back hemisphere particles
      const spinY = t * 0.09 + tiltX * 0.35;
      particles.forEach((pt) => {
        const rp = rotate3D(pt, tiltY * 0.22, spinY, 0);
        if (rp.z >= 0) return;
        const p2 = project(rp, scale, halfW, halfH);
        const alpha = (isLight ? 0.22 : 0.35) * Math.max(0.2, (rp.z + 1.2) / 1.5);
        ctx.fillStyle = pt.cyan
          ? `rgba(0, ${isLight ? "166, 153" : "229, 204"}, ${alpha.toFixed(3)})`
          : `rgba(${isLight ? "7, 26, 69" : "150, 195, 255"}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, pt.size * p2.s, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. Back halves of 3D rings & beacons
      drawOrbitRing(1.06, rx3, ry3, rz3, isLight ? "rgba(7,26,69,0.12)" : "rgba(120,170,255,0.16)", 1, false, scale, halfW, halfH, true);
      drawOrbitRing(0.94, rx1, ry1, rz1, isLight ? "rgba(0,102,255,0.28)" : "rgba(59,139,255,0.34)", 1.5, false, scale, halfW, halfH, false);
      drawOrbitRing(0.74, rx2, ry2, rz2, isLight ? "rgba(0,166,153,0.28)" : "rgba(0,229,204,0.28)", 1.25, false, scale, halfW, halfH, false);

      drawBeaconWithTrail(0.94, a1, rx1, ry1, rz1, "0, 102, 255", "#7AB8FF", scale, halfW, halfH, false);
      drawBeaconWithTrail(0.74, a2, rx2, ry2, rz2, "0, 229, 204", "#00E5CC", scale, halfW, halfH, false);
      drawBeaconWithTrail(1.06, a3, rx3, ry3, rz3, "77, 156, 255", "#B8D6FF", scale, halfW, halfH, false);

      // 3. Central Volumetric Core + Precision Meridian Sphere
      const coreR = scale * 0.27;
      const outerBloom = ctx.createRadialGradient(halfW, halfH, coreR * 0.3, halfW, halfH, coreR * 3.1);
      if (isLight) {
        outerBloom.addColorStop(0, "rgba(0, 102, 255, 0.22)");
        outerBloom.addColorStop(0.45, "rgba(0, 229, 204, 0.1)");
        outerBloom.addColorStop(1, "rgba(0, 102, 255, 0)");
      } else {
        outerBloom.addColorStop(0, "rgba(0, 102, 255, 0.44)");
        outerBloom.addColorStop(0.4, "rgba(0, 229, 204, 0.16)");
        outerBloom.addColorStop(1, "rgba(0, 102, 255, 0)");
      }
      ctx.fillStyle = outerBloom;
      ctx.beginPath();
      ctx.arc(halfW, halfH, coreR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Core orb body
      const orbGrad = ctx.createRadialGradient(
        halfW - coreR * 0.32,
        halfH - coreR * 0.32,
        coreR * 0.08,
        halfW,
        halfH,
        coreR
      );
      if (isLight) {
        orbGrad.addColorStop(0, "#4D9CFF");
        orbGrad.addColorStop(0.55, "#0066FF");
        orbGrad.addColorStop(1, "#071A45");
      } else {
        orbGrad.addColorStop(0, "#99FFF3");
        orbGrad.addColorStop(0.32, "#00A3FF");
        orbGrad.addColorStop(0.75, "#08297A");
        orbGrad.addColorStop(1, "#030D26");
      }
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(halfW, halfH, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular rim on orb
      ctx.strokeStyle = isLight ? "rgba(7, 26, 69, 0.25)" : "rgba(0, 229, 204, 0.55)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(halfW, halfH, coreR, 0, Math.PI * 2);
      ctx.stroke();

      // Equatorial wireframe ring hugging the orb
      ctx.strokeStyle = isLight ? "rgba(255,255,255,0.45)" : "rgba(0, 229, 204, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(halfW, halfH, coreR * 0.96, coreR * 0.32, -0.49, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Front halves of 3D rings & luminous beacons (visibly wrap in front of core!)
      drawOrbitRing(1.06, rx3, ry3, rz3, isLight ? "rgba(7,26,69,0.22)" : "rgba(140,188,255,0.3)", 1.1, true, scale, halfW, halfH, true);
      drawOrbitRing(0.94, rx1, ry1, rz1, isLight ? "rgba(0,102,255,0.82)" : "rgba(77,156,255,0.88)", 1.85, true, scale, halfW, halfH, false);
      drawOrbitRing(0.74, rx2, ry2, rz2, isLight ? "rgba(0,166,153,0.75)" : "rgba(0,229,204,0.82)", 1.5, true, scale, halfW, halfH, false);

      drawBeaconWithTrail(0.94, a1, rx1, ry1, rz1, "0, 128, 255", "#FFFFFF", scale, halfW, halfH, true);
      drawBeaconWithTrail(0.74, a2, rx2, ry2, rz2, "0, 229, 204", "#E6FFFC", scale, halfW, halfH, true);
      drawBeaconWithTrail(1.06, a3, rx3, ry3, rz3, "90, 168, 255", "#FFFFFF", scale, halfW, halfH, true);

      // 5. Front hemisphere particles
      particles.forEach((pt) => {
        const rp = rotate3D(pt, tiltY * 0.22, spinY, 0);
        if (rp.z < 0) return;
        const p2 = project(rp, scale, halfW, halfH);
        const alpha = (isLight ? 0.42 : 0.72) * Math.min(1, 0.45 + rp.z * 0.55);
        ctx.fillStyle = pt.cyan
          ? `rgba(0, ${isLight ? "150, 140" : "229, 204"}, ${alpha.toFixed(3)})`
          : `rgba(${isLight ? "0, 102, 255" : "180, 214, 255"}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, pt.size * p2.s, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function tick(now) {
      if (startTime === null) startTime = now;
      elapsed += Math.min(now - startTime, 48);
      startTime = now;
      renderFrame(elapsed);
      rafId = window.requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      startTime = null;
    }

    function startLoop() {
      if (reduceMq.matches || !inView || document.hidden || rafId !== null) return;
      startTime = null;
      rafId = window.requestAnimationFrame(tick);
    }

    const heroSection = document.querySelector(".hero");
    if (heroSection && finePointer && !reduceMq.matches) {
      heroSection.addEventListener(
        "pointermove",
        (e) => {
          const rect = heroSection.getBoundingClientRect();
          targetTiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 1.1;
          targetTiltY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.9;
        },
        { passive: true }
      );
      heroSection.addEventListener("pointerleave", () => {
        targetTiltX = 0;
        targetTiltY = 0;
      });
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0] ? entries[0].isIntersecting : true;
          if (inView) startLoop();
          else stopLoop();
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else startLoop();
    });

    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        if (rafId === null) renderFrame(elapsed);
      });
    }

    window.addEventListener("resize", resizeCanvas, { passive: true });
    if (reduceMq.addEventListener) {
      reduceMq.addEventListener("change", () => {
        if (reduceMq.matches) {
          stopLoop();
          renderFrame(elapsed);
        } else {
          startLoop();
        }
      });
    }

    resizeCanvas();
    if (reduceMq.matches) renderFrame(0);
    else startLoop();
  }

  // =========================================================================
  // 7. Progressive Scroll Reveal
  // =========================================================================
  const revealNodes = document.querySelectorAll("[data-reveal]");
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
