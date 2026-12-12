import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Subtle Three.js Architectural Viewfinder Overlay (#hero-webgl)
 * - Floats delicate geometric rings & luminous ink/cream dust motes over the Ruri crimson hero artwork
 * - Reacts gracefully to pointer parallax & GSAP ScrollTrigger camera depth shift
 * - Auto-pauses via IntersectionObserver when scrolled out of viewport
 */
export function initThreeStage(reducedMotion = false) {
  const canvas = document.getElementById("hero-webgl");
  if (!canvas) return null;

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

  const stage = canvas.parentElement;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 9.5);

  const root = new THREE.Group();
  scene.add(root);

  // Delicate architectural crosshair orbit rings (thin wireframe aesthetic matching Ruri HUD)
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: 0xf5f0e9,
    transparent: true,
    opacity: 0.24,
    wireframe: false,
  });
  const ring1 = new THREE.Mesh(new THREE.RingGeometry(2.65, 2.675, 96), ringMat1);
  ring1.position.set(0.35, 0.15, -0.8);

  const ringMat2 = new THREE.MeshBasicMaterial({
    color: 0x001e25,
    transparent: true,
    opacity: 0.22,
  });
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.72, 1.74, 72), ringMat2);
  ring2.position.set(-0.55, -0.3, -0.3);

  root.add(ring1, ring2);

  // Soft floating print-dust / light particles in 3D depth
  const makeDotTex = () => {
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, "rgba(245, 240, 233, 0.95)");
    g.addColorStop(0.45, "rgba(245, 240, 233, 0.3)");
    g.addColorStop(1, "rgba(245, 240, 233, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 48, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  };

  const count = 85;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 2] = -2 + Math.random() * 4;
    speeds[i] = 0.002 + Math.random() * 0.004;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const ptsMat = new THREE.PointsMaterial({
    size: 0.16,
    map: makeDotTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const particles = new THREE.Points(geo, ptsMat);
  root.add(particles);

  const resize = () => {
    const w = stage.clientWidth || 600;
    const h = stage.clientHeight || 600;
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

  gsap.to(camera.position, {
    z: 8.2,
    y: -0.6,
    ease: "none",
    scrollTrigger: {
      trigger: stage,
      start: "top top",
      end: "bottom top",
      scrub: 1,
    },
  });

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

  let isVisible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    ).observe(stage);
  }

  let t = 0;
  const animate = () => {
    requestAnimationFrame(animate);
    if (!isVisible) return;
    t += 0.01;

    ring1.rotation.z = t * 0.18;
    ring1.rotation.x = Math.sin(t * 0.4) * 0.18;
    ring2.rotation.z = -t * 0.24;
    ring2.rotation.y = Math.cos(t * 0.35) * 0.2;

    const pos = particles.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) + speeds[i];
      let x = pos.getX(i) + Math.sin(t + phases[i]) * 0.002;
      if (y > 4.6) y = -4.6;
      pos.setXY(i, x, y);
    }
    pos.needsUpdate = true;

    root.rotation.y += (pointerX * 0.22 - root.rotation.y) * 0.04;
    root.rotation.x += (pointerY * 0.14 - root.rotation.x) * 0.04;

    renderer.render(scene, camera);
  };
  animate();

  return { renderer, scene, camera };
}
