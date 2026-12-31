/**
 * NoteLense AI — Lusion-Inspired Interactions & Choreography
 * Cursor inertia, card spotlight tracking, navbar scroll state, mobile drawer,
 * FAQ accordion, and IntersectionObserver scroll reveals.
 */

(function () {
  "use strict";

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Sticky Floating Nav Scroll State + Top Hairline Progress
  const nav = document.getElementById("luNav");
  const progressBar = document.createElement("div");
  progressBar.className = "lu-progress";
  progressBar.setAttribute("aria-hidden", "true");
  document.body.appendChild(progressBar);

  const updateScrollUI = () => {
    const sy = window.scrollY;
    if (nav) nav.classList.toggle("is-scrolled", sy > 30);
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, sy / max))})`;
  };
  updateScrollUI();
  window.addEventListener("scroll", updateScrollUI, { passive: true });

  // 2. Full-Screen Mobile Drawer
  const menuBtn = document.getElementById("luMenuBtn");
  const drawer = document.getElementById("luDrawer");
  if (menuBtn && drawer) {
    const setOpen = (open) => {
      drawer.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.textContent = open ? "Close" : "Menu";
      document.body.style.overflow = open ? "hidden" : "";
    };
    menuBtn.addEventListener("click", () => {
      setOpen(!drawer.classList.contains("is-open"));
    });
    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) setOpen(false);
    });
  }

  // 3. Custom Magnetic Cursor (Fine Pointer Desktop Only)
  if (!reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const cursor = document.createElement("div");
    cursor.className = "lu-cursor";
    document.body.appendChild(cursor);

    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    let tx = cx;
    let ty = cy;

    window.addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        cursor.classList.add("is-visible");
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"));

    const hoverTargets = "a, button, .lu-card, .lu-step, .lu-person";
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest(hoverTargets)) cursor.classList.add("is-hover");
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest(hoverTargets)) cursor.classList.remove("is-hover");
    });

    function tick() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // 4. Bento Card Spotlight Tracking
  document.querySelectorAll(".lu-card").forEach((card) => {
    card.addEventListener(
      "pointermove",
      (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        card.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      },
      { passive: true }
    );
  });

  // 5. Scroll Reveal Observer
  const revealEls = document.querySelectorAll(".lu-reveal");
  if (revealEls.length) {
    if (reducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-in"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  // 6. FAQ Accordion
  document.querySelectorAll(".lu-faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".lu-faq-item");
      const wasOpen = item.classList.contains("is-open");
      document.querySelectorAll(".lu-faq-item.is-open").forEach((openItem) => {
        openItem.classList.remove("is-open");
      });
      if (!wasOpen) item.classList.add("is-open");
    });
  });
})();
