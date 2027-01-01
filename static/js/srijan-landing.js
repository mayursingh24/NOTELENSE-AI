// Srijan 2K26-inspired Interactive Grid, Spotlight, Mobile Nav, FAQ & Motion.dev Animations
(function () {
  // 1. Mouse-tracking radial orange spotlight
  document.addEventListener("pointermove", function (e) {
    document.documentElement.style.setProperty("--mx", e.clientX + "px");
    document.documentElement.style.setProperty("--my", e.clientY + "px");
  });

  // 2. Subtle square grid canvas + glowing intersection dots & floating orange embers
  var canvas = document.getElementById("gridCanvas");
  if (canvas) {
    var ctx = canvas.getContext("2d");
    var prefersReducedGrid = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var step = 48;
    var embers = [];
    for (var i = 0; i < 28; i++) {
      embers.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1.5 + Math.random() * 2.5,
        vy: -0.18 - Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.2,
        phase: Math.random() * Math.PI * 2
      });
    }

    function resizeGrid() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function renderGrid(t) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Grid lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      for (var x = 0; x < canvas.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (var y = 0; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Subtle orange intersection dots
      ctx.fillStyle = "rgba(255, 106, 0, 0.16)";
      for (var gx = 0; gx < canvas.width; gx += step) {
        for (var gy = 0; gy < canvas.height; gy += step) {
          ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
      }

      // Floating glowing orange ember dots
      if (!prefersReducedGrid) {
        for (var j = 0; j < embers.length; j++) {
          var p = embers[j];
          p.y += p.vy;
          p.x += p.vx;
          if (p.y < -10) p.y = canvas.height + 10;
          if (p.x < -10) p.x = canvas.width + 10;
          if (p.x > canvas.width + 10) p.x = -10;

          var alpha = 0.22 + 0.28 * (0.5 + 0.5 * Math.sin((t || 0) * 0.002 + p.phase));
          var grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
          grad.addColorStop(0, "rgba(255, 138, 51, " + alpha.toFixed(3) + ")");
          grad.addColorStop(1, "rgba(255, 106, 0, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(renderGrid);
      }
    }

    resizeGrid();
    window.addEventListener("resize", resizeGrid);
    if (prefersReducedGrid) {
      renderGrid(0);
    } else {
      requestAnimationFrame(renderGrid);
    }
  }

  // 3. Mobile menu toggle
  var menuBtn = document.getElementById("menuToggle");
  var navPill = document.getElementById("navCapsule");
  if (menuBtn && navPill) {
    menuBtn.addEventListener("click", function () {
      var open = navPill.classList.toggle("mobile-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    navPill.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navPill.classList.remove("mobile-open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 4. FAQ Accordion
  document.querySelectorAll(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      if (item) item.classList.toggle("open");
    });
  });

  // 5. Motion.dev (motion@11) scroll-triggered reveals & spring micro-interactions
  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReduced) {
    import("https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm")
      .then(function (m) {
        var animate = m.animate;
        var inView = m.inView;
        var stagger = m.stagger;

        inView(".glance", function (info) {
          animate(
            info.target.querySelectorAll("li"),
            { opacity: [0, 1], y: [24, 0] },
            { duration: 0.55, delay: stagger(0.08), easing: [0.22, 1, 0.36, 1] }
          );
        }, { amount: 0.2 });

        inView(".grid-2, .grid-3", function (info) {
          animate(
            info.target.querySelectorAll(".glass-card, .person-card"),
            { opacity: [0, 1], y: [22, 0] },
            { duration: 0.5, delay: stagger(0.09), easing: [0.22, 1, 0.36, 1] }
          );
        }, { amount: 0.15 });

        inView(".faq-list", function (info) {
          animate(
            info.target.querySelectorAll(".faq-item"),
            { opacity: [0, 1], x: [-16, 0] },
            { duration: 0.45, delay: stagger(0.07), easing: [0.22, 1, 0.36, 1] }
          );
        }, { amount: 0.2 });
      })
      .catch(function () {
        // Fallback: elements remain visible if CDN is unreachable
      });
  }
  // 6. Three.js 3D Optical Torus-Knot & Lens Ring behind Hero
  var hero3d = document.getElementById("hero3dCanvas");
  if (hero3d && !prefersReduced) {
    import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js")
      .then(function (THREE) {
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(45, hero3d.clientWidth / (hero3d.clientHeight || 1), 0.1, 100);
        camera.position.z = 6.2;

        var renderer = new THREE.WebGLRenderer({ canvas: hero3d, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(hero3d.clientWidth, hero3d.clientHeight, false);

        var ambient = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambient);

        var keyLight = new THREE.DirectionalLight(0xff8a33, 3.2);
        keyLight.position.set(4, 5, 5);
        scene.add(keyLight);

        var rimLight = new THREE.PointLight(0xff5b00, 4.5, 18);
        rimLight.position.set(-4, -3, 3);
        scene.add(rimLight);

        var knotGeo = new THREE.TorusKnotGeometry(1.45, 0.42, 160, 28, 2, 3);
        var knotMat = new THREE.MeshPhysicalMaterial({
          color: 0xcc4400,
          emissive: 0x2a0c00,
          metalness: 0.35,
          roughness: 0.18,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1
        });
        var knot = new THREE.Mesh(knotGeo, knotMat);
        scene.add(knot);

        var ringGeo = new THREE.TorusGeometry(2.35, 0.035, 16, 100);
        var ringMat = new THREE.MeshStandardMaterial({
          color: 0xff8a33,
          metalness: 0.85,
          roughness: 0.15
        });
        var ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI * 0.35;
        ring.rotation.y = Math.PI * 0.15;
        scene.add(ring);

        var targetX = 0, targetY = 0;
        document.addEventListener("pointermove", function (e) {
          targetX = (e.clientX / window.innerWidth - 0.5) * 0.6;
          targetY = (e.clientY / window.innerHeight - 0.5) * 0.4;
        });

        function onResize3D() {
          if (!hero3d.parentElement) return;
          var w = hero3d.parentElement.clientWidth;
          var h = hero3d.parentElement.clientHeight;
          camera.aspect = w / (h || 1);
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }
        window.addEventListener("resize", onResize3D);

        function animate3D(t) {
          requestAnimationFrame(animate3D);
          var s = t * 0.0004;
          knot.rotation.y = s + targetX;
          knot.rotation.x = s * 0.6 + targetY;
          ring.rotation.z = -s * 0.8;
          renderer.render(scene, camera);
        }
        requestAnimationFrame(animate3D);
      })
      .catch(function () {});
  }
})();
