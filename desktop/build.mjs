import { copyFile, mkdir } from "node:fs/promises";
import { build, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { optimize } from "./optimize.mjs";

const mode = "desktop";
const env = loadEnv(mode, process.cwd());
const server = new URL(env.VITE_SERVER_URL || "https://legendarni-wynalazcy.onrender.com");
if (!["http:", "https:"].includes(server.protocol)) throw new Error("Invalid VITE_SERVER_URL");
const socket = server.origin.replace(/^http/, "ws");
const policy = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  `connect-src 'self' ipc: http://ipc.localhost ${server.origin} ${socket}`,
  "object-src 'none'",
  "base-uri 'none'",
].join("; ");

const dir = "dist-desktop/renderer";
await build({
  configFile: false,
  mode,
  base: "/",
  define: { "import.meta.env.VITE_SERVER_URL": JSON.stringify(server.origin) },
  build: {
    outDir: dir,
    reportCompressedSize: false,
    // Nazwy bez spacji i znaków wymagających kodowania w URL.
    rolldownOptions: { output: { assetFileNames: "assets/[hash][extname]" } },
  },
  plugins: [
    react(),
    {
      name: "desktop",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/main.jsx")) return 'import "/desktop/fonts.css";\nimport "/desktop/window.js";\n' + code;
        if (id.endsWith(".css")) return code.replace(/@import url\("https:\/\/fonts\.googleapis\.com\/[^"]+"\);/g, "");
      },
      transformIndexHtml() {
        return [{
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: policy },
          injectTo: "head-prepend",
        }];
      },
    },
  ],
});

await optimize(dir + "/assets");
await mkdir(dir + "/licenses", { recursive: true });
for (const font of ["barlow", "poltawski-nowy", "cinzel", "vt323", "share-tech-mono"]) {
  await copyFile(`node_modules/@fontsource/${font}/LICENSE`, `${dir}/licenses/${font}.txt`);
}
