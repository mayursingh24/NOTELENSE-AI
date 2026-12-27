// =======================================================
//   NOTELENSE — 4-THEME VIEW TRANSITION, 3D STAGE,
//   BENTO SPOTLIGHT, LIVE DEMOS & GSAP CHOREOGRAPHY (v9.0)
// =======================================================

document.addEventListener("DOMContentLoaded", function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. 4-Theme Switcher with smooth View Transition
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

  // 2. Mobile Nav Drawer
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
    navLinks.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  // 3. 3D Hero Stage Pointer Tilt (desktop fine pointers only)
  if (finePointer && !reduceMotion) {
    var stage3D = document.getElementById("heroStage3D");
    if (stage3D && typeof gsap !== "undefined") {
      var rotY = gsap.quickTo(stage3D, "rotationY", { duration: 0.6, ease: "power3.out" });
      var rotX = gsap.quickTo(stage3D, "rotationX", { duration: 0.6, ease: "power3.out" });
      window.addEventListener("pointermove", function (e) {
        if (window.scrollY > window.innerHeight * 0.9 || window.innerWidth < 960) return;
        rotY(((e.clientX / window.innerWidth) - 0.5) * 5.5);
        rotX(((e.clientY / window.innerHeight) - 0.5) * -4);
      }, { passive: true });
    }
  }

  // Hero Satellite Mini Flip Card
  var miniFlip = document.getElementById("heroMiniFlip");
  if (miniFlip) {
    miniFlip.addEventListener("click", function () { miniFlip.classList.toggle("is-flipped"); });
  }

  // Kinetic Scroll-Scrubbed Statement & 3D Stage Scroll Un-Tilt
  if (!reduceMotion && typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);

    var kineticLine = document.getElementById("kineticScrollLine");
    if (kineticLine) {
      gsap.fromTo(kineticLine, { x: 40 }, {
        x: -220,
        ease: "none",
        scrollTrigger: {
          trigger: ".nl-kinetic-band",
          start: "top bottom",
          end: "bottom top",
          scrub: 1
        }
      });
    }

    var stageWin = document.querySelector(".nl-studio-win");
    if (stageWin && window.innerWidth >= 900) {
      gsap.fromTo(stageWin,
        { rotateX: 16, scale: 0.93, y: 24 },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: "#heroStageWrap",
            start: "top 90%",
            end: "center center",
            scrub: 0.7
          }
        }
      );
      gsap.to(".nl-sat-left", {
        y: -26,
        ease: "none",
        scrollTrigger: { trigger: "#heroStageWrap", start: "top bottom", end: "bottom top", scrub: 1 }
      });
      gsap.to(".nl-sat-right", {
        y: -40,
        ease: "none",
        scrollTrigger: { trigger: "#heroStageWrap", start: "top bottom", end: "bottom top", scrub: 1 }
      });
    }
  }

  // Magnetic Primary CTA Buttons
  if (finePointer && !reduceMotion && typeof gsap !== "undefined") {
    document.querySelectorAll(".nl-btn-primary.nl-btn-lg").forEach(function (btn) {
      var mx = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
      var my = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        mx(((e.clientX - r.left) / r.width - 0.5) * 10);
        my(((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      btn.addEventListener("pointerleave", function () { mx(0); my(0); });
    });
  }

  // Command Palette (Ctrl+K / Cmd+K)
  var cmdBackdrop = document.getElementById("nlCmdPalette");
  var cmdTrigger = document.getElementById("cmdPaletteTrigger");
  var cmdInput = document.getElementById("nlCmdInput");
  var cmdItems = document.querySelectorAll("#nlCmdList .nl-cmd-item");

  var lastFocusedEl = null;

  function openCmd() {
    if (!cmdBackdrop) return;
    lastFocusedEl = document.activeElement;
    cmdBackdrop.classList.add("is-open");
    if (cmdInput) { cmdInput.value = ""; cmdInput.focus(); }
    cmdItems.forEach(function (it) { it.style.display = "flex"; });
  }
  function closeCmd() {
    if (!cmdBackdrop) return;
    cmdBackdrop.classList.remove("is-open");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }
  if (cmdTrigger) cmdTrigger.addEventListener("click", openCmd);
  if (cmdBackdrop) {
    cmdBackdrop.addEventListener("click", function (e) {
      if (e.target === cmdBackdrop) closeCmd();
    });
  }
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdBackdrop && cmdBackdrop.classList.contains("is-open")) closeCmd();
      else openCmd();
    } else if (e.key === "Escape" && cmdBackdrop && cmdBackdrop.classList.contains("is-open")) {
      closeCmd();
    }
  });
  if (cmdInput) {
    cmdInput.addEventListener("input", function () {
      var q = cmdInput.value.trim().toLowerCase();
      cmdItems.forEach(function (it) {
        it.style.display = it.textContent.toLowerCase().indexOf(q) !== -1 ? "flex" : "none";
      });
    });
  }
  cmdItems.forEach(function (it) {
    it.addEventListener("click", function () {
      var href = it.getAttribute("data-cmd-href");
      var theme = it.getAttribute("data-cmd-theme");
      var scrollTarget = it.getAttribute("data-cmd-scroll");
      closeCmd();
      if (href) { window.location.href = href; }
      else if (theme) { applyTheme(theme); }
      else if (scrollTarget) {
        var el = document.querySelector(scrollTarget);
        if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      }
    });
  });

  // Interactive Citation Cross-Highlight in Hero Stage
  document.querySelectorAll(".nl-out-item").forEach(function (item) {
    item.addEventListener("mouseenter", function () {
      item.classList.add("is-linked");
      var mark = document.querySelector(".nl-source-mark");
      if (mark) mark.style.background = "var(--nl-accent-bg)";
    });
    item.addEventListener("mouseleave", function () {
      item.classList.remove("is-linked");
    });
  });

  // 4. Live Hero Studio Format Switcher (PDF / Scan / DOCX)
  var STAGE_SAMPLES = {
    pdf: {
      file: "Operating_Systems_Unit3.pdf",
      meta: "4 pages indexed",
      srcLabel: "Selectable PDF text",
      srcPage: "Page 4",
      srcTitle: "Unit III — Deadlocks",
      srcText: "A deadlock situation on a resource can arise if and only if four conditions hold simultaneously: Mutual exclusion, Hold and wait, No preemption, and Circular wait.",
      srcFoot: "PyPDF2 extraction with page marker",
      cite: "[Page 4]",
      resMode: "Smart Summary",
      resTitle: "Coffman conditions for deadlock",
      items: [
        ["Mutual exclusion", "Resource held exclusively by one process."],
        ["Hold and wait", "Holds one unit while requesting another."],
        ["No preemption", "Released voluntarily on completion."],
        ["Circular wait", "Closed cycle of waiting processes."]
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
      srcFoot: "Gemini Vision + Tesseract OCR",
      cite: "[Page 12]",
      resMode: "Ask Your PDF",
      resTitle: "Banker's Algorithm safety check",
      items: [
        ["Initial state", "Set Work = Available and Finish[i] = false."],
        ["Find candidate", "Select unfinished process with Need[i] <= Work."],
        ["Release units", "Add Allocation[i] to Work when simulated."],
        ["Safe verdict", "System is safe only if all processes finish."]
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
      srcFoot: "python-docx structural parser",
      cite: "[Page 19]",
      resMode: "7-Mark Exam Outline",
      resTitle: "Thrashing and working-set control",
      items: [
        ["Definition", "Excessive paging leaving minimal execution time."],
        ["Root cause", "Multiprogramming exceeds available frames."],
        ["Symptom", "High page faults paired with CPU drop."],
        ["Mitigation", "Track working-set window and suspend excess."]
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
        document.getElementById("stageSourceFoot").textContent = data.srcFoot;
        document.getElementById("stageCite").textContent = data.cite;
        document.getElementById("stageResultMode").textContent = data.resMode;
        document.getElementById("stageResultTitle").textContent = data.resTitle;
        document.getElementById("stageResultQuote").textContent = data.quote;
        document.getElementById("stageResultGrid").innerHTML = data.items.map(function (pair) {
          return '<div class="nl-out-item"><strong>' + pair[0] + '</strong><span>' + pair[1] + '</span></div>';
        }).join("");
        if (stageBody) stageBody.classList.remove("is-swapping");
        var srcPane = document.querySelector(".nl-win-source");
        if (srcPane && !reduceMotion) {
          srcPane.classList.remove("is-scanning");
          void srcPane.offsetWidth;
          srcPane.classList.add("is-scanning");
        }
      }, reduceMotion ? 0 : 110);
    });
  });

  // 5. Bento 1: Summary Depth Switcher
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
      title: "Coffman conditions (exam points)",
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
      }, reduceMotion ? 0 : 110);
    });
  });

  // 6. Bento 2: 3D Flashcards + Tilt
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
  var flashcard = document.getElementById("demoFlipCard");
  if (flashcard) {
    flashcard.addEventListener("click", function (e) {
      if (e.target.closest(".nl-rate-btn")) return;
      flashcard.style.transform = "";
      flashcard.classList.toggle("is-flipped");
    });
    flashcard.addEventListener("keydown", function (e) {
      if ((e.key === " " || e.key === "Enter") && !e.target.closest(".nl-rate-btn")) {
        e.preventDefault();
        flashcard.style.transform = "";
        flashcard.classList.toggle("is-flipped");
      }
    });
    if (finePointer && !reduceMotion) {
      flashcard.addEventListener("pointermove", function (e) {
        if (flashcard.classList.contains("is-flipped")) return;
        var r = flashcard.getBoundingClientRect();
        var rx = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * -3;
        var ry = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 4;
        flashcard.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      });
      flashcard.addEventListener("pointerleave", function () {
        if (!flashcard.classList.contains("is-flipped")) flashcard.style.transform = "";
      });
    }
    document.querySelectorAll(".nl-rate-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        document.getElementById("flashStatusNote").textContent = "Rated " + btn.textContent.trim();
        flashcard.style.transform = "";
        flashcard.classList.remove("is-flipped");
        flashcard.classList.add("is-swiping");
        setTimeout(function () {
          cardIdx = (cardIdx + 1) % CARDS.length;
          var c = CARDS[cardIdx];
          document.getElementById("flashCounterNum").textContent = c.num;
          document.getElementById("flashPageNum").textContent = c.page;
          document.getElementById("flashQuestionText").textContent = c.q;
          document.getElementById("flashAnswerList").innerHTML = c.items.map(function (t) { return "<li>" + t + "</li>"; }).join("");
          flashcard.classList.remove("is-swiping");
        }, reduceMotion ? 0 : 210);
      });
    });
  }

  // 7. Bento 3: Timed Quiz + SVG Accuracy Ring
  var quizOpts = document.querySelectorAll(".nl-quiz-opt");
  var quizNote = document.getElementById("quizFeedbackText");
  var quizRing = document.getElementById("quizRingFg");
  quizOpts.forEach(function (opt) {
    opt.addEventListener("click", function () {
      var ok = opt.getAttribute("data-correct") === "true";
      quizOpts.forEach(function (b) {
        b.classList.remove("is-correct", "is-wrong");
        b.querySelector(".nl-quiz-tag").textContent = "";
      });
      opt.classList.add(ok ? "is-correct" : "is-wrong");
      opt.querySelector(".nl-quiz-tag").textContent = ok ? "Correct" : "Review";
      if (quizRing) {
        quizRing.style.strokeDashoffset = ok ? "14" : "68";
        quizRing.style.stroke = ok ? "var(--nl-ok)" : "var(--nl-bad)";
      }
      if (quizNote) {
        quizNote.textContent = ok
          ? "FIFO lacks stack inclusion [Page 19]."
          : "Flagged to Mistake Notebook (under 60%). Try FIFO.";
      }
    });
  });

  // 8. Bento 4: Voice Tutor
  var vLang = "hi";
  var vTexts = {
    hi: "Deadlock se bachne ke liye chaar conditions me se ek ko tod do.",
    en: "To prevent deadlock, break any one of the four Coffman conditions."
  };
  var vHi = document.getElementById("voiceHiBtn");
  var vEn = document.getElementById("voiceEnBtn");
  var vPlay = document.getElementById("voicePlayBtn");
  var vIconPlay = document.getElementById("voiceIconPlay");
  var vIconStop = document.getElementById("voiceIconStop");
  var vWave = document.getElementById("voiceWave");
  var vQuote = document.getElementById("voiceQuote");

  function setSpeaking(on) {
    if (vIconPlay) vIconPlay.hidden = on;
    if (vIconStop) vIconStop.hidden = !on;
    if (vWave) vWave.classList.toggle("is-playing", on);
  }
  if (vHi && vEn) {
    vHi.addEventListener("click", function () {
      vLang = "hi"; vHi.classList.add("is-active"); vEn.classList.remove("is-active");
      vQuote.textContent = '"' + vTexts.hi + '"';
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setSpeaking(false);
    });
    vEn.addEventListener("click", function () {
      vLang = "en"; vEn.classList.add("is-active"); vHi.classList.remove("is-active");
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

  // 9. Bento 5: Ask PDF & Exam Mode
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
      q: "Define thrashing in operating systems",
      a: "Excessive paging where the OS spends more time swapping frames between RAM and disk than executing instructions.",
      flow: "High Page Faults -> Low CPU Utilization -> Thrashing"
    },
    "7m": {
      badge: "[Section B]",
      mode: "7-Mark Answer",
      q: "Explain logical-to-physical translation with a TLB",
      a: "The CPU splits a logical address into page number p and offset d; a TLB hit supplies physical frame f in a single memory cycle.",
      flow: "Logical (p | d) -> TLB Hit? -> Frame (f | d) -> Physical RAM"
    },
    "10m": {
      badge: "[Section C]",
      mode: "10-Mark Answer",
      q: "Compare prevention, Banker's avoidance, and victim recovery",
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
      }, reduceMotion ? 0 : 110);
    });
  });

  // 10. Before / After Drag Loupe
  var stage = document.getElementById("loupeStage");
  var overlay = document.getElementById("loupeOverlay");
  var line = document.getElementById("loupeDivider");
  var knob = document.getElementById("loupeHandle");
  var presetBtns = document.querySelectorAll(".nl-seg-btn[data-loupe-pct]");
  var pct = 50;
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
    b.addEventListener("click", function () {
      if (!reduceMotion && typeof gsap !== "undefined") {
        var obj = { v: pct };
        gsap.to(obj, {
          v: Number(b.getAttribute("data-loupe-pct")),
          duration: 0.45,
          ease: "power3.out",
          onUpdate: function () { setLoupe(obj.v); }
        });
      } else {
        setLoupe(Number(b.getAttribute("data-loupe-pct")));
      }
    });
  });

  // Interactive Upwise Spaced Repetition Streak Dots
  var CHECK_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  document.querySelectorAll(".nl-streak-dot").forEach(function (dot, idx) {
    dot.setAttribute("role", "button");
    dot.setAttribute("tabindex", "0");
    dot.setAttribute("aria-label", "Toggle Day " + (idx + 1) + " review");
    function toggle() {
      var done = dot.classList.toggle("is-today");
      dot.classList.remove("is-done");
      dot.innerHTML = done ? CHECK_SVG : String(idx + 1);
      if (!reduceMotion && typeof gsap !== "undefined") {
        gsap.fromTo(dot, { scale: 0.78 }, { scale: 1, duration: 0.36, ease: "back.out(2.2)" });
      }
    }
    dot.addEventListener("click", toggle);
    dot.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
    });
  });

  // Interactive iOS tactile spring pop on Bento switches
  document.querySelectorAll(".nl-seg-btn, .nl-quiz-opt").forEach(function (el) {
    el.addEventListener("click", function () {
      if (!reduceMotion && typeof gsap !== "undefined") {
        gsap.fromTo(el, { scale: 0.94 }, { scale: 1, duration: 0.38, ease: "back.out(2.0)", clearProps: "transform" });
      }
    });
  });

  // 11. FAQ Accordion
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

  // 12. Scroll Progress + GSAP Choreography
  var bar = document.getElementById("scrollProgressBar");
  function syncBar() {
    if (!bar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0).toFixed(4) + ")";
  }
  window.addEventListener("scroll", syncBar, { passive: true });
  syncBar();

  if (typeof gsap !== "undefined") {
    var mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".nl-line", { yPercent: 112, duration: 0.78, stagger: 0.09, clearProps: "transform" })
        .from("[data-hero-anim]", { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.08, clearProps: "transform,visibility,opacity" }, "-=0.45")
        .from("#heroStage3D", { y: 36, autoAlpha: 0, scale: 0.97, rotationX: 8, duration: 0.85, clearProps: "visibility,opacity" }, "-=0.5")
        .from(".nl-sat", { y: 20, autoAlpha: 0, duration: 0.6, stagger: 0.1, clearProps: "visibility,opacity" }, "-=0.45");

      if (typeof ScrollTrigger !== "undefined") {
        gsap.registerPlugin(ScrollTrigger);

        gsap.to("#heroStage3D", {
          y: -20,
          rotationX: 0,
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: "#home", start: "top top", end: "bottom top", scrub: 0.55 }
        });

        var stepsFill = document.getElementById("stepsProgressLine");
        if (stepsFill) {
          gsap.fromTo(stepsFill, { scaleX: 0.1 }, {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger: "#stepsRow", start: "top 85%", end: "bottom 55%", scrub: 0.5 }
          });
        }

        gsap.from("[data-step]", {
          y: 18,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform,visibility,opacity",
          scrollTrigger: { trigger: "#stepsRow", start: "top 84%", once: true }
        });

        gsap.utils.toArray(".statement-wipe").forEach(function (el) {
          gsap.fromTo(el,
            { clipPath: "inset(0 18% 0 0)" },
            {
              clipPath: "inset(0 0% 0 0)",
              duration: 0.7,
              ease: "power3.out",
              clearProps: "clipPath",
              scrollTrigger: { trigger: el, start: "top 86%", once: true }
            }
          );
        });

        gsap.utils.toArray("[data-reveal]").forEach(function (el) {
          gsap.from(el, {
            y: 22,
            autoAlpha: 0,
            duration: 0.58,
            ease: "power3.out",
            clearProps: "transform,visibility,opacity",
            scrollTrigger: { trigger: el, start: "top 88%", once: true }
          });
        });

        window.addEventListener("load", function () { ScrollTrigger.refresh(); });
      }
    });
  }
});
