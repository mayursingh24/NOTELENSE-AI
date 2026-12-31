// =======================================================
//   NOTELENSE — MOTION PRIMITIVES ENGINE (60FPS, LEAN)
//   1. 3D Perspective Spring Tilt ([data-tilt])
//   2. RAF-throttled Machined Spotlight ([data-spotlight])
//   3. Continuous Spring-Gliding Pill Indicators (.wm-seg-thumb)
//   4. Click-to-Copy Confirm on Citation Chips (.nl-cite)
// =======================================================

(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. 3D PERSPECTIVE TILT ([data-tilt])
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var factor = parseFloat(el.getAttribute("data-tilt-factor") || "5");
      var raf = null;
      var targetRx = 0;
      var targetRy = 0;

      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        targetRx = -py * factor;
        targetRy = px * factor;
        if (!raf) {
          raf = requestAnimationFrame(function () {
            el.style.transform =
              "perspective(1100px) rotateX(" + targetRx.toFixed(2) + "deg) rotateY(" +
              targetRy.toFixed(2) + "deg) translateZ(4px)";
            raf = null;
          });
        }
      }, { passive: true });

      el.addEventListener("pointerleave", function () {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        el.style.transform = "";
      });
    });
  }

  // 2. RAF-THROTTLED MACHINED SPOTLIGHT ([data-spotlight])
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-spotlight]").forEach(function (el) {
      var raf = null;
      var lastX = 0;
      var lastY = 0;

      el.addEventListener("pointermove", function (e) {
        lastX = e.clientX;
        lastY = e.clientY;
        if (!raf) {
          raf = requestAnimationFrame(function () {
            var r = el.getBoundingClientRect();
            el.style.setProperty("--sx", (lastX - r.left) + "px");
            el.style.setProperty("--sy", (lastY - r.top) + "px");
            raf = null;
          });
        }
      }, { passive: true });
    });
  }

  // 3. CONTINUOUS SPRING-GLIDING TAB / SEGMENTED INDICATORS
  var SEG_SELECTORS = ".nl-seg, .nl-wb-tabs, .level-switcher-group, .aktu-subtabs-row, .auth-specimen-tabs, .voice-lang-toggle";
  document.querySelectorAll(SEG_SELECTORS).forEach(function (group) {
    var btns = group.querySelectorAll("button");
    if (btns.length < 2) return;

    group.classList.add("wm-seg-host");
    var thumb = document.createElement("span");
    thumb.className = "wm-seg-thumb";
    thumb.setAttribute("aria-hidden", "true");
    group.insertBefore(thumb, group.firstChild);

    function syncThumb() {
      var active = group.querySelector(".is-active, .active") || btns[0];
      if (!active) return;
      thumb.style.width = active.offsetWidth + "px";
      thumb.style.transform = "translateX(" + active.offsetLeft + "px)";
    }

    requestAnimationFrame(syncThumb);
    window.addEventListener("resize", syncThumb, { passive: true });
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        requestAnimationFrame(syncThumb);
      });
    });
  });

  // 4. CLICK-TO-COPY CONFIRM ON CITATION CHIPS (.nl-cite)
  var COPY_CHECK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px;"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  document.querySelectorAll(".nl-cite").forEach(function (badge) {
    badge.style.cursor = "pointer";
    badge.title = "Click to copy citation";
    badge.addEventListener("click", function () {
      var original = badge.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(original).catch(function () {});
      }
      badge.innerHTML = COPY_CHECK_SVG + "Copied";
      setTimeout(function () {
        badge.textContent = original;
      }, 1200);
    });
  });
})();
