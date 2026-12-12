import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import Lenis from "lenis";
import confetti from "canvas-confetti";

gsap.registerPlugin(ScrollTrigger, Flip, SplitText, ScrollToPlugin);

export function initMotionSystem() {
  const mm = gsap.matchMedia();

  // Always active: accessible UI controls (nav, lightbox, filter, ethics lab, prompt compare)
  initResponsiveNav();
  initLightbox();
  initProjectFlipFilter();
  initEthicsLab();
  initPromptCompareSlider();
  initScrollProgressFallback();

  // Motion-enabled choreography (respects prefers-reduced-motion automatically via gsap.matchMedia)
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Smooth anchor jumps via GSAP ScrollToPlugin
    for (const link of document.querySelectorAll('a[href^="#"]')) {
      link.addEventListener("click", (e) => {
        const id = link.getAttribute("href");
        if (!id || id === "#") return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        gsap.to(window, { duration: 0.9, scrollTo: { y: target, offsetY: 72 }, ease: "power3.inOut" });
      });
    }

    // Official GSAP SplitText masked headline reveal
    for (const heading of document.querySelectorAll("[data-split]")) {
      const split = new SplitText(heading, { type: "lines", mask: "lines" });
      gsap.from(split.lines, {
        yPercent: 112,
        duration: 0.95,
        stagger: 0.1,
        ease: "power4.out",
        clearProps: "transform",
      });
    }

    // Hero staggered metadata & buttons
    const heroItems = document.querySelectorAll(".hero-anim");
    if (heroItems.length) {
      gsap.from(heroItems, {
        y: 22,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        delay: 0.15,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }

    // Watermark horizontal scrub parallax
    const watermark = document.querySelector(".watermark-bg");
    if (watermark) {
      gsap.to(watermark, {
        xPercent: -16,
        ease: "none",
        scrollTrigger: {
          trigger: watermark.closest("section") || watermark,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });
    }

    // Multi-depth vertical parallax
    for (const el of document.querySelectorAll("[data-parallax-y]")) {
      const dy = Number(el.getAttribute("data-parallax-y") || -40);
      gsap.to(el, {
        y: dy,
        ease: "none",
        scrollTrigger: {
          trigger: el.closest("section") || el,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });
    }

    // Batched reveal animations (gsap-scrolltrigger best practice: ScrollTrigger.batch)
    const revealEls = document.querySelectorAll("[data-reveal]");
    if (revealEls.length) {
      gsap.set(revealEls, { opacity: 0, y: 26 });
      ScrollTrigger.batch(revealEls, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        },
      });
    }

    // Active TOC rail highlight on chapter pages
    const tocLinks = document.querySelectorAll(".rail-toc a[href^='#']");
    for (const link of tocLinks) {
      const sec = document.querySelector(link.getAttribute("href"));
      if (!sec) continue;
      ScrollTrigger.create({
        trigger: sec,
        start: "top 40%",
        end: "bottom 40%",
        onToggle: (self) => link.classList.toggle("is-active", self.isActive),
      });
    }

    // Pinned Horizontal Exhibition Gallery on Desktop (>= 960px)
    const hSection = document.querySelector(".horizontal-gallery-section");
    const hTrack = document.querySelector(".horizontal-track");
    const curEl = document.getElementById("hgallery-cur");
    const fillEl = document.getElementById("hgallery-fill");

    if (hSection && hTrack && window.matchMedia("(min-width: 960px)").matches) {
      const totalSlides = hTrack.querySelectorAll(".exhibit-slide").length || 6;
      const getDist = () => Math.max(0, hTrack.scrollWidth - window.innerWidth + 96);

      gsap.to(hTrack, {
        x: () => -getDist(),
        ease: "none",
        scrollTrigger: {
          trigger: hSection,
          pin: true,
          scrub: 1,
          start: "top top",
          end: () => `+=${getDist()}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(totalSlides, Math.max(1, Math.round(self.progress * (totalSlides - 1)) + 1));
            if (curEl) curEl.textContent = String(idx).padStart(2, "0");
            if (fillEl) fillEl.style.width = `${Math.max(16.6, self.progress * 100)}%`;
          },
        },
      });
    }

    // Conclusion page floating hover-reveal preview (using gsap.quickTo per gsap-performance)
    initHoverPreviewIndex();

    // Artist Paintbrush Cursor + Delicate Fading Watercolor Trail (using gsap.quickTo)
    initPaintbrushCursor();

    // Subtle 3D tilt on art frames
    initArtTilt();

    window.addEventListener("load", () => ScrollTrigger.refresh());

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });
}

/* ================= ARTIST PAINTBRUSH CURSOR + WATERCOLOR TRAIL ================= */
function initPaintbrushCursor() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.body.classList.add("has-brush-cursor");

  const trailCanvas = document.createElement("canvas");
  trailCanvas.id = "brush-trail";
  trailCanvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(trailCanvas);
  const ctx = trailCanvas.getContext("2d");

  const resizeTrail = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    trailCanvas.width = Math.floor(window.innerWidth * dpr);
    trailCanvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resizeTrail();
  window.addEventListener("resize", resizeTrail);

  const cursor = document.createElement("div");
  cursor.id = "brush-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = `
    <svg class="brush-svg" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M27.5 3.2C28.3 4 28.3 5.2 27.5 6L15.4 18.1L12.6 15.3L24.7 3.2C25.5 2.4 26.7 2.4 27.5 3.2Z" fill="#141413" stroke="#F6F4EF" stroke-width="1"/>
      <path d="M15.4 18.1L12.6 15.3L9.8 18.1L12.6 20.9L15.4 18.1Z" fill="#D5D0C5" stroke="#141413" stroke-width="1"/>
      <path d="M9.8 18.1C7.4 19.3 6.2 22.1 5.2 24.8C4.7 26.2 3.8 27.5 2.6 28.3C5.3 28.4 8.6 27.4 10.8 25.1C11.9 23.9 12.6 22.4 12.6 20.9L9.8 18.1Z" fill="#C94A38" stroke="#141413" stroke-width="1" stroke-linejoin="round"/>
    </svg>
    <span class="brush-tag"></span>
  `;
  document.body.appendChild(cursor);
  const tagEl = cursor.querySelector(".brush-tag");

  const xTo = gsap.quickTo(cursor, "x", { duration: 0.12, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.12, ease: "power3" });

  const points = [];
  let lastX = -100;
  let lastY = -100;
  let isDown = false;

  window.addEventListener(
    "pointermove",
    (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
      cursor.classList.add("is-visible");

      if (Math.hypot(e.clientX - lastX, e.clientY - lastY) > 3) {
        points.push({ x: e.clientX, y: e.clientY, time: performance.now(), w: isDown ? 5.2 : 3.0 });
        if (points.length > 30) points.shift();
        lastX = e.clientX;
        lastY = e.clientY;
      }
    },
    { passive: true }
  );

  window.addEventListener("pointerdown", () => { isDown = true; cursor.classList.add("is-down"); });
  window.addEventListener("pointerup", () => { isDown = false; cursor.classList.remove("is-down"); });
  document.addEventListener("pointerleave", () => cursor.classList.remove("is-visible"));

  for (const target of document.querySelectorAll("[data-cursor]")) {
    target.addEventListener("pointerenter", () => {
      tagEl.textContent = target.getAttribute("data-cursor") || "";
      cursor.classList.add("has-tag");
    });
    target.addEventListener("pointerleave", () => {
      tagEl.textContent = "";
      cursor.classList.remove("has-tag");
    });
  }

  const draw = () => {
    requestAnimationFrame(draw);
    const now = performance.now();
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    while (points.length && now - points[0].time > 500) points.shift();
    if (points.length < 2) return;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const life = Math.max(0, 1 - (now - p1.time) / 500);
      const t = i / points.length;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(201, 74, 56, ${(life * t * 0.42).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.6, p1.w * life * t);
      ctx.stroke();
    }
  };
  draw();
}

/* ================= CONCLUSION FLOATING HOVER PREVIEW (GSAP quickTo) ================= */
function initHoverPreviewIndex() {
  const preview = document.getElementById("hover-preview");
  const previewImg = document.getElementById("hover-preview-img");
  const rows = document.querySelectorAll("[data-preview-img]");
  if (!preview || !previewImg || !rows.length || !window.matchMedia("(hover: hover)").matches) return;

  const xTo = gsap.quickTo(preview, "x", { duration: 0.35, ease: "power3.out" });
  const yTo = gsap.quickTo(preview, "y", { duration: 0.35, ease: "power3.out" });

  for (const row of rows) {
    row.addEventListener("pointerenter", () => {
      previewImg.src = row.getAttribute("data-preview-img") || "";
      preview.classList.add("is-open");
    });
    row.addEventListener("pointermove", (e) => {
      xTo(e.clientX + 26);
      yTo(e.clientY - 75);
    });
    row.addEventListener("pointerleave", () => {
      preview.classList.remove("is-open");
    });
  }
}

/* ================= GSAP FLIP PROJECTS FILTER ================= */
function initProjectFlipFilter() {
  const buttons = document.querySelectorAll("[data-filter]");
  const cards = Array.from(document.querySelectorAll("[data-category]"));
  if (!buttons.length || !cards.length) return;

  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-filter");
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn));

      const state = Flip.getState(cards);
      for (const card of cards) {
        const match = target === "all" || card.getAttribute("data-category") === target;
        card.hidden = !match;
      }

      Flip.from(state, {
        duration: 0.52,
        ease: "power3.inOut",
        scale: true,
        absolute: false,
        stagger: 0.03,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.4 }),
      });
    });
  }
}

/* ================= SUBTLE 3D TILT ON PORTRAIT & ART CARDS ================= */
function initArtTilt() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  for (const el of document.querySelectorAll("[data-tilt]")) {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 5;
      const ry = (px - 0.5) * 5;
      el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transform = "";
    });
  }
}

/* ================= BAI 3 INTERACTIVE PROMPT COMPARE TABS ================= */
function initPromptCompareSlider() {
  const tabs = document.querySelectorAll("[data-prompt-tab]");
  const panels = document.querySelectorAll("[data-prompt-panel]");
  if (!tabs.length || !panels.length) return;

  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-prompt-tab");
      for (const t of tabs) t.setAttribute("aria-pressed", String(t === tab));
      for (const p of panels) {
        p.hidden = target !== "both" && p.getAttribute("data-prompt-panel") !== target;
      }
    });
  }
}

/* ================= SCROLL PROGRESS FALLBACK ================= */
function initScrollProgressFallback() {
  const bar = document.getElementById("scroll-progress");
  if (!bar || CSS.supports("animation-timeline", "scroll()")) return;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${ratio})`;
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ================= RESPONSIVE NAVBAR (MODERN WEB GUIDANCE) ================= */
function initResponsiveNav() {
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");
  const dropdown = header?.querySelector(".nav-dropdown");
  const trigger = dropdown?.querySelector(".dropdown-trigger");
  const submenu = document.getElementById("projects-submenu");
  if (!header || !inner || !menu || !trigger || !submenu) return;

  let lastCollapsedWidth = 0;

  const updateLayout = (forceMeasure = false) => {
    const wasWide = header.classList.contains("is-wide");
    const currentWidth = header.getBoundingClientRect().width;
    if (!forceMeasure && !wasWide && currentWidth <= lastCollapsedWidth) return;

    const wasMenuOpen = menu.matches(":popover-open");
    header.classList.add("is-measuring");
    header.classList.add("is-wide");
    menu.removeAttribute("popover");
    submenu.setAttribute("popover", "auto");
    submenu.hidden = false;

    const wide = inner.scrollWidth <= inner.clientWidth + 2 && currentWidth >= 700;

    if (wide) {
      submenu.setAttribute("popover", "auto");
      submenu.hidden = false;
      trigger.setAttribute("aria-expanded", submenu.matches(":popover-open") ? "true" : "false");
    } else {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      submenu.removeAttribute("popover");
      const hasCurrentChild = Boolean(submenu.querySelector('[aria-current="page"]'));
      submenu.hidden = !hasCurrentChild;
      trigger.setAttribute("aria-expanded", hasCurrentChild ? "true" : "false");
      lastCollapsedWidth = currentWidth;
      if (wasMenuOpen && !menu.matches(":popover-open")) {
        try { menu.showPopover(); } catch {}
      }
    }

    requestAnimationFrame(() => header.classList.remove("is-measuring"));
  };

  updateLayout(true);
  const ro = new ResizeObserver(() => updateLayout(false));
  ro.observe(header);
  ro.observe(menu);

  let isHoverPreview = false;
  trigger.addEventListener("click", (e) => {
    if (!header.classList.contains("is-wide")) {
      const nextHidden = !submenu.hidden;
      submenu.hidden = nextHidden;
      trigger.setAttribute("aria-expanded", String(!nextHidden));
      return;
    }
    if (isHoverPreview) {
      isHoverPreview = false;
      e.preventDefault();
    }
  });

  submenu.addEventListener("toggle", (e) => {
    if (!header.classList.contains("is-wide")) return;
    const isOpen = e.newState === "open";
    trigger.setAttribute("aria-expanded", String(isOpen));
    if (!isOpen) isHoverPreview = false;

    if (isOpen) {
      const supportsAnchor = CSS.supports("position-anchor", "--projects-trigger") && CSS.supports("position-area", "block-end");
      const sr0 = submenu.getBoundingClientRect();
      if (!supportsAnchor || (sr0.top <= 4 && sr0.left <= 4)) {
        const tr = trigger.getBoundingClientRect();
        const sr = submenu.getBoundingClientRect();
        let top = tr.bottom + 8;
        if (top + sr.height > window.innerHeight) top = Math.max(8, tr.top - sr.height - 8);
        const left = Math.min(Math.max(8, tr.left), window.innerWidth - sr.width - 8);
        submenu.style.top = `${top}px`;
        submenu.style.left = `${left}px`;
      }
    }
  });

  dropdown.addEventListener("pointerenter", (e) => {
    if (!header.classList.contains("is-wide")) return;
    if (!window.matchMedia("(hover: hover)").matches || e.pointerType === "touch") return;
    if (!submenu.matches(":popover-open")) {
      isHoverPreview = true;
      try { submenu.showPopover({ source: trigger }); } catch {}
    }
  });

  dropdown.addEventListener("pointerleave", () => {
    if (!header.classList.contains("is-wide") || !isHoverPreview) return;
    isHoverPreview = false;
    try { submenu.hidePopover(); } catch {}
  });

  dropdown.addEventListener("focusout", (e) => {
    if (!header.classList.contains("is-wide")) return;
    if (e.relatedTarget && !dropdown.contains(e.relatedTarget) && submenu.matches(":popover-open")) {
      try { submenu.hidePopover(); } catch {}
    }
  });
}

/* ================= NATIVE MODAL LIGHTBOX ================= */
function initLightbox() {
  const dialog = document.getElementById("lightbox");
  if (!dialog) return;
  const imgEl = document.getElementById("lightbox-img");
  const capEl = document.getElementById("lightbox-caption");

  for (const btn of document.querySelectorAll("[data-lightbox-src]")) {
    btn.addEventListener("click", () => {
      imgEl.src = btn.getAttribute("data-lightbox-src") || "";
      imgEl.alt = btn.getAttribute("data-lightbox-alt") || "";
      capEl.textContent = btn.getAttribute("data-lightbox-caption") || "";
      dialog.showModal();
    });
  }

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e); });
    dialog.addEventListener("pointerup", (e) => { if (pressedOutside && outside(e)) dialog.close(); });
  }
}

/* ================= BAI 6 INTERACTIVE ETHICS LAB + CONFETTI ================= */
function initEthicsLab() {
  const lab = document.getElementById("ethics-lab");
  if (!lab) return;

  const scoreEl = document.getElementById("ethics-score");
  const progressFill = document.getElementById("ethics-progress-fill");
  const resetBtn = document.getElementById("ethics-reset");
  const items = lab.querySelectorAll(".scenario-item");
  let answered = 0;
  let correct = 0;

  const updateUI = () => {
    if (scoreEl) scoreEl.textContent = `Điểm: ${correct} / ${items.length}`;
    if (progressFill) progressFill.style.width = `${(answered / items.length) * 100}%`;

    if (answered === items.length && correct === items.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.7 },
        colors: ["#C94A38", "#141413", "#E8E3D8"],
      });
    }
  };

  for (const item of items) {
    const expected = item.getAttribute("data-answer");
    const reason = item.getAttribute("data-reason") || "";
    const feedback = item.querySelector(".scenario-feedback");
    const btns = item.querySelectorAll(".choice-btn");

    for (const btn of btns) {
      btn.addEventListener("click", () => {
        if (item.dataset.done === "true") return;
        item.dataset.done = "true";
        answered += 1;

        const chosen = btn.getAttribute("data-choice");
        const isRight = chosen === expected;
        if (isRight) correct += 1;

        btn.classList.add(isRight ? "is-correct" : "is-wrong");
        for (const b of btns) b.disabled = true;

        if (feedback) {
          feedback.hidden = false;
          feedback.textContent = `${isRight ? "Chính xác." : "Chưa đúng."} ${reason}`;
        }
        updateUI();
      });
    }
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      answered = 0;
      correct = 0;
      for (const item of items) {
        delete item.dataset.done;
        const feedback = item.querySelector(".scenario-feedback");
        if (feedback) {
          feedback.hidden = true;
          feedback.textContent = "";
        }
        for (const b of item.querySelectorAll(".choice-btn")) {
          b.disabled = false;
          b.classList.remove("is-correct", "is-wrong");
        }
      }
      updateUI();
    });
  }
}
