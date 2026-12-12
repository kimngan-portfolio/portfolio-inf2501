import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import Lenis from "lenis";
import confetti from "canvas-confetti";

gsap.registerPlugin(ScrollTrigger, Flip, SplitText, ScrollToPlugin);

export function initMotionSystem() {
  initThemeToggle();
  initResponsiveNav();
  initLightbox();
  initProjectFlipFilter();
  initEthicsLab();
  initPromptCompareTabs();
  initScrollProgressFallback();

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Smooth anchor navigation via ScrollToPlugin
    for (const link of document.querySelectorAll('a[href^="#"]')) {
      link.addEventListener("click", (e) => {
        const id = link.getAttribute("href");
        if (!id || id === "#") return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        gsap.to(window, { duration: 0.85, scrollTo: { y: target, offsetY: 72 }, ease: "power3.inOut" });
      });
    }

    // Crisp SplitText masked line reveal
    for (const heading of document.querySelectorAll("[data-split]")) {
      const split = new SplitText(heading, { type: "lines", mask: "lines" });
      gsap.from(split.lines, {
        yPercent: 112,
        duration: 0.9,
        stagger: 0.09,
        ease: "power4.out",
        clearProps: "transform",
      });
    }

    // Staggered hero UI elements
    const heroItems = document.querySelectorAll(".hero-anim");
    if (heroItems.length) {
      gsap.from(heroItems, {
        y: 18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        delay: 0.14,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }

    // Subtle parallax on hero artwork backdrop
    const heroBg = document.querySelector(".hero-backdrop-img");
    if (heroBg) {
      gsap.to(heroBg, {
        yPercent: 12,
        scale: 1.07,
        ease: "none",
        scrollTrigger: {
          trigger: ".compute-hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }

    // Multi-depth vertical parallax
    for (const el of document.querySelectorAll("[data-parallax-y]")) {
      const dy = Number(el.getAttribute("data-parallax-y") || -28);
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

    // Batched reveal animations (gsap-scrolltrigger best practice)
    const revealEls = document.querySelectorAll("[data-reveal]");
    if (revealEls.length) {
      gsap.set(revealEls, { opacity: 0, y: 24 });
      ScrollTrigger.batch(revealEls, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        },
      });
    }

    // Active TOC highlight on exercise pages
    for (const link of document.querySelectorAll(".rail-toc a[href^='#']")) {
      const sec = document.querySelector(link.getAttribute("href"));
      if (!sec) continue;
      ScrollTrigger.create({
        trigger: sec,
        start: "top 38%",
        end: "bottom 38%",
        onToggle: (self) => link.classList.toggle("is-active", self.isActive),
      });
    }

    // Smooth hover-reveal preview on Conclusion page (gsap.quickTo)
    initHoverPreviewIndex();

    // Soft ambient cursor glow halo (non-intrusive, keeps crisp native pointer!)
    initAmbientHalo();

    window.addEventListener("load", () => ScrollTrigger.refresh());

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });
}

/* ================= 1-CLICK DARK <-> LIGHT TOGGLE (UIVERSE MOON/SUN SWITCH) ================= */
function initThemeToggle() {
  const input = document.getElementById("theme-toggle");
  const root = document.documentElement;
  if (!input) return;

  const isLight = () => root.dataset.theme === "light";
  const sync = () => {
    const light = isLight();
    input.checked = light;
    const label = input.closest("label");
    if (label) {
      label.setAttribute("title", light ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng");
    }
  };

  sync();

  input.addEventListener("change", () => {
    const next = input.checked ? "light" : "dark";
    root.dataset.theme = next;
    try {
      if (next === "dark") localStorage.removeItem("v0-theme");
      else localStorage.setItem("v0-theme", "light");
    } catch {}
    sync();
  });
}

/* ================= SUBTLE AMBIENT CURSOR HALO (GSAP quickTo) ================= */
function initAmbientHalo() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const halo = document.createElement("div");
  halo.id = "ambient-halo";
  halo.setAttribute("aria-hidden", "true");
  document.body.appendChild(halo);

  const xTo = gsap.quickTo(halo, "x", { duration: 0.45, ease: "power3.out" });
  const yTo = gsap.quickTo(halo, "y", { duration: 0.45, ease: "power3.out" });

  window.addEventListener(
    "pointermove",
    (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
      halo.classList.add("is-visible");
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", () => halo.classList.remove("is-visible"));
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
      xTo(e.clientX + 24);
      yTo(e.clientY - 72);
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
        duration: 0.5,
        ease: "power3.inOut",
        scale: true,
        stagger: 0.03,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.38 }),
      });
    });
  }
}

/* ================= BAI 3 INTERACTIVE PROMPT COMPARE TABS ================= */
function initPromptCompareTabs() {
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

  const positionSubmenu = () => {
    if (!header.classList.contains("is-wide") || !submenu.matches(":popover-open")) return;
    const tr = trigger.getBoundingClientRect();
    const sw = submenu.offsetWidth || 320;
    const sh = submenu.offsetHeight || 320;
    let top = tr.bottom + 12;
    if (top + sh > window.innerHeight - 12) {
      top = Math.max(12, tr.top - sh - 12);
    }
    const centerLeft = tr.left + tr.width / 2 - sw / 2;
    const left = Math.min(Math.max(12, centerLeft), window.innerWidth - sw - 12);
    submenu.style.top = `${Math.round(top)}px`;
    submenu.style.left = `${Math.round(left)}px`;
  };

  submenu.addEventListener("toggle", (e) => {
    if (!header.classList.contains("is-wide")) return;
    const isOpen = e.newState === "open";
    trigger.setAttribute("aria-expanded", String(isOpen));
    if (!isOpen) isHoverPreview = false;
    if (isOpen) positionSubmenu();
  });

  window.addEventListener("resize", positionSubmenu, { passive: true });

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
        colors: ["#E28C96", "#F5F5F7", "#FFFFFF"],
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
