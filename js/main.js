(() => {
  const root = document.body;
  const stored = localStorage.getItem("tomoseek-lang");
  const preferZh =
    stored === "zh" ||
    (!stored && (navigator.language || "").toLowerCase().startsWith("zh"));
  root.classList.toggle("zh", preferZh);
  root.classList.toggle("en", !preferZh);

  const langBtn = document.querySelector("[data-lang-toggle]");
  if (langBtn) {
    langBtn.addEventListener("click", () => {
      const nextZh = !root.classList.contains("zh");
      root.classList.toggle("zh", nextZh);
      root.classList.toggle("en", !nextZh);
      localStorage.setItem("tomoseek-lang", nextZh ? "zh" : "en");
    });
  }

  const header = document.querySelector(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const nav = document.querySelector(".nav");
  const menuBtn = document.querySelector("[data-menu]");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      nav.classList.toggle("is-open");
    });
  }

  const products = document.querySelectorAll(".product");
  if (products.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    products.forEach((el) => io.observe(el));
  } else {
    products.forEach((el) => el.classList.add("is-in"));
  }
})();
