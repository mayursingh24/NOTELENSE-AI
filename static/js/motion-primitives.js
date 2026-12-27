// =======================================================
//   NOTELENSE — MOTION PRIMITIVES ENGINE
//   Inspired by motion-primitives.com & motion.dev:
//   1. 3D Perspective Spring Tilt ([data-tilt])
//   2. TextMorph ([data-text-morph])
//   3. Spring-Magnifying Floating Dock (.nl-dock)
//   4. Neutral Machined Spotlight ([data-spotlight])
// =======================================================

(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. 3D PERSPECTIVE TILT ([data-tilt])
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var factor = parseFloat(el.getAttribute("data-tilt-factor") || "6");
      var raf = null;
      var targetRx = 0, targetRy = 0;

      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        targetRx = -py * factor;
        targetRy = px * factor;
        if (!raf) {
          raf = requestAnimationFrame(function () {
            el.style.transform = "perspective(1100px) rotateX(" + targetRx.toFixed(2) + "deg) rotateY(" + targetRy.toFixed(2) + "deg) translateZ(4px)";
            raf = null;
          });
        }
      }, { passive: true });

      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });
  }

  // 2. NEUTRAL MACHINED SPOTLIGHT ([data-spotlight])
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-spotlight]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--sx", (e.clientX - r.left) + "px");
        el.style.setProperty("--sy", (e.clientY - r.top) + "px");
      }, { passive: true });
    });
  }

  // 3. TEXT MORPH ([data-text-morph])
  document.querySelectorAll("[data-text-morph]").forEach(function (el) {
    var raw = el.getAttribute("data-text-morph");
    if (!raw || reduceMotion) return;
    var phrases = raw.split("|").map(function (s) { return s.trim(); }).filter(Boolean);
    if (phrases.length < 2) return;
    var idx = 0;

    setInterval(function () {
      idx = (idx + 1) % phrases.length;
      el.classList.add("is-morphing-out");
      setTimeout(function () {
        el.textContent = phrases[idx];
        el.classList.remove("is-morphing-out");
        el.classList.add("is-morphing-in");
        setTimeout(function () {
          el.classList.remove("is-morphing-in");
        }, 280);
      }, 200);
    }, 3400);
  });

  // 4. SPRING-MAGNIFYING FLOATING DOCK (.nl-dock)
  var dock = document.getElementById("nlFloatingDock");
  if (dock && finePointer && !reduceMotion) {
    var items = dock.querySelectorAll(".nl-dock-item");
    var maxDist = 110;
    var maxScale = 1.42;

    dock.addEventListener("pointermove", function (e) {
      items.forEach(function (item) {
        var r = item.getBoundingClientRect();
        var center = r.left + r.width / 2;
        var dist = Math.abs(e.clientX - center);
        var ratio = Math.max(0, 1 - dist / maxDist);
        var eased = Math.sin(ratio * Math.PI * 0.5);
        var scale = 1 + (maxScale - 1) * eased;
        var lift = -6 * eased;
        item.style.transform = "translateY(" + lift.toFixed(1) + "px) scale(" + scale.toFixed(3) + ")";
      });
    }, { passive: true });

    dock.addEventListener("pointerleave", function () {
      items.forEach(function (item) {
        item.style.transform = "";
      });
    });
  }
  // 5. WATERMELON UI: CONTINUOUS SPRING-GLIDING TAB INDICATORS
  document.querySelectorAll(".nl-seg, .nl-win-switch").forEach(function (group) {
    var btns = group.querySelectorAll("button");
    if (btns.length < 2) return;

    group.classList.add("wm-seg-host");
    var thumb = document.createElement("span");
    thumb.className = "wm-seg-thumb";
    thumb.setAttribute("aria-hidden", "true");
    group.insertBefore(thumb, group.firstChild);

    function syncThumb() {
      var active = group.querySelector(".is-active") || btns[0];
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

  // 6. WATERMELON UI: CLICK-TO-COPY CONFIRM ON CITATION CHIPS
  var COPY_CHECK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px;"><polyline points="20 6 9 17 4 12"></polyline></svg>';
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
