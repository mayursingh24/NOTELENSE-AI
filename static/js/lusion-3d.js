/**
 * NoteLense AI — Lusion-Inspired Interactive 3D WebGL Engine (Three.js r188)
 * Modes:
 *   - data-3d-mode="hero"    : Full sculptural refractive glass cluster + kinetic rings + particles
 *   - data-3d-mode="ambient" : Lightweight floating cobalt glass sculpture for Studio / Auth / History / Profile
 * Features:
 *   - Pointer inertia (smooth spring lerp)
 *   - Scroll-linked camera/group parallax
 *   - DPR capped at 2 for 60fps mobile & desktop
 *   - Pauses automatically when tab hidden or offscreen
 *   - Respects prefers-reduced-motion
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

function initLusion3D(canvas) {
  if (!canvas) return;

  const mode = canvas.getAttribute("data-3d-mode") || "hero";
  const isAmbient = mode === "ambient";
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    // WebGL unavailable — CSS fallback backdrop remains visible
    canvas.style.display = "none";
    return;
  }

  const getSize = () => {
    const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : null;
    const width = rect && rect.width > 0 ? rect.width : window.innerWidth;
    const height = rect && rect.height > 0 ? rect.height : window.innerHeight;
    return { width, height };
  };

  let { width, height } = getSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0, 0, isAmbient ? 9.5 : 7.8);

  // Studio Lighting Rig (Calm Crimson Red + Warm Key + Soft Rim)
  const ambientLight = new THREE.AmbientLight(0xf2ecec, isAmbient ? 0.45 : 0.6);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(5, 6, 6);
  scene.add(keyLight);

  const cobaltLight = new THREE.PointLight(0xd92626, isAmbient ? 10 : 20, 26, 1.4);
  cobaltLight.position.set(-4.5, -2.5, 4);
  scene.add(cobaltLight);

  const rimLight = new THREE.PointLight(0xff8a8a, isAmbient ? 6 : 11, 24, 1.6);
  rimLight.position.set(4.5, 3.2, -3);
  scene.add(rimLight);

  const backLight = new THREE.DirectionalLight(0x8a1111, 1.1);
  backLight.position.set(0, -4, -6);
  scene.add(backLight);

  // Main Sculptural Cluster
  const root = new THREE.Group();
  scene.add(root);

  const glassCobaltMat = new THREE.MeshPhysicalMaterial({
    color: 0xd92626,
    emissive: 0x3b0505,
    emissiveIntensity: 0.35,
    metalness: 0.22,
    roughness: 0.14,
    transmission: isAmbient ? 0.38 : 0.62,
    thickness: 1.5,
    ior: 1.46,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    reflectivity: 0.9,
    transparent: true,
    opacity: isAmbient ? 0.32 : 0.94,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8d8dc,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
    transparent: isAmbient,
    opacity: isAmbient ? 0.24 : 1.0,
  });

  const obsidianGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x111116,
    emissive: 0x1f0505,
    emissiveIntensity: 0.25,
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    transparent: isAmbient,
    opacity: isAmbient ? 0.28 : 1.0,
  });

  const floatingNodes = [];
  const geometries = [];

  if (!isAmbient) {
    // HERO: NoteLense 3D Optical Lens + Floating Note Page
    const lensGroup = new THREE.Group();

    // 1. Outer precision optical lens barrel
    const barrelGeo = new THREE.TorusGeometry(1.42, 0.16, 28, 96);
    geometries.push(barrelGeo);
    const barrelMesh = new THREE.Mesh(barrelGeo, chromeMat);
    lensGroup.add(barrelMesh);

    // 2. Inner glossy optical glass lens element
    const glassGeo = new THREE.CylinderGeometry(1.28, 1.28, 0.12, 64);
    geometries.push(glassGeo);
    const glassMesh = new THREE.Mesh(glassGeo, glassCobaltMat);
    glassMesh.rotation.x = Math.PI / 2;
    lensGroup.add(glassMesh);

    // 3. Inner aperture ring
    const apertureGeo = new THREE.TorusGeometry(0.86, 0.045, 16, 64);
    geometries.push(apertureGeo);
    const apertureMesh = new THREE.Mesh(apertureGeo, chromeMat);
    apertureMesh.position.z = 0.09;
    lensGroup.add(apertureMesh);

    // 4. Floating Note Page behind the lens
    const noteGeo = new THREE.BoxGeometry(1.45, 1.9, 0.04);
    geometries.push(noteGeo);
    const noteMesh = new THREE.Mesh(noteGeo, obsidianGlassMat);
    noteMesh.position.set(-0.65, -0.15, -0.55);
    noteMesh.rotation.set(0.08, 0.25, -0.12);
    lensGroup.add(noteMesh);

    // 5. Highlighted citation bar on the note page
    const citeGeo = new THREE.BoxGeometry(0.9, 0.07, 0.055);
    geometries.push(citeGeo);
    const citeMesh = new THREE.Mesh(citeGeo, glassCobaltMat);
    citeMesh.position.set(-0.65, 0.35, -0.52);
    citeMesh.rotation.set(0.08, 0.25, -0.12);
    lensGroup.add(citeMesh);

    lensGroup.rotation.set(0.22, -0.35, 0.08);
    root.add(lensGroup);
    floatingNodes.push({ mesh: lensGroup, baseY: 0, speed: 0.32, amp: 0.1, rotX: 0.06, rotY: 0.12 });

    // Single Precision Brushed-Steel Ring
    const ringGeo1 = new THREE.TorusGeometry(2.68, 0.032, 20, 128);
    geometries.push(ringGeo1);
    const ring1 = new THREE.Mesh(ringGeo1, chromeMat);
    ring1.rotation.set(1.18, 0.3, 0.14);
    root.add(ring1);
    floatingNodes.push({ mesh: ring1, baseY: 0, speed: 0.24, amp: 0.06, rotX: -0.04, rotY: 0.1 });

    // Minimalist counterweight spheres (only 2 for calm balance)
    const sphereGeo = new THREE.SphereGeometry(0.36, 40, 40);
    geometries.push(sphereGeo);
    const satSpecs = [
      { pos: [-2.8, 1.15, 0.5], scale: 1.0, mat: chromeMat, speed: 0.42 },
      { pos: [2.7, -1.1, 0.7], scale: 0.78, mat: obsidianGlassMat, speed: 0.38 },
    ];

    satSpecs.forEach((s, idx) => {
      const m = new THREE.Mesh(sphereGeo, s.mat);
      m.position.set(s.pos[0], s.pos[1], s.pos[2]);
      m.scale.setScalar(s.scale);
      root.add(m);
      floatingNodes.push({
        mesh: m,
        baseY: s.pos[1],
        speed: s.speed,
        amp: 0.12 + idx * 0.02,
        rotX: 0.12,
        rotY: 0.1,
      });
    });
  } else {
    // AMBIENT: Minimalist single red optical ring for quiet depth behind UI
    const ringGeo = new THREE.TorusGeometry(2.85, 0.028, 16, 96);
    geometries.push(ringGeo);
    const ringA = new THREE.Mesh(ringGeo, glassCobaltMat);
    ringA.position.set(3.4, 1.3, -2.8);
    ringA.rotation.set(1.1, 0.4, 0.2);
    root.add(ringA);
    floatingNodes.push({ mesh: ringA, baseY: 1.3, speed: 0.18, amp: 0.14, rotX: 0.04, rotY: 0.08 });
  }

  // Sparse Subtle Particle Field (reduced clutter)
  const particleCount = isAmbient ? 32 : 85;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const r = (isAmbient ? 5 : 4.5) + Math.random() * 7.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi) - 1.5;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometries.push(particleGeo);

  const particleMat = new THREE.PointsMaterial({
    color: 0xffb3b3,
    size: isAmbient ? 0.026 : 0.032,
    transparent: true,
    opacity: isAmbient ? 0.22 : 0.4,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Responsive layout adjustment (keep sculpture framed cleanly on mobile & desktop)
  function updateScaleForViewport() {
    const scale = width < 640 ? 0.68 : width < 1024 ? 0.84 : 1.0;
    root.scale.setScalar(scale);
    if (!isAmbient) {
      root.position.x = width < 960 ? 0 : 0.0;
      root.position.y = width < 640 ? 0.2 : 0.0;
    }
  }
  updateScaleForViewport();

  // Pointer & Scroll State
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollNorm = 0;
  let visible = true;

  function onPointerMove(e) {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    pointer.tx = nx;
    pointer.ty = ny;
  }

  function onScroll() {
    const maxScroll = Math.max(1, window.innerHeight * 1.2);
    scrollNorm = Math.min(1.5, Math.max(0, window.scrollY / maxScroll));
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });

  // Pause rendering when canvas is scrolled far out of view (hero mode)
  let observer = null;
  if (!isAmbient && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);
  }

  const onResize = () => {
    const sz = getSize();
    width = sz.width;
    height = sz.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    updateScaleForViewport();
  };
  window.addEventListener("resize", onResize);

  const timer = new THREE.Timer();
  timer.connect(document);

  function renderFrame() {
    if (!visible) return;

    timer.update();
    const t = timer.getElapsed();
    const dt = Math.min(0.05, timer.getDelta());

    // Smooth pointer inertia
    pointer.x += (pointer.tx - pointer.x) * (reducedMotion ? 0.02 : 0.055);
    pointer.y += (pointer.ty - pointer.y) * (reducedMotion ? 0.02 : 0.055);

    if (!reducedMotion) {
      root.rotation.y = pointer.x * 0.42 + t * 0.06;
      root.rotation.x = -pointer.y * 0.28 + scrollNorm * 0.35;
      root.position.z = -scrollNorm * (isAmbient ? 0.5 : 2.1);

      particles.rotation.y = t * 0.02 + pointer.x * 0.08;
      particles.rotation.x = pointer.y * 0.05;

      for (let i = 0; i < floatingNodes.length; i++) {
        const n = floatingNodes[i];
        n.mesh.position.y = n.baseY + Math.sin(t * n.speed + i * 1.3) * n.amp;
        n.mesh.rotation.x += dt * n.rotX;
        n.mesh.rotation.y += dt * n.rotY;
      }
    }

    renderer.render(scene, camera);
  }

  if (reducedMotion) {
    renderFrame();
  } else {
    renderer.setAnimationLoop(renderFrame);
  }

  // Cleanup hook
  window.addEventListener("beforeunload", () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    if (observer) observer.disconnect();
    timer.dispose();
    geometries.forEach((g) => g.dispose());
    glassCobaltMat.dispose();
    chromeMat.dispose();
    obsidianGlassMat.dispose();
    particleMat.dispose();
    renderer.dispose();
  });
}

// Auto-mount on every canvas tagged with [data-3d-mode]
document.querySelectorAll("canvas[data-3d-mode]").forEach(initLusion3D);
