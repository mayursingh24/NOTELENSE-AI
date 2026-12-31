// =======================================================
//   NOTELENSE — 60FPS 3D OPTICAL LENS & GLYPH MATRIX
//   Caches layout via ResizeObserver and theme tokens via
//   MutationObserver (zero getComputedStyle / layout thrash
//   inside RAF). Offscreen-paused & reduced-motion safe.
// =======================================================

(function () {
  var canvases = document.querySelectorAll("[data-optical-canvas]");
  if (!canvases.length) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var GLYPHS = ["Σ", "∫", "λ", "∂", "Δ", "π", "≈", "→", "·", "§"];

  canvases.forEach(function (canvas) {
    var host = canvas.parentElement;
    if (!host) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var CELL = 38;
    var cells = [];
    var w = 0;
    var h = 0;
    var pointerX = 0.64;
    var pointerY = 0.36;
    var smoothX = 0.64;
    var smoothY = 0.36;
    var isVisible = true;
    var rafId = null;
    var tick = 0;
    var colors = { ink: "#f1f1ef", accent: "#e04856" };

    function readColors() {
      var cs = getComputedStyle(document.documentElement);
      colors.ink = cs.getPropertyValue("--nl-ink").trim() || "#f1f1ef";
      colors.accent = cs.getPropertyValue("--nl-accent").trim() || "#e04856";
    }

    function buildGrid() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth || 0;
      h = host.clientHeight || 0;
      if (!w || !h) return;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var cols = Math.ceil(w / CELL);
      var rows = Math.ceil(h / CELL);
      cells = [];
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          cells.push({
            x: x * CELL + CELL * 0.5,
            y: y * CELL + CELL * 0.5,
            char: GLYPHS[(x * 7 + y * 13) % GLYPHS.length],
            seed: ((x * 31 + y * 17) % 100) / 100
          });
        }
      }
    }

    function drawOpticalRings(cx, cy, radius) {
      var rings = [
        { r: radius, tilt: 0.42, speed: 0.008, dash: [4, 8], alpha: 0.24 },
        { r: radius * 0.72, tilt: -0.55, speed: -0.012, dash: [18, 10], alpha: 0.17 },
        { r: radius * 0.44, tilt: 0.25, speed: 0.016, dash: [2, 6], alpha: 0.28 }
      ];

      for (var k = 0; k < rings.length; k++) {
        var rg = rings[k];
        var angle = tick * rg.speed;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.scale(1, Math.cos(rg.tilt + Math.sin(tick * 0.006) * 0.15));
        ctx.beginPath();
        ctx.setLineDash(rg.dash);
        ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
        ctx.strokeStyle = colors.accent;
        ctx.globalAlpha = rg.alpha;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }
      ctx.setLineDash([]);
    }

    function draw() {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      smoothX += (pointerX - smoothX) * 0.07;
      smoothY += (pointerY - smoothY) * 0.07;

      var fx = smoothX * w;
      var fy = smoothY * h;

      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (var i = 0; i < cells.length; i++) {
        var c = cells[i];
        var dx = c.x - fx;
        var dy = c.y - fy;
        var distSq = dx * dx + dy * dy;
        var near = distSq < 78400 ? Math.max(0, 1 - Math.sqrt(distSq) / 280) : 0;
        var pulse = Math.sin(c.seed * 10 + tick * 0.03) * 0.5 + 0.5;
        var edgeFade = Math.max(0, 1 - Math.abs(c.y - h * 0.45) / (h * 0.62));
        var alpha = (0.04 + pulse * 0.035 + near * 0.3) * edgeFade;
        if (alpha < 0.015) continue;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = near > 0.24 ? colors.accent : colors.ink;
        ctx.fillText(c.char, c.x, c.y);
      }

      var ringRadius = Math.max(90, Math.min(200, Math.min(w, h) * 0.24));
      drawOpticalRings(fx, fy, ringRadius);
      ctx.globalAlpha = 1;
    }

    function loop() {
      if (!isVisible || reduceMotion) {
        rafId = null;
        return;
      }
      tick++;
      draw();
      rafId = requestAnimationFrame(loop);
    }

    if (finePointer && !reduceMotion) {
      host.addEventListener("pointermove", function (e) {
        var rect = host.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerX = (e.clientX - rect.left) / rect.width;
        pointerY = (e.clientY - rect.top) / rect.height;
      }, { passive: true });
    }

    if ("MutationObserver" in window) {
      var mo = new MutationObserver(function () {
        readColors();
        draw();
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () {
        buildGrid();
        draw();
      });
      ro.observe(host);
    } else {
      window.addEventListener("resize", function () {
        buildGrid();
        draw();
      }, { passive: true });
    }

    readColors();
    buildGrid();
    draw();

    if (!reduceMotion) {
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          isVisible = entries[0] && entries[0].isIntersecting;
          if (isVisible && !rafId) rafId = requestAnimationFrame(loop);
          else if (!isVisible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        }, { threshold: 0.04 });
        io.observe(host);
      }
      rafId = requestAnimationFrame(loop);
    }
  });
})();
