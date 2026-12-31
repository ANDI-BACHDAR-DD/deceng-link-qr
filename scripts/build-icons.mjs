// Draws every size of the app icon from one mark. Run it after a change to the logo: npm run icons
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const mark = `<path fill="#6366F1" fill-rule="evenodd" d="M8.5 3h9A5.5 5.5 0 0 1 23 8.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 3 17.5v-9A5.5 5.5 0 0 1 8.5 3Zm.3 3.4a2.4 2.4 0 0 0-2.4 2.4v8.4a2.4 2.4 0 0 0 2.4 2.4h8.4a2.4 2.4 0 0 0 2.4-2.4V8.8a2.4 2.4 0 0 0-2.4-2.4Z"/><rect x="9.6" y="9.6" width="6.8" height="6.8" rx="1.9" fill="#6366F1"/><circle cx="27" cy="17.4" r="2.1" fill="#06B6D4"/><circle cx="17.4" cy="27" r="2.1" fill="#06B6D4"/><rect x="22" y="22" width="7.2" height="7.2" rx="2.2" fill="#06B6D4"/>`;
/** @param {number} radius @param {number} scale share of the icon that the mark takes */
const icon = (radius, scale) => {
  const size = 32 * scale;
  const x = (32 - size) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="#0D1019"/><g transform="translate(${x} ${(32 - size) / 2}) scale(${scale})">${mark}</g></svg>`;
};
const out = new URL("../public/icons/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("icon.svg", out), icon(7.5, 0.68));
const png = (svg, size, name) => sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).png().toFile(new URL(name, out).pathname);
await png(icon(7.5, 0.68), 192, "icon-192.png");
await png(icon(7.5, 0.68), 512, "icon-512.png");
// Android and iOS cut these to their own shape, so they fill the square and keep the mark clear of the edge.
await png(icon(0, 0.56), 512, "maskable-512.png");
await png(icon(0, 0.62), 180, "apple-touch-icon.png");
