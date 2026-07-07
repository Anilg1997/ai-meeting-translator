/**
 * Post-build script: copies static assets to dist/ that Vite doesn't handle.
 * Run after `vite build` via `npm run build` or `npm run dist`.
 */

import { copyFileSync, cpSync, existsSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = resolve(ROOT, "dist");
const SRC = resolve(ROOT, "src");

const files = [
  // manifest.json
  { src: resolve(ROOT, "manifest.json"), dest: resolve(DIST, "manifest.json") },

  // Icons
  ...["16", "48", "128"].map((size) => ({
    src: resolve(ROOT, `public/icons/icon-${size}.png`),
    dest: resolve(DIST, `icons/icon-${size}.png`),
  })),

  // Content CSS
  { src: resolve(SRC, "content/styles.css"), dest: resolve(DIST, "content/styles.css") },

  // Offscreen HTML
  { src: resolve(SRC, "offscreen/audio-capture.html"), dest: resolve(DIST, "offscreen/audio-capture.html") },
];

for (const file of files) {
  if (!existsSync(file.src)) {
    console.warn(`[copy-dist] WARNING: Source file not found: ${file.src}`);
    continue;
  }
  // Ensure destination directory exists
  const destDir = dirname(file.dest);
  if (!existsSync(destDir)) {
    mkdirSync(destDir, { recursive: true });
  }
  copyFileSync(file.src, file.dest);
  console.log(`[copy-dist] ✓ ${file.dest}`);
}

console.log("[copy-dist] Done — extension dist/ is ready to load.");
