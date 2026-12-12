import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three"],
          gsap: ["gsap", "lenis"],
        },
      },
      input: {
        index: resolve(__dirname, "index.html"),
        projects: resolve(__dirname, "projects.html"),
        bai1: resolve(__dirname, "bai1.html"),
        bai2: resolve(__dirname, "bai2.html"),
        bai3: resolve(__dirname, "bai3.html"),
        bai4: resolve(__dirname, "bai4.html"),
        bai5: resolve(__dirname, "bai5.html"),
        bai6: resolve(__dirname, "bai6.html"),
        conclusion: resolve(__dirname, "conclusion.html"),
      },
    },
  },
});
