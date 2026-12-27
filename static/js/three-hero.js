import * as THREE from "three";

// =======================================================
//   NOTELENSE — 3D OPTICAL GLASS LENS + STUDY NOTE SHEETS
//   Real refractive optical lens (MeshPhysicalMaterial)
//   hovering & tracking cursor over 3D layered note pages.
// =======================================================

function makeNotePageTexture(title, lines, badge, accentColor, isDark) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 960;
  const ctx = c.getContext("2d");

  // Page background
  ctx.fillStyle = isDark ? "#0e1526" : "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle ruled notebook lines
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.06)";
  ctx.lineWidth = 2;
  for (let y = 140; y < 900; y += 52) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(712, y);
    ctx.stroke();
  }

  // Left margin rule
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(104, 56);
  ctx.lineTo(104, 904);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Citation badge
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(56, 52, 160, 42);
  ctx.globalAlpha = 1;
  ctx.fillStyle = accentColor;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(badge, 74, 80);

  // Title
  ctx.fillStyle = isDark ? "#ffffff" : "#090d16";
  ctx.font = '600 38px "DM Sans", sans-serif';
  ctx.fillText(title, 128, 178);

  // Note lines
  ctx.fillStyle = isDark ? "#b4c2dc" : "#334155";
  ctx.font = '400 26px "DM Sans", sans-serif';
  lines.forEach((ln, idx) => {
    const y = 248 + idx * 62;
    if (ln.startsWith("*")) {
      // Highlighted key formula/definition
      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(122, y - 30, 580, 44);
      ctx.globalAlpha = 1;
      ctx.fillStyle = isDark ? "#ffffff" : "#090d16";
      ctx.font = '600 26px "DM Sans", sans-serif';
      ctx.fillText(ln.slice(1).trim(), 132, y);
      ctx.font = '400 26px "DM Sans", sans-serif';
      ctx.fillStyle = isDark ? "#b4c2dc" : "#334155";
    } else {
      ctx.fillText(ln, 128, y);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function mountThreeScene(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const host = canvas.parentElement;
  if (!host) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 6.4);

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    const theme = document.documentElement.getAttribute("data-theme") || "obsidian";
    const isDark = theme === "obsidian" || theme === "midnight";
    return {
      accent: cs.getPropertyValue("--nl-accent").trim() || "#00e5ff",
      ink: cs.getPropertyValue("--nl-ink").trim() || "#ffffff",
      isDark
    };
  }

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4, 5, 7);
  scene.add(keyLight);

  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  let themeState = readTheme();

  // 1. Back Study Sheet (Exam 7-Mark Outline)
  const backTex = makeNotePageTexture(
    "Exam Mode · 7 Marks",
    [
      "Q. Explain Banker's Algorithm.",
      "*Safe State: Need[i] <= Work",
      "1. Initialize Work = Available",
      "2. Find unfinished process i",
      "3. Simulate Finish[i] = true",
      "4. Release Allocation[i]",
      "*Zero deadlock guarantee."
    ],
    "[Page 12]",
    themeState.accent,
    themeState.isDark
  );
  const backSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 3.2),
    new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.5, metalness: 0.05 })
  );
  backSheet.position.set(0.55, -0.18, -0.65);
  backSheet.rotation.set(0.04, -0.22, -0.09);
  stageGroup.add(backSheet);

  // 2. Front Study Sheet (Primary Note Page)
  const frontTex = makeNotePageTexture(
    "Unit III — Deadlocks",
    [
      "Coffman Conditions:",
      "*1. Mutual Exclusion",
      "*2. Hold and Wait",
      "*3. No Preemption",
      "*4. Circular Wait",
      "Break any one condition to",
      "prevent resource deadlock."
    ],
    "[Page 4]",
    themeState.accent,
    themeState.isDark
  );
  const frontSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 3.3),
    new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.35, metalness: 0.05 })
  );
  frontSheet.position.set(-0.22, 0.08, 0);
  frontSheet.rotation.set(-0.04, 0.14, 0.03);
  stageGroup.add(frontSheet);

  // 3. Real 3D Optical Magnifying Lens (Refractive Glass + Machined Bezel)
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.28, 0.25, 0.92);
  stageGroup.add(lensGroup);

  const glassGeo = new THREE.SphereGeometry(0.95, 48, 32);
  glassGeo.scale(1, 1, 0.26); // Convex optical lens shape
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    transmission: 0.92,
    ior: 1.52,
    thickness: 1.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  lensGroup.add(glassMesh);

  const bezelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(themeState.accent),
    roughness: 0.22,
    metalness: 0.88
  });
  const bezelMesh = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.042, 24, 96), bezelMat);
  lensGroup.add(bezelMesh);

  // Subtle Handle
  const handleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(themeState.ink),
    roughness: 0.3,
    metalness: 0.75
  });
  const handleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.95, 20), handleMat);
  handleMesh.position.set(0.95, -0.95, 0);
  handleMesh.rotation.z = Math.PI * 0.25;
  lensGroup.add(handleMesh);

  // Sync theme colors when user switches Dark/Light
  const observer = new MutationObserver(() => {
    const next = readTheme();
    bezelMat.color.set(next.accent);
    handleMat.color.set(next.ink);
    frontSheet.material.map.dispose();
    frontSheet.material.map = makeNotePageTexture(
      "Unit III — Deadlocks",
      ["Coffman Conditions:", "*1. Mutual Exclusion", "*2. Hold and Wait", "*3. No Preemption", "*4. Circular Wait", "Break any one condition to", "prevent resource deadlock."],
      "[Page 4]",
      next.accent,
      next.isDark
    );
    frontSheet.material.needsUpdate = true;

    backSheet.material.map.dispose();
    backSheet.material.map = makeNotePageTexture(
      "Exam Mode · 7 Marks",
      ["Q. Explain Banker's Algorithm.", "*Safe State: Need[i] <= Work", "1. Initialize Work = Available", "2. Find unfinished process i", "3. Simulate Finish[i] = true", "4. Release Allocation[i]", "*Zero deadlock guarantee."],
      "[Page 12]",
      next.accent,
      next.isDark
    );
    backSheet.material.needsUpdate = true;
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function resize() {
    const w = host.clientWidth || 420;
    const h = host.clientHeight || 400;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  let targetX = 0, targetY = 0;
  if (finePointer && !reduceMotion) {
    window.addEventListener("pointermove", (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 1.1;
      targetY = (e.clientY / window.innerHeight - 0.5) * 0.8;
    }, { passive: true });
  }

  let isVisible = true;
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0] ? entries[0].isIntersecting : true;
    }, { threshold: 0.02 });
    io.observe(host);
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;

  function animate() {
    if (!isVisible) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    elapsed += dt;

    if (!reduceMotion) {
      // Lens glides smoothly over the notes + tracks cursor
      const hoverX = 0.25 + targetX * 0.55 + Math.sin(elapsed * 0.9) * 0.14;
      const hoverY = 0.18 - targetY * 0.45 + Math.cos(elapsed * 0.7) * 0.10;
      lensGroup.position.x += (hoverX - lensGroup.position.x) * 0.08;
      lensGroup.position.y += (hoverY - lensGroup.position.y) * 0.08;
      lensGroup.rotation.y = targetX * 0.22;
      lensGroup.rotation.x = -targetY * 0.18;

      stageGroup.rotation.y += (targetX * 0.16 - stageGroup.rotation.y) * 0.05;
      stageGroup.rotation.x += (-targetY * 0.12 - stageGroup.rotation.x) * 0.05;
    }

    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);
}

mountThreeScene("threeHeroCanvas");
mountThreeScene("threeAuthCanvas");
