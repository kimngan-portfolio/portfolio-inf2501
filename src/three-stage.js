import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Real PBR Sunlit Studio 3D Stage (Three.js + RoomEnvironment + GSAP ScrollTrigger)
 * - Full-page scroll-driven camera & exploded-view sculpture on index.html
 * - Dedicated chapter-specific sculptural 3D objects on projects, bai1..bai6, conclusion
 */
export function initThreeStage(reducedMotion = false) {
  const canvas = document.getElementById("webgl-stage") || document.getElementById("chapter-webgl");
  if (!canvas) return null;

  const sceneMode = canvas.dataset.scene || "hero-gallery";
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  // Real studio PBR reflections on sunlit gallery paper
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const isHero = sceneMode === "hero-gallery";
  const camera = new THREE.PerspectiveCamera(isHero ? 38 : 36, 1, 0.1, 100);
  camera.position.set(isHero ? 0.8 : 0, 0, isHero ? 9.6 : 6.4);

  // Soft gallery directional lighting
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e2d5, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.8);
  keyLight.position.set(5, 7, 6);
  scene.add(keyLight);

  const warmRim = new THREE.DirectionalLight(0xc94a38, 1.15);
  warmRim.position.set(-6, -3, 4);
  scene.add(warmRim);

  // Shared luxury physical materials (sculpted frosted stone-glass + warm vermilion refraction)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e0d5,
    roughness: 0.18,
    metalness: 0.12,
    transmission: 0.55,
    thickness: 1.6,
    ior: 1.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    attenuationColor: new THREE.Color(0xc94a38),
    attenuationDistance: 2.6,
  });

  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.34,
    metalness: 0.06,
  });

  const charcoalMat = new THREE.MeshStandardMaterial({
    color: 0x1b1b19,
    roughness: 0.38,
    metalness: 0.52,
  });

  const vermilionMat = new THREE.MeshStandardMaterial({
    color: 0xc94a38,
    roughness: 0.32,
    metalness: 0.12,
  });

  const root = new THREE.Group();
  scene.add(root);

  const satellites = [];
  let ringMesh = null;
  let coreMesh = null;

  if (isHero) {
    // Main translucent frosted-glass architectural ribbon
    coreMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(1.52, 0.36, 160, 28, 2, 3), glassMat);
    coreMesh.position.set(2.55, 0.05, 0);
    root.add(coreMesh);

    // Sculpted editorial vermilion halo ring
    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.032, 24, 140), vermilionMat);
    ringMesh.position.copy(coreMesh.position);
    ringMesh.rotation.set(Math.PI * 0.34, Math.PI * 0.18, 0);
    root.add(ringMesh);

    // Secondary fine charcoal architectural ring
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.98, 0.015, 16, 120), charcoalMat);
    ring2.position.copy(coreMesh.position);
    ring2.rotation.set(-Math.PI * 0.25, Math.PI * 0.22, 0);
    root.add(ring2);
    satellites.push({ mesh: ring2, base: ring2.position.clone(), explode: new THREE.Vector3(-0.6, 0.4, -0.5) });

    // Floating ceramic & charcoal gallery objects (for scroll exploded-view)
    const defs = [
      { geo: new THREE.IcosahedronGeometry(0.42, 1), mat: porcelainMat, pos: [-0.8, 1.9, -0.4], ex: [-2.4, 2.3, 0.6] },
      { geo: new THREE.OctahedronGeometry(0.36, 0), mat: vermilionMat, pos: [4.4, 1.55, -0.8], ex: [5.4, 2.1, -0.3] },
      { geo: new THREE.SphereGeometry(0.34, 32, 32), mat: charcoalMat, pos: [4.2, -1.75, 0.2], ex: [5.1, -2.2, 0.9] },
      { geo: new THREE.TorusGeometry(0.45, 0.11, 20, 48), mat: porcelainMat, pos: [-0.4, -1.85, -0.6], ex: [-1.8, -2.4, 0.4] },
    ];
    for (const d of defs) {
      const m = new THREE.Mesh(d.geo, d.mat);
      m.position.set(...d.pos);
      m.userData = { phase: Math.random() * Math.PI * 2, baseY: d.pos[1] };
      root.add(m);
      satellites.push({ mesh: m, base: new THREE.Vector3(...d.pos), explode: new THREE.Vector3(...d.ex) });
    }
  } else {
    // Distinct per-page 3D gallery sculpture for subpages (Projects, Bai 1..6, Conclusion)
    coreMesh = buildChapterSculpture(sceneMode, { glassMat, porcelainMat, charcoalMat, vermilionMat });
    root.add(coreMesh);
  }

  const host = isHero ? window : canvas.parentElement;
  const resize = () => {
    const w = isHero ? window.innerWidth : host.clientWidth || 360;
    const h = isHero ? window.innerHeight : host.clientHeight || 280;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  if (reducedMotion) {
    renderer.render(scene, camera);
    return { renderer, scene, camera };
  }

  // GSAP Scroll-Driven 3D Choreography on Homepage (per 3d-web-experience + gsap-scrolltrigger)
  if (isHero) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "top top",
        end: "bottom bottom",
        scrub: 1.1,
      },
    });

    // Act I -> Act II: Orbit camera smoothly & shift sculpture gracefully to left whitespace
    tl.to(camera.position, { x: -1.4, y: 0.2, z: 8.4, duration: 1, ease: "none" }, 0)
      .to(coreMesh.position, { x: -1.65, y: 0.25, duration: 1, ease: "none" }, 0)
      .to(ringMesh.position, { x: -1.65, y: 0.25, duration: 1, ease: "none" }, 0)
      .to(coreMesh.rotation, { y: Math.PI * 1.1, x: 0.45, duration: 1, ease: "none" }, 0);

    // Act II -> Act III: Exploded-view expansion in 3D space
    tl.to(camera.position, { x: 0.4, y: -0.25, z: 10.6, duration: 1, ease: "none" }, 1)
      .to(coreMesh.position, { x: 0.2, y: 0, duration: 1, ease: "none" }, 1)
      .to(ringMesh.position, { x: 0.2, y: 0, duration: 1, ease: "none" }, 1)
      .to(ringMesh.scale, { x: 1.32, y: 1.32, z: 1.32, duration: 1, ease: "none" }, 1)
      .to(coreMesh.rotation, { y: Math.PI * 2.2, z: 0.4, duration: 1, ease: "none" }, 1);

    for (const s of satellites) {
      tl.to(s.mesh.position, { x: s.explode.x, y: s.explode.y, z: s.explode.z, duration: 1, ease: "none" }, 1);
    }

    // Act IV+: Soften 3D backdrop behind horizontal gallery & reading spotlight
    tl.to(canvas, { opacity: 0.22, duration: 0.6, ease: "none" }, 2)
      .to(camera.position, { x: 0, y: 0.4, z: 12.2, duration: 1.4, ease: "none" }, 2);
  }

  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener(
    "pointermove",
    (e) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  // Auto-pause off-screen subpage canvases for 60fps
  let isVisible = true;
  if (!isHero && "IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    ).observe(canvas);
  }

  let t = 0;
  const animate = () => {
    requestAnimationFrame(animate);
    if (!isVisible) return;
    t += 0.01;

    if (coreMesh) {
      coreMesh.rotation.y += isHero ? 0.0022 : 0.006;
      coreMesh.rotation.x += isHero ? 0.0012 : 0.003;
    }
    if (ringMesh) {
      ringMesh.rotation.z -= 0.003;
    }

    root.rotation.y += (pointerX * 0.22 - root.rotation.y) * 0.045;
    root.rotation.x += (pointerY * 0.14 - root.rotation.x) * 0.045;

    for (const s of satellites) {
      if (s.mesh.userData?.phase !== undefined) {
        s.mesh.rotation.x += 0.005;
        s.mesh.rotation.y += 0.007;
      }
    }

    renderer.render(scene, camera);
  };
  animate();

  return { renderer, scene, camera };
}

function buildChapterSculpture(mode, mats) {
  const g = new THREE.Group();

  switch (mode) {
    case "chapter-1": {
      // Stacked frosted glass archival folder plates
      for (let i = -1; i <= 1; i++) {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 1.45, 0.14),
          i === 0 ? mats.glassMat : i === -1 ? mats.porcelainMat : mats.charcoalMat
        );
        plate.position.set(i * 0.28, i * 0.14, i * 0.42);
        plate.rotation.y = -0.35;
        g.add(plate);
      }
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.16), mats.vermilionMat);
      tab.position.set(-0.6, 0.85, 0);
      tab.rotation.y = -0.35;
      g.add(tab);
      break;
    }
    case "chapter-2": {
      // Optical crystal lens + academic stone slab
      const lensRim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 24, 96), mats.charcoalMat);
      const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.18, 48), mats.glassMat);
      lensGlass.rotation.x = Math.PI / 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 32), mats.vermilionMat);
      dot.position.set(1.35, -1.0, 0.3);
      g.add(lensRim, lensGlass, dot);
      break;
    }
    case "chapter-3": {
      // Faceted glass prism + floating origami octahedron (Prompt -> Creative spark)
      const octa = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), mats.glassMat);
      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.vermilionMat);
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.03, 16, 96), mats.charcoalMat);
      orbit.rotation.set(1.1, 0.4, 0);
      g.add(octa, inner, orbit);
      break;
    }
    case "chapter-4": {
      // Three interlocking collaboration rings
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 24, 80), mats.porcelainMat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 24, 80), mats.charcoalMat);
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 24, 80), mats.vermilionMat);
      r1.position.x = -0.65;
      r2.rotation.y = Math.PI / 2;
      r3.position.x = 0.65;
      r3.rotation.x = Math.PI / 3;
      g.add(r1, r2, r3);
      break;
    }
    case "chapter-5": {
      // Sculptural creative prism + porcelain torus
      const prism = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.0, 3), mats.glassMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 20, 96), mats.vermilionMat);
      ring.rotation.x = 1.25;
      g.add(prism, ring);
      break;
    }
    case "chapter-6": {
      // Balanced translucent sphere inside architectural vermilion & charcoal gimbals (Ethics & Balance)
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 48), mats.glassMat);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mats.vermilionMat);
      const g1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.04, 16, 100), mats.charcoalMat);
      const g2 = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.03, 16, 100), mats.vermilionMat);
      g1.rotation.set(0.7, 0.4, 0);
      g2.rotation.set(-0.6, 0.9, 0);
      g.add(sphere, core, g1, g2);
      break;
    }
    default: {
      // Projects / Conclusion sculptural knot
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.3, 128, 24), mats.glassMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.03, 16, 96), mats.vermilionMat);
      halo.rotation.set(1.1, 0.3, 0);
      g.add(knot, halo);
      break;
    }
  }
  return g;
}
