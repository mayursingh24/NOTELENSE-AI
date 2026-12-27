import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// =======================================================
//   NOTELENSE — UPWISE-STYLE GLOSSY 3D SCULPTURAL SCENE
//   Matte-black & clearcoat rounded 3D study cards,
//   coral-orange/gold/cream sculpted accent arcs, and a
//   glossy optical magnifying lens gliding in 3D space.
// =======================================================

function makeNoteCanvasTexture(title, lines, badge, accentColor, isDark) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 960;
  const ctx = c.getContext("2d");

  // Card face matching Upwise dark charcoal / cream light
  ctx.fillStyle = isDark ? "#18181b" : "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle horizontal notebook guide rules
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.06)" : "rgba(18,18,20,0.07)";
  ctx.lineWidth = 2;
  for (let y = 160; y < 880; y += 56) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(704, y);
    ctx.stroke();
  }

  // Accent pill badge
  ctx.fillStyle = accentColor;
  roundRect(ctx, 64, 58, 178, 48, 24);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(badge, 88, 90);

  // Bold geometric title
  ctx.fillStyle = isDark ? "#ffffff" : "#121214";
  ctx.font = '700 44px "DM Sans", sans-serif';
  ctx.fillText(title, 64, 210);

  // Content lines
  lines.forEach((ln, idx) => {
    const y = 290 + idx * 70;
    if (ln.startsWith("*")) {
      ctx.fillStyle = isDark ? "rgba(255,84,46,0.18)" : "rgba(255,78,42,0.12)";
      roundRect(ctx, 56, y - 36, 656, 52, 14);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.fillRect(56, y - 36, 8, 52);
      ctx.fillStyle = isDark ? "#ffffff" : "#121214";
      ctx.font = '600 28px "DM Sans", sans-serif';
      ctx.fillText(ln.slice(1).trim(), 82, y);
    } else {
      ctx.fillStyle = isDark ? "#b5b5bd" : "#4a4a52";
      ctx.font = '400 28px "DM Sans", sans-serif';
      ctx.fillText(ln, 64, y);
    }
  });

  // Minimal corner stamp dot
  ctx.fillStyle = "#f5c451";
  ctx.beginPath();
  ctx.arc(680, 82, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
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
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.05, 6.8);

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    const theme = document.documentElement.getAttribute("data-theme") || "obsidian";
    const isDark = theme === "obsidian" || theme === "midnight";
    return {
      accent: cs.getPropertyValue("--nl-accent").trim() || "#ff542e",
      ink: cs.getPropertyValue("--nl-ink").trim() || "#ffffff",
      isDark
    };
  }

  // Upwise 3-point glossy studio lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.95));

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.6);
  keyLight.position.set(4, 6, 7);
  scene.add(keyLight);

  const rimCoral = new THREE.PointLight(0xff542e, 20, 18);
  rimCoral.position.set(-3.8, 1.8, 3.2);
  scene.add(rimCoral);

  const rimGold = new THREE.PointLight(0xf5c451, 10, 16);
  rimGold.position.set(3.2, -2.5, 3.0);
  scene.add(rimGold);

  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  let themeState = readTheme();

  // Shared tactile matte-black / clearcoat body material
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: themeState.isDark ? 0x1c1c20 : 0xe9e4de,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12
  });

  // 1. Thick Rounded 3D Back Capsule Card (Exam Mode · 7M)
  const cardGeoBack = new RoundedBoxGeometry(2.35, 2.95, 0.16, 5, 0.18);
  const backTex = makeNoteCanvasTexture(
    "Exam Mode · 7M",
    ["Banker's Algorithm", "*Need[i] <= Work", "1. Work = Available", "2. Find safe i", "3. Release Alloc", "*Zero deadlock."],
    "[Page 12]",
    themeState.accent,
    themeState.isDark
  );
  const backCard = new THREE.Mesh(cardGeoBack, [
    bodyMat, bodyMat, bodyMat, bodyMat,
    new THREE.MeshPhysicalMaterial({ map: backTex, roughness: 0.28, clearcoat: 0.5 }),
    bodyMat
  ]);
  backCard.position.set(0.62, -0.18, -0.68);
  backCard.rotation.set(0.05, -0.28, -0.12);
  stageGroup.add(backCard);

  // 2. Thick Rounded 3D Front Capsule Card (Primary Notes)
  const cardGeoFront = new RoundedBoxGeometry(2.5, 3.12, 0.18, 5, 0.20);
  const frontTex = makeNoteCanvasTexture(
    "Unit III · Deadlock",
    ["Coffman rules:", "*1. Mutual Exclusion", "*2. Hold and Wait", "*3. No Preemption", "*4. Circular Wait", "Break 1 to prevent."],
    "[Page 4]",
    themeState.accent,
    themeState.isDark
  );
  const frontCard = new THREE.Mesh(cardGeoFront, [
    bodyMat, bodyMat, bodyMat, bodyMat,
    new THREE.MeshPhysicalMaterial({ map: frontTex, roughness: 0.24, clearcoat: 0.65 }),
    bodyMat
  ]);
  frontCard.position.set(-0.24, 0.08, 0.0);
  frontCard.rotation.set(-0.04, 0.18, 0.04);
  stageGroup.add(frontCard);

  // 3. Sculpted Upwise-Style Ribbons / Accent Arcs (Coral, Gold, Cream)
  const coralMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(themeState.accent),
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5c451,
    roughness: 0.25,
    metalness: 0.25,
    clearcoat: 0.9
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: themeState.isDark ? 0xf6f2ee : 0x18181b,
    roughness: 0.35,
    metalness: 0.1
  });

  const arcCoral = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.048, 16, 80, Math.PI * 0.72), coralMat);
  arcCoral.rotation.set(0.32, 0.45, -0.4);
  arcCoral.position.set(0.1, 0.15, -0.1);
  stageGroup.add(arcCoral);

  const arcGold = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.036, 16, 64, Math.PI * 0.55), goldMat);
  arcGold.rotation.set(-0.4, -0.35, 1.9);
  arcGold.position.set(-0.1, -0.1, 0.25);
  stageGroup.add(arcGold);

  const arcCream = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.024, 12, 72, Math.PI * 0.48), creamMat);
  arcCream.rotation.set(0.15, -0.5, 3.6);
  stageGroup.add(arcCream);

  // Small floating glossy capsule pills (abstract sculptural accents, zero icons)
  const pillGeo = new THREE.CapsuleGeometry(0.11, 0.28, 12, 20);
  const pill1 = new THREE.Mesh(pillGeo, coralMat);
  pill1.position.set(-1.72, 1.15, 0.55);
  pill1.rotation.set(0.3, 0.4, -0.6);
  stageGroup.add(pill1);

  const pill2 = new THREE.Mesh(pillGeo, goldMat);
  pill2.position.set(1.85, 0.92, 0.35);
  pill2.scale.setScalar(0.75);
  pill2.rotation.set(-0.4, 0.2, 0.8);
  stageGroup.add(pill2);

  // 4. Glossy Optical Magnifying Lens gliding over the 3D cards
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.28, 0.22, 0.98);
  stageGroup.add(lensGroup);

  const glassGeo = new THREE.SphereGeometry(0.86, 48, 32);
  glassGeo.scale(1, 1, 0.24);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    transmission: 0.92,
    ior: 1.5,
    thickness: 1.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });
  lensGroup.add(new THREE.Mesh(glassGeo, glassMat));

  // Chunky matte-gloss coral bezel
  const bezelMesh = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.068, 24, 96), coralMat);
  lensGroup.add(bezelMesh);

  // Tactile capsule handle
  const handleMat = new THREE.MeshPhysicalMaterial({
    color: themeState.isDark ? 0x1c1c20 : 0x18181b,
    roughness: 0.24,
    metalness: 0.2,
    clearcoat: 1.0
  });
  const handleMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.72, 16, 24), handleMat);
  handleMesh.position.set(0.88, -0.88, 0);
  handleMesh.rotation.z = Math.PI * 0.25;
  lensGroup.add(handleMesh);

  // Theme sync observer
  const observer = new MutationObserver(() => {
    const next = readTheme();
    bodyMat.color.setHex(next.isDark ? 0x1c1c20 : 0xe9e4de);
    coralMat.color.set(next.accent);
    creamMat.color.setHex(next.isDark ? 0xf6f2ee : 0x18181b);
    rimCoral.color.set(next.accent);

    frontCard.material[4].map.dispose();
    frontCard.material[4].map = makeNoteCanvasTexture(
      "Unit III · Deadlock",
      ["Coffman rules:", "*1. Mutual Exclusion", "*2. Hold and Wait", "*3. No Preemption", "*4. Circular Wait", "Break 1 to prevent."],
      "[Page 4]", next.accent, next.isDark
    );
    frontCard.material[4].needsUpdate = true;

    backCard.material[4].map.dispose();
    backCard.material[4].map = makeNoteCanvasTexture(
      "Exam Mode · 7M",
      ["Banker's Algorithm", "*Need[i] <= Work", "1. Work = Available", "2. Find safe i", "3. Release Alloc", "*Zero deadlock."],
      "[Page 12]", next.accent, next.isDark
    );
    backCard.material[4].needsUpdate = true;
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
      // Smooth floating lens gliding over the glossy cards
      const hoverX = 0.24 + targetX * 0.52 + Math.sin(elapsed * 0.85) * 0.14;
      const hoverY = 0.16 - targetY * 0.42 + Math.cos(elapsed * 0.65) * 0.10;
      lensGroup.position.x += (hoverX - lensGroup.position.x) * 0.08;
      lensGroup.position.y += (hoverY - lensGroup.position.y) * 0.08;
      lensGroup.rotation.y = targetX * 0.22;
      lensGroup.rotation.x = -targetY * 0.18;

      // Sculptural arcs gently orbit
      arcCoral.rotation.z += dt * 0.16;
      arcGold.rotation.z -= dt * 0.14;
      arcCream.rotation.z += dt * 0.10;

      // Floating capsules bob gently
      pill1.position.y = 1.15 + Math.sin(elapsed * 1.4) * 0.09;
      pill2.position.y = 0.92 + Math.cos(elapsed * 1.2) * 0.08;

      // Whole sculpture responds smoothly to pointer
      stageGroup.rotation.y += (targetX * 0.18 - stageGroup.rotation.y) * 0.05;
      stageGroup.rotation.x += (-targetY * 0.12 - stageGroup.rotation.x) * 0.05;
    }

    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);
}

mountThreeScene("threeHeroCanvas");
mountThreeScene("threeAuthCanvas");
