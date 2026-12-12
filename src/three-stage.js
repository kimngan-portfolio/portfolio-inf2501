import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Atmospheric Three.js 3D Luminous Blossom Petals & Soft Bokeh Field
 * - Renders dreamy soft-edged glowing dusty-rose & pearl particles in 3D depth
 * - Responds to pointer parallax and GSAP ScrollTrigger depth dispersion
 * - Auto-pauses via IntersectionObserver when scrolled out of view for 60fps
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
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  // Soft circular glow bokeh texture (no sharp pixel squares!)
  const makeBokehTexture = (innerHex, outerRgba) => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, innerHex);
    g.addColorStop(0.35, outerRgba);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  };

  const roseTex = makeBokehTexture("rgba(248, 200, 208, 0.95)", "rgba(226, 140, 150, 0.45)");
  const mistTex = makeBokehTexture("rgba(255, 255, 255, 0.85)", "rgba(242, 181, 190, 0.25)");

  const createLayer = (count, size, texture, spreadX, spreadY, zMin, zMax) => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Bias petals gracefully toward the right & center-right blossom canopy
      positions[i * 3] = (Math.random() - 0.36) * spreadX;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      positions[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
      speeds[i] = 0.003 + Math.random() * 0.006;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size,
      map: texture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.85,
    });

    const points = new THREE.Points(geo, mat);
    points.userData = { speeds, phases, spreadY, spreadX };
    return points;
  };

  const root = new THREE.Group();
  scene.add(root);

  const layerFront = createLayer(95, 0.26, roseTex, 15, 9, -1, 3.5);
  const layerBack = createLayer(110, 0.14, mistTex, 18, 10, -4, -0.5);
  root.add(layerFront, layerBack);

  const resize = () => {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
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

  // Smooth GSAP ScrollTrigger camera depth drift when scrolling past hero
  gsap.to(camera.position, {
    y: -1.4,
    z: 7.8,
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
  const animateLayer = (pts) => {
    const pos = pts.geometry.attributes.position;
    const { speeds, phases, spreadY, spreadX } = pts.userData;
    const halfY = spreadY * 0.55;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) - speeds[i] * 0.65 + Math.sin(t + phases[i]) * 0.004;
      let y = pos.getY(i) - speeds[i] * 0.85;
      if (y < -halfY) {
        y = halfY;
        x = (Math.random() - 0.34) * spreadX;
      }
      pos.setXY(i, x, y);
    }
    pos.needsUpdate = true;
  };

  const animate = () => {
    requestAnimationFrame(animate);
    if (!isVisible) return;
    t += 0.012;

    animateLayer(layerFront);
    animateLayer(layerBack);

    root.rotation.y += (pointerX * 0.14 - root.rotation.y) * 0.035;
    root.rotation.x += (pointerY * 0.08 - root.rotation.x) * 0.035;

    renderer.render(scene, camera);
  };
  animate();

  return { renderer, scene, camera };
}
