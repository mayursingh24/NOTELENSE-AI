// =======================================================
//   NOTELENSE — MINIMAL LANDING INTERACTIONS & 4 THEMES
// =======================================================

document.addEventListener("DOMContentLoaded", function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. 4-Theme Switcher (View Transitions when supported)
  var root = document.documentElement;
  var swatches = document.querySelectorAll(".nl-swatch[data-set-theme]");

  function applyTheme(theme) {
    var allowed = ["obsidian", "paper", "midnight", "sand"];
    var next = allowed.indexOf(theme) !== -1 ? theme : "obsidian";
    var commit = function () {
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("notelense-theme", next); } catch (e) {}
      swatches.forEach(function (btn) {
        var active = btn.getAttribute("data-set-theme") === next;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    };
    if (!reduceMotion && typeof document.startViewTransition === "function") {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  }

  applyTheme(root.getAttribute("data-theme") || "obsidian");
  swatches.forEach(function (btn) {
    btn.addEventListener("click", function () { applyTheme(btn.getAttribute("data-set-theme")); });
  });

  // 1b. Mobile Navigation Drawer
  var menuBtn = document.getElementById("mobileMenuToggle");
  var navLinks = document.getElementById("primaryNavLinks");
  var MENU_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>';
  var CLOSE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  function closeMenu() {
    if (!navLinks || !menuBtn) return;
    navLinks.classList.remove("is-open");
    menuBtn.innerHTML = MENU_SVG;
    menuBtn.setAttribute("aria-expanded", "false");
  }

  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      var open = navLinks.classList.toggle("is-open");
      menuBtn.innerHTML = open ? CLOSE_SVG : MENU_SVG;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  // 2. Workbench Tab Switcher
  var wbFile = document.getElementById("wbFile");
  var tabs = document.querySelectorAll(".nl-wb-tab[data-tab]");
  var panels = document.querySelectorAll(".nl-wb-panel[data-panel]");

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var target = tab.getAttribute("data-tab");
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      panels.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-panel") === target);
      });
      if (wbFile) wbFile.textContent = tab.getAttribute("data-file") || "Operating_Systems_Unit3.pdf";
    });
  });

  // 3. Smooth Content Swap Helper
  function swapContent(container, updateFn) {
    if (!container || reduceMotion) { updateFn(); return; }
    container.classList.add("is-swapping");
    setTimeout(function () {
      updateFn();
      container.classList.remove("is-swapping");
    }, 110);
  }

  // Summary Depth Switcher
  var LEVELS = {
    standard: {
      lead: "Deadlock occurs only when mutual exclusion, hold and wait, no preemption, and circular wait hold simultaneously",
      quote: 'Source: "A deadlock situation on a resource can arise if and only if four conditions hold simultaneously."'
    },
    eli5: {
      lead: "Two friends each hold one pen and wait for the other to pass theirs first — neither writes until someone shares",
      quote: "Analogy grounded in the Coffman deadlock conditions on Page 4."
    },
    exam: {
      lead: "List all four conditions in sequence: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait",
      quote: 'Source: "Breaking any single Coffman condition prevents circular waiting across processes."'
    }
  };
  var summaryBody = document.getElementById("summaryBody");
  document.querySelectorAll(".nl-seg-btn[data-level]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var d = LEVELS[btn.getAttribute("data-level")];
      if (!d) return;
      document.querySelectorAll(".nl-seg-btn[data-level]").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      swapContent(summaryBody, function () {
        document.getElementById("summaryLead").innerHTML = d.lead + ' <span class="nl-cite">[Page 4]</span>';
        document.getElementById("summaryQuote").textContent = d.quote;
      });
    });
  });

  // Ask PDF Presets
  var ASK = {
    banker: {
      cite: "[Page 12]",
      q: "Explain the Banker's Algorithm safety check",
      a: "A system stays safe if an execution sequence lets every process satisfy its remaining Need within available Work resources.",
      quote: 'Source: "Safety algorithm checks whether Need <= Work before granting allocation."'
    },
    thrashing: {
      cite: "[Page 19]",
      q: "When does thrashing happen in virtual memory?",
      a: "Thrashing occurs when active processes lack physical frames, causing continuous page swapping instead of instruction execution.",
      quote: 'Source: "Working-set tracking bounds frame allocation to avoid severe page-fault thrashing."'
    },
    prevention: {
      cite: "[Page 6]",
      q: "What is the difference between prevention and avoidance?",
      a: "Prevention breaks one Coffman rule by design; avoidance inspects resource requests dynamically against safe sequences.",
      quote: 'Source: "Prevention constrains request rules statically; avoidance checks safe states dynamically."'
    }
  };
  var askBody = document.getElementById("askBody");
  document.querySelectorAll(".nl-seg-btn[data-ask]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var d = ASK[btn.getAttribute("data-ask")];
      if (!d) return;
      document.querySelectorAll(".nl-seg-btn[data-ask]").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      swapContent(askBody, function () {
        document.getElementById("askCite").textContent = d.cite;
        document.getElementById("askQuestion").textContent = d.q;
        document.getElementById("askAnswer").textContent = d.a;
        document.getElementById("askQuote").textContent = d.quote;
      });
    });
  });

  // 4. Interactive 3D Flashcards
  var CARDS = [
    {
      num: "1 / 3",
      page: "[Page 4]",
      q: "What four conditions must hold for a deadlock?",
      items: [
        "Mutual exclusion on non-shareable resources",
        "Hold and wait while requesting more units",
        "No preemption of allocated resources",
        "Circular wait across active processes"
      ]
    },
    {
      num: "2 / 3",
      page: "[Page 12]",
      q: "When is a system state considered safe?",
      items: [
        "An ordering <P1, P2, ..., Pn> exists",
        "Each process satisfies Need within Available plus released units",
        "Every safe state avoids deadlock"
      ]
    },
    {
      num: "3 / 3",
      page: "[Page 19]",
      q: "Why does Belady's anomaly affect FIFO but not LRU?",
      items: [
        "LRU maintains the stack inclusion property",
        "Pages in n frames stay resident in n + 1 frames",
        "FIFO lacks inclusion, so extra frames can raise faults"
      ]
    }
  ];
  var cardIdx = 0;
  var cardEl = document.getElementById("demoCard");
  if (cardEl) {
    cardEl.addEventListener("click", function (e) {
      if (e.target.closest(".nl-rate-btn")) return;
      cardEl.classList.toggle("is-flipped");
    });
    cardEl.addEventListener("keydown", function (e) {
      if ((e.key === " " || e.key === "Enter") && !e.target.closest(".nl-rate-btn")) {
        e.preventDefault();
        cardEl.classList.toggle("is-flipped");
      }
    });
    document.querySelectorAll(".nl-rate-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        document.getElementById("cardHint").textContent = "Rated " + btn.textContent.trim();
        cardEl.classList.remove("is-flipped");
        setTimeout(function () {
          cardIdx = (cardIdx + 1) % CARDS.length;
          var c = CARDS[cardIdx];
          document.getElementById("cardCounter").textContent = c.num;
          document.getElementById("cardPage").textContent = c.page;
          document.getElementById("cardQuestion").textContent = c.q;
          document.getElementById("cardAnswer").innerHTML = c.items.map(function (t) { return "<li>" + t + "</li>"; }).join("");
        }, reduceMotion ? 0 : 180);
      });
    });
  }

  // 5. Quiz Grading
  var quizOpts = document.querySelectorAll(".nl-quiz-opt");
  var quizNote = document.getElementById("quizNote");
  quizOpts.forEach(function (opt) {
    opt.addEventListener("click", function () {
      var ok = opt.getAttribute("data-correct") === "true";
      quizOpts.forEach(function (b) {
        b.classList.remove("is-correct", "is-wrong");
        b.querySelector(".nl-quiz-tag").textContent = "";
      });
      opt.classList.add(ok ? "is-correct" : "is-wrong");
      opt.querySelector(".nl-quiz-tag").textContent = ok ? "Correct" : "Review";
      if (quizNote) {
        quizNote.textContent = ok
          ? "FIFO lacks the stack inclusion property [Page 19], so adding frames can increase page faults."
          : "Logged to mistake notebook (under 60%). Select FIFO to verify.";
      }
    });
  });

  // 6. GSAP Entrance & Workbench Pointer Tilt
  if (!reduceMotion && typeof gsap !== "undefined") {
    var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    tl.from(".nl-line", { yPercent: 112, duration: 0.72, stagger: 0.08, clearProps: "transform" })
      .from("[data-hero-anim]", { y: 16, opacity: 0, duration: 0.56, stagger: 0.07, clearProps: "transform,opacity" }, "-=0.4")
      .from("#workbenchStage", { y: 28, opacity: 0, duration: 0.75, clearProps: "transform,opacity" }, "-=0.45");

    if (finePointer) {
      var wb = document.getElementById("workbenchStage");
      if (wb) {
        var rotY = gsap.quickTo(wb, "rotationY", { duration: 0.6, ease: "power3.out" });
        var rotX = gsap.quickTo(wb, "rotationX", { duration: 0.6, ease: "power3.out" });
        window.addEventListener("pointermove", function (e) {
          if (window.scrollY > window.innerHeight * 0.8 || window.innerWidth < 900) return;
          rotY(((e.clientX / window.innerWidth) - 0.5) * 4);
          rotX(((e.clientY / window.innerHeight) - 0.5) * -3);
        }, { passive: true });
      }
    }
  }
});
