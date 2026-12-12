import "./styles/main.css";
import { hydrateStudentInfo } from "./site-config.js";
import { initThreeStage } from "./three-stage.js";
import { initMotionSystem } from "./motion.js";

// Conditional Popover polyfill only when native support is missing
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  const s = document.createElement("script");
  s.type = "module";
  s.src = "https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js";
  document.head.appendChild(s);
}

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

hydrateStudentInfo();
initMotionSystem();
initThreeStage(reduced);
