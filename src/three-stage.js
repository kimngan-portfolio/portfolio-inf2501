import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ARTWORK_URLS = [
  "./assets/images/artist_3d.jpg",
  "./assets/images/cover_bai1.jpg",
  "./assets/images/cover_bai2.jpg",
  "./assets/images/cover_bai3.jpg",
  "./assets/images/cover_bai4.jpg",
  "./assets/images/cover_bai5.jpg",
];

/**
 * Sunlit 3D Floating Framed Artwork Pavilion (Three.js + RoomEnvironment + GSAP ScrollTrigger)
 * - Hero: 6 real 3D framed artworks orbiting in a tilted architectural pavilion, unfolding on scroll
 * - Subpages: clean architectural 3D museum displays tailored per page (zero balloon knots!)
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
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const isHero = sceneMode === "hero-gallery";
  const camera = new THREE.PerspectiveCamera(isHero ? 36 : 34, 1, 0.1, 100);
  camera.position.set(0, 0.15, isHero ? 10.2 : 6.4);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xeae5db, 1.25));
  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.5);
  keyLight.position.set(5, 8, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc94a38, 0.8);
  rimLight.position.set(-6, -2, 5);
  scene.add(rimLight);

  const loader = new THREE.TextureLoader();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x161614,
    roughness: 0.35,
    metalness: 0.45,
  });

  const backMat = new THREE.MeshStandardMaterial({
    color: 0xeae5dc,
    roughness: 0.65,
    metalness: 0.05,
  });

  const vermilionMat = new THREE.MeshStandardMaterial({
    color: 0xc94a38,
    roughness: 0.32,
    metalness: 0.18,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e1d8,
    roughness: 0.18,
    metalness: 0.1,
    transmission: 0.55,
    thickness: 1.2,
    ior: 1.46,
    clearcoat: 1.0,
  });

  const root = new THREE.Group();
  scene.add(root);

  const carouselGroup = new THREE.Group();
  const frameNodes = [];
  let guideRing = null;

  const createFramedCanvas = (imgUrl, width, height) => {
    const tex = loader.load(imgUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const frontMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.42,
      metalness: 0.04,
    });

    const holder = new THREE.Group();

    // Crisp double-sided museum frame box (artwork visible from all 360° angles — zero blank backs!)
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.05),
      [frameMat, frameMat, frameMat, frameMat, frontMat, frontMat]
    );
    holder.add(box);

    // Razor-thin architectural border outline
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.04, height + 0.04, 0.065)),
      new THREE.LineBasicMaterial({ color: 0x141413, transparent: true, opacity: 0.32 })
    );
    holder.add(edges);

    return holder;
  };

  if (isHero) {
    // Architectural tilted gallery carousel positioned cleanly in open right half (zero overlap with headline)
    carouselGroup.position.set(2.85, -0.05, -0.8);
    carouselGroup.rotation.set(0.16, -0.25, -0.04);
    root.add(carouselGroup);

    const radius = 1.95;
    ARTWORK_URLS.forEach((url, i) => {
      const angle = (i / ARTWORK_URLS.length) * Math.PI * 2;
      const isPortrait = i === 0;
      const card = createFramedCanvas(url, isPortrait ? 1.08 : 1.38, isPortrait ? 1.42 : 0.92);
      const yOff = Math.sin(angle * 2) * 0.28;
      card.position.set(Math.cos(angle) * radius, yOff, Math.sin(angle) * radius);
      card.lookAt(0, yOff, 0);
      card.rotateY(Math.PI);
      carouselGroup.add(card);
      frameNodes.push({ card, angle, baseY: yOff });
    });

    // Razor-thin vermilion exhibition guide ring
    guideRing = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.28, 0.012, 16, 140), vermilionMat);
    guideRing.rotation.x = Math.PI / 2;
    carouselGroup.add(guideRing);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.52, 0.007, 12, 140),
      frameMat
    );
    outerRing.rotation.set(Math.PI / 2 + 0.16, 0.12, 0);
    carouselGroup.add(outerRing);
  } else {
    const piece = buildChapterPiece(sceneMode, {
      frameMat,
      backMat,
      vermilionMat,
      glassMat,
      createFramedCanvas,
    });
    carouselGroup.add(piece);
    root.add(carouselGroup);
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

  // Scroll-Driven 3D Gallery Choreography on index.html
  if (isHero) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "top top",
        end: "bottom bottom",
        scrub: 1.1,
      },
    });

    // Act I -> Act II: Smoothly rotate & glide pavilion gently into background depth
    tl.to(carouselGroup.rotation, { y: Math.PI * 1.15, x: 0.05, duration: 1, ease: "none" }, 0)
      .to(carouselGroup.position, { x: -1.8, z: -2.2, duration: 1, ease: "none" }, 0)
      .to(canvas, { opacity: 0.22, duration: 0.85, ease: "none" }, 0.25);

    // Act II -> Act IV: Gentle architectural rotation in background while keeping text razor-clean
    tl.to(carouselGroup.rotation, { y: Math.PI * 2.4, duration: 2, ease: "none" }, 1)
      .to(canvas, { opacity: 0.08, duration: 1, ease: "none" }, 1.2);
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
    t += 0.008;

    carouselGroup.rotation.y += isHero ? 0.0026 : 0.0055;

    for (const n of frameNodes) {
      n.card.position.y = n.baseY + Math.sin(t * 1.4 + n.angle) * 0.09;
    }

    root.rotation.y += (pointerX * 0.16 - root.rotation.y) * 0.04;
    root.rotation.x += (pointerY * 0.09 - root.rotation.x) * 0.04;

    renderer.render(scene, camera);
  };
  animate();

  return { renderer, scene, camera };
}

function buildChapterPiece(mode, { frameMat, backMat, vermilionMat, glassMat, createFramedCanvas }) {
  const g = new THREE.Group();

  switch (mode) {
    case "projects":
    case "conclusion": {
      // Sleek 3-frame floating triangular museum exhibition stand
      const imgs = [
        "./assets/images/cover_bai1.jpg",
        "./assets/images/cover_bai3.jpg",
        "./assets/images/cover_bai5.jpg",
      ];
      imgs.forEach((u, i) => {
        const a = (i / 3) * Math.PI * 2;
        const f = createFramedCanvas(u, 1.75, 1.15);
        f.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3);
        f.lookAt(0, 0, 0);
        f.rotateY(Math.PI);
        g.add(f);
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.016, 16, 100), vermilionMat);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      break;
    }
    case "chapter-1": {
      const f = createFramedCanvas("./assets/images/cover_bai1.jpg", 2.35, 1.52);
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.52, 0.04), backMat);
      back.position.set(-0.22, -0.16, -0.25);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.08), vermilionMat);
      bar.position.set(-0.75, 0.88, 0.02);
      g.add(f, back, bar);
      break;
    }
    case "chapter-2": {
      const f = createFramedCanvas("./assets/images/cover_bai2.jpg", 2.25, 1.46);
      const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 20, 80), vermilionMat);
      lensRim.position.set(0.85, 0.35, 0.35);
      g.add(f, lensRim);
      break;
    }
    case "chapter-3": {
      const f = createFramedCanvas("./assets/images/cover_bai3.jpg", 2.25, 1.46);
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glassMat);
      prism.position.set(-1.15, 0.55, 0.35);
      g.add(f, prism);
      break;
    }
    case "chapter-4": {
      const f = createFramedCanvas("./assets/images/cover_bai4.jpg", 2.25, 1.46);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.02, 16, 96), vermilionMat);
      ring.rotation.set(1.2, 0.3, 0);
      g.add(f, ring);
      break;
    }
    case "chapter-5": {
      const f = createFramedCanvas("./assets/images/cover_bai5.jpg", 2.25, 1.46);
      const prism = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 3), vermilionMat);
      prism.position.set(1.18, -0.42, 0.35);
      g.add(f, prism);
      break;
    }
    case "chapter-6": {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.82, 48, 48), glassMat);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), vermilionMat);
      const g1 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.03, 16, 100), frameMat);
      const g2 = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.025, 16, 100), vermilionMat);
      g1.rotation.set(0.7, 0.4, 0);
      g2.rotation.set(-0.6, 0.9, 0);
      g.add(sphere, core, g1, g2);
      break;
    }
    default: {
      const f = createFramedCanvas("./assets/images/artist_3d.jpg", 1.5, 2.0);
      g.add(f);
      break;
    }
  }
  return g;
}
