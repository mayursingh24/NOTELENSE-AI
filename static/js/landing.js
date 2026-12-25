// =======================================================
//   NOTELENSE — 4-THEME SWITCHER, LIVE STUDIO STAGE,
//   INTERACTIVE BENTO DEMOS & GSAP CHOREOGRAPHY
// =======================================================

document.addEventListener("DOMContentLoaded", function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // -------------------------------------------------------
  // 1. 4-THEME MULTI-SWITCHER (OBSIDIAN / PAPER / MIDNIGHT / SAND)
  // -------------------------------------------------------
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
    btn.addEventListener("click", function () {
      applyTheme(btn.getAttribute("data-set-theme"));
    });
  });

  // -------------------------------------------------------
  // 2. MOBILE NAVIGATION DRAWER
  // -------------------------------------------------------
  var menuBtn = document.getElementById("mobileMenuToggle");
  var navLinks = document.getElementById("primaryNavLinks");
  var MENU_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>';
  var CLOSE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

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
    navLinks.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  // -------------------------------------------------------
  // 3. LIVE HERO STUDIO FORMAT SWITCHER (PDF / SCAN / DOCX)
  // -------------------------------------------------------
  var STAGE_SAMPLES = {
    pdf: {
      file: "Operating_Systems_Unit3.pdf",
      meta: "4 pages indexed",
      srcLabel: "Selectable PDF text",
      srcPage: "Page 4",
      srcTitle: "Unit III — Deadlocks",
      srcText: "A deadlock situation on a resource can arise if and only if four conditions hold simultaneously: Mutual exclusion, Hold and wait, No preemption, and Circular wait.",
      cite: "[Page 4]",
      resMode: "Smart Summary",
      resTitle: "Coffman conditions for deadlock",
      items: [
        ["Mutual exclusion", "Non-shareable resource held by one process at a time."],
        ["Hold and wait", "Process retains an allocated unit while requesting another."],
        ["No preemption", "Resources release voluntarily after task completion."],
        ["Circular wait", "Closed cycle forms across active waiting processes."]
      ],
      quote: 'Source: "A deadlock situation on a resource can arise if and only if four conditions hold simultaneously."'
    },
    scan: {
      file: "notebook_deadlock_scan.jpg",
      meta: "OCR extracted",
      srcLabel: "Handwritten camera scan",
      srcPage: "Photo 1",
      srcTitle: "Banker's Safety Notes",
      srcText: "Check Need[i] <= Work for each unfinished process. If true, simulate finish and release Allocation[i] back into Work pool until all finish safely.",
      cite: "[Page 12]",
      resMode: "Ask Your PDF",
      resTitle: "Banker's Algorithm safety check",
      items: [
        ["Initial state", "Set Work = Available and mark Finish[i] = false for all processes."],
        ["Find candidate", "Select an unfinished process where Need[i] <= Work."],
        ["Release units", "Add Allocation[i] to Work and set Finish[i] = true."],
        ["Safe verdict", "System is safe only if every process finishes cleanly."]
      ],
      quote: 'Source: "Safety algorithm checks whether Need <= Work before granting allocation."'
    },
    docx: {
      file: "OS_Revision_Handout.docx",
      meta: "DOCX structured",
      srcLabel: "Word lecture handout",
      srcPage: "Section B",
      srcTitle: "Virtual Memory & Thrashing",
      srcText: "When active processes lack enough physical frames, page fault rate spikes sharply and CPU utilization collapses into constant disk swapping.",
      cite: "[Page 19]",
      resMode: "7-Mark Exam Outline",
      resTitle: "Thrashing and working-set control",
      items: [
        ["Definition", "Excessive paging activity leaving minimal time for execution."],
        ["Root cause", "Degree of multiprogramming exceeds available physical frames."],
        ["Symptom", "High page-fault rate paired with sudden CPU utilization drop."],
        ["Mitigation", "Track active working-set window and suspend excess processes."]
      ],
      quote: 'Source: "Working-set tracking bounds frame allocation to avoid severe thrashing."'
    }
  };

  var stageBody = document.getElementById("stageBody");
  var stageTabs = document.querySelectorAll(".nl-win-tab[data-stage]");
  stageTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var data = STAGE_SAMPLES[tab.getAttribute("data-stage")];
      if (!data) return;
      stageTabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      if (stageBody) stageBody.classList.add("is-swapping");
      setTimeout(function () {
        document.getElementById("stageFileName").textContent = data.file;
        document.getElementById("stageMeta").textContent = data.meta;
        document.getElementById("stageSourceLabel").textContent = data.srcLabel;
        document.getElementById("stageSourcePage").textContent = data.srcPage;
        document.getElementById("stageSourceTitle").textContent = data.srcTitle;
        document.getElementById("stageSourceText").textContent = data.srcText;
        document.getElementById("stageCite").textContent = data.cite;
        document.getElementById("stageResultMode").textContent = data.resMode;
        document.getElementById("stageResultTitle").textContent = data.resTitle;
        document.getElementById("stageResultQuote").textContent = data.quote;
        document.getElementById("stageResultList").innerHTML = data.items.map(function (pair) {
          return "<li><strong>" + pair[0] + "</strong> — " + pair[1] + "</li>";
        }).join("");
        if (stageBody) stageBody.classList.remove("is-swapping");
      }, reduceMotion ? 0 : 120);
    });
  });

  // -------------------------------------------------------
  // 4. FINE-POINTER MICRO-INTERACTIONS (MAGNETIC + 3D STAGE)
  // -------------------------------------------------------
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 4;
        var y = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 3;
        btn.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });

    var stage3D = document.getElementById("heroStage3D");
    if (stage3D && typeof gsap !== "undefined") {
      var rotY = gsap.quickTo(stage3D, "rotationY", { duration: 0.65, ease: "power3.out" });
      var rotX = gsap.quickTo(stage3D, "rotationX", { duration: 0.65, ease: "power3.out" });
      window.addEventListener("pointermove", function (e) {
        if (window.scrollY > window.innerHeight * 0.9 || window.innerWidth < 960) return;
        rotY(((e.clientX / window.innerWidth) - 0.5) * 4.5);
        rotX(((e.clientY / window.innerHeight) - 0.5) * -3.2);
      }, { passive: true });
    }
  }

  // -------------------------------------------------------
  // 5. BENTO 1: SUMMARY DEPTH SWITCHER
  // -------------------------------------------------------
  var SUMMARY_DATA = {
    eli5: {
      title: "Four traffic-jam rules for deadlock",
      body: "Two friends each hold one pen and wait for the other to pass theirs first. Neither can write until someone shares.",
      quote: "Analogy grounded in Coffman's simultaneous lock conditions on Page 4."
    },
    university: {
      title: "Coffman conditions for deadlock",
      body: "Deadlock occurs only when mutual exclusion, hold and wait, no preemption, and circular wait hold simultaneously.",
      quote: 'Source quote: "A deadlock situation on a resource can arise if and only if four conditions hold simultaneously."'
    },
    aktu: {
      title: "Coffman conditions (exam outline)",
      body: "List all four in sequence: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
      quote: 'Source quote: "Breaking any single Coffman condition prevents circular waiting across processes."'
    }
  };

  var sumWrap = document.getElementById("summaryDynamicBody");
  document.querySelectorAll(".nl-seg-btn[data-level]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var data = SUMMARY_DATA[btn.getAttribute("data-level")];
      if (!data) return;
      document.querySelectorAll(".nl-seg-btn[data-level]").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      if (sumWrap) sumWrap.classList.add("is-swapping");
      setTimeout(function () {
        document.getElementById("summaryLevelTitle").textContent = data.title;
        document.getElementById("summaryLevelText").textContent = data.body;
        document.getElementById("summaryLevelQuote").textContent = data.quote;
        if (sumWrap) sumWrap.classList.remove("is-swapping");
      }, reduceMotion ? 0 : 120);
    });
  });

  // -------------------------------------------------------
  // 6. BENTO 2: 3D FLASHCARD DECK
  // -------------------------------------------------------
  var CARDS = [
    {
      num: "1 / 3",
      page: "[Page 4]",
      q: "What four conditions must hold for a deadlock?",
      items: [
        "Mutual exclusion on non-shareable resources.",
        "Hold and wait while requesting more units.",
        "No preemption of allocated resources.",
        "Circular wait across active processes."
      ]
    },
    {
      num: "2 / 3",
      page: "[Page 12]",
      q: "When is a system state considered safe?",
      items: [
        "An ordering <P1, P2, ..., Pn> exists.",
        "Each process satisfies Need within Available plus released units.",
        "Every safe state avoids deadlock."
      ]
    },
    {
      num: "3 / 3",
      page: "[Page 19]",
      q: "Why does Belady's anomaly affect FIFO but not LRU?",
      items: [
        "LRU maintains the stack inclusion property.",
        "Pages in n frames stay resident in n + 1 frames.",
        "FIFO lacks inclusion, so extra frames can raise faults."
      ]
    }
  ];

  var cardIdx = 0;
  var flashcard = document.getElementById("demoFlipCard");
  if (flashcard) {
    flashcard.addEventListener("click", function (e) {
      if (e.target.closest(".nl-rate-btn")) return;
      flashcard.classList.toggle("is-flipped");
    });
    flashcard.addEventListener("keydown", function (e) {
      if ((e.key === " " || e.key === "Enter") && !e.target.closest(".nl-rate-btn")) {
        e.preventDefault();
        flashcard.classList.toggle("is-flipped");
      }
    });
    document.querySelectorAll(".nl-rate-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        document.getElementById("flashStatusNote").textContent = "Rated " + btn.textContent.trim();
        flashcard.classList.remove("is-flipped");
        setTimeout(function () {
          cardIdx = (cardIdx + 1) % CARDS.length;
          var c = CARDS[cardIdx];
          document.getElementById("flashCounterNum").textContent = c.num;
          document.getElementById("flashPageNum").textContent = c.page;
          document.getElementById("flashQuestionText").textContent = c.q;
          document.getElementById("flashAnswerList").innerHTML = c.items.map(function (t) { return "<li>" + t + "</li>"; }).join("");
        }, reduceMotion ? 0 : 180);
      });
    });
  }

  // -------------------------------------------------------
  // 7. BENTO 3: TIMED QUIZ
  // -------------------------------------------------------
  var quizOpts = document.querySelectorAll(".nl-quiz-opt");
  var quizNote = document.getElementById("quizFeedbackText");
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
          ? "FIFO lacks stack inclusion [Page 19]."
          : "Flagged to Mistake Notebook (under 60%). Try FIFO.";
      }
    });
  });

  // -------------------------------------------------------
  // 8. BENTO 4: VOICE TUTOR (SVG PLAY / PAUSE)
  // -------------------------------------------------------
  var vLang = "hi";
  var vTexts = {
    hi: "Deadlock se bachne ke liye chaar conditions me se ek ko tod do.",
    en: "To prevent deadlock, break any one of the four Coffman conditions."
  };
  var vHi = document.getElementById("voiceHiBtn");
  var vEn = document.getElementById("voiceEnBtn");
  var vPlay = document.getElementById("voicePlayBtn");
  var vIconPlay = document.getElementById("voiceIconPlay");
  var vIconPause = document.getElementById("voiceIconPause");
  var vWave = document.getElementById("voiceWave");
  var vQuote = document.getElementById("voiceQuote");

  function setSpeaking(on) {
    if (vIconPlay) vIconPlay.hidden = on;
    if (vIconPause) vIconPause.hidden = !on;
    if (vWave) vWave.classList.toggle("is-playing", on);
  }

  if (vHi && vEn) {
    vHi.addEventListener("click", function () {
      vLang = "hi";
      vHi.classList.add("is-active");
      vEn.classList.remove("is-active");
      vQuote.textContent = '"' + vTexts.hi + '"';
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setSpeaking(false);
    });
    vEn.addEventListener("click", function () {
      vLang = "en";
      vEn.classList.add("is-active");
      vHi.classList.remove("is-active");
      vQuote.textContent = '"' + vTexts.en + '"';
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setSpeaking(false);
    });
  }

  if (vPlay) {
    vPlay.addEventListener("click", function () {
      if (!("speechSynthesis" in window)) return;
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
        return;
      }
      var utt = new SpeechSynthesisUtterance(vTexts[vLang]);
      utt.lang = vLang === "hi" ? "hi-IN" : "en-US";
      utt.rate = 0.96;
      setSpeaking(true);
      utt.onend = function () { setSpeaking(false); };
      utt.onerror = utt.onend;
      window.speechSynthesis.speak(utt);
    });
  }

  // -------------------------------------------------------
  // 9. BENTO 5: ASK PDF & EXAM MODE
  // -------------------------------------------------------
  var QA_DATA = {
    banker: {
      badge: "[Page 12]",
      mode: "Grounded Q&A",
      q: "Explain the Banker's Algorithm safety check",
      a: "A system stays safe if an execution sequence lets every process satisfy its remaining Need within available Work resources.",
      flow: "Request -> Need <= Work? -> Simulate Finish -> Safe Sequence"
    },
    "2m": {
      badge: "[Section A]",
      mode: "2-Mark Answer",
      q: "Define thrashing in operating systems.",
      a: "Excessive paging where the OS spends more time swapping frames between RAM and disk than executing instructions.",
      flow: "High Page Faults -> Low CPU Utilization -> Thrashing"
    },
    "7m": {
      badge: "[Section B]",
      mode: "7-Mark Answer",
      q: "Explain logical-to-physical translation with a TLB.",
      a: "The CPU splits a logical address into page number p and offset d; a TLB hit supplies physical frame f in a single memory cycle.",
      flow: "Logical (p | d) -> TLB Hit? -> Frame (f | d) -> Physical RAM"
    },
    "10m": {
      badge: "[Section C]",
      mode: "10-Mark Answer",
      q: "Compare prevention, Banker's avoidance, and victim recovery.",
      a: "Prevention breaks a Coffman rule upfront; Banker's checks safe sequences dynamically; recovery terminates or rolls back a cycle holder.",
      flow: "Static Rule vs Dynamic Safe State vs Cycle Victim Rollback"
    }
  };

  var qaWrap = document.getElementById("qaBodyWrap");
  document.querySelectorAll(".nl-seg-btn[data-qa]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var data = QA_DATA[btn.getAttribute("data-qa")];
      if (!data) return;
      document.querySelectorAll(".nl-seg-btn[data-qa]").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      if (qaWrap) qaWrap.classList.add("is-swapping");
      setTimeout(function () {
        document.getElementById("qaBadge").textContent = data.badge;
        document.getElementById("qaModeLabel").textContent = data.mode;
        document.getElementById("qaPrompt").textContent = data.q;
        document.getElementById("qaAnswer").textContent = data.a;
        document.getElementById("qaFlow").textContent = data.flow;
        if (qaWrap) qaWrap.classList.remove("is-swapping");
      }, reduceMotion ? 0 : 120);
    });
  });

  // -------------------------------------------------------
  // 10. BEFORE / AFTER DRAG LOUPE
  // -------------------------------------------------------
  var stage = document.getElementById("loupeStage");
  var overlay = document.getElementById("loupeOverlay");
  var line = document.getElementById("loupeDivider");
  var knob = document.getElementById("loupeHandle");
  var presetBtns = document.querySelectorAll(".nl-seg-btn[data-loupe-pct]");
  var pct = 52;
  var dragging = false;

  function setLoupe(val) {
    pct = Math.max(0, Math.min(100, val));
    if (overlay) overlay.style.clipPath = "inset(0 " + (100 - pct).toFixed(2) + "% 0 0)";
    if (line) line.style.left = pct + "%";
    if (knob) {
      knob.style.left = pct + "%";
      knob.setAttribute("aria-valuenow", String(Math.round(pct)));
    }
    presetBtns.forEach(function (b) {
      b.classList.toggle("is-active", Math.abs(Number(b.getAttribute("data-loupe-pct")) - pct) <= 4);
    });
  }

  function updateX(clientX) {
    if (!stage) return;
    var r = stage.getBoundingClientRect();
    if (r.width) setLoupe(((clientX - r.left) / r.width) * 100);
  }

  if (stage && knob) {
    knob.addEventListener("pointerdown", function (e) {
      dragging = true;
      knob.setPointerCapture(e.pointerId);
      updateX(e.clientX);
    });
    knob.addEventListener("pointermove", function (e) { if (dragging) updateX(e.clientX); });
    knob.addEventListener("pointerup", function () { dragging = false; });
    knob.addEventListener("pointercancel", function () { dragging = false; });
    stage.addEventListener("click", function (e) {
      if (e.target !== knob && !knob.contains(e.target)) updateX(e.clientX);
    });
    knob.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); setLoupe(pct - 8); }
      else if (e.key === "ArrowRight") { e.preventDefault(); setLoupe(pct + 8); }
      else if (e.key === "Home") { e.preventDefault(); setLoupe(0); }
      else if (e.key === "End") { e.preventDefault(); setLoupe(100); }
    });
  }
  presetBtns.forEach(function (b) {
    b.addEventListener("click", function () { setLoupe(Number(b.getAttribute("data-loupe-pct"))); });
  });

  // -------------------------------------------------------
  // 11. FAQ ACCORDION
  // -------------------------------------------------------
  document.querySelectorAll(".nl-faq-trigger").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".nl-faq-item");
      if (!item) return;
      var open = !item.classList.contains("is-open");
      document.querySelectorAll(".nl-faq-item.is-open").forEach(function (other) {
        if (other !== item) {
          other.classList.remove("is-open");
          other.querySelector(".nl-faq-trigger").setAttribute("aria-expanded", "false");
        }
      });
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  // -------------------------------------------------------
  // 12. SCROLL PROGRESS & GSAP CHOREOGRAPHY
  // -------------------------------------------------------
  var bar = document.getElementById("scrollProgressBar");
  function syncBar() {
    if (!bar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0).toFixed(4) + ")";
  }
  window.addEventListener("scroll", syncBar, { passive: true });
  syncBar();

  if (!reduceMotion && typeof gsap !== "undefined") {
    var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    tl.from(".nl-line", { yPercent: 112, duration: 0.72, stagger: 0.08, clearProps: "transform" })
      .from("[data-hero-copy]", { y: 18, opacity: 0, duration: 0.58, clearProps: "transform,opacity" }, "-=0.4")
      .from("#heroStage3D", { y: 30, opacity: 0, duration: 0.75, clearProps: "opacity" }, "-=0.45");

    if (typeof ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);

      gsap.to("#heroStage3D", {
        y: -18,
        rotationX: 0,
        ease: "none",
        scrollTrigger: {
          trigger: "#home",
          start: "top top",
          end: "bottom top",
          scrub: 0.5
        }
      });

      var stepsFill = document.getElementById("stepsProgressLine");
      if (stepsFill) {
        gsap.fromTo(stepsFill, { scaleX: 0.1 }, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#stepsSection",
            start: "top 82%",
            end: "bottom 58%",
            scrub: 0.5
          }
        });
      }

      gsap.utils.toArray("[data-reveal]").forEach(function (el) {
        gsap.from(el, {
          y: 20,
          opacity: 0,
          duration: 0.55,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: el, start: "top 88%", once: true }
        });
      });

      window.addEventListener("load", function () { ScrollTrigger.refresh(); });
    }
  }
});
