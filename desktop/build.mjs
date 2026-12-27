import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { build, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VERSION } from "../src/version.js";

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
  `connect-src 'self' ${server.origin} ${socket}`,
  "object-src 'none'",
  "base-uri 'none'",
].join("; ");

const dir = "dist-desktop";
await build({
  configFile: false,
  mode,
  base: "/",
  define: { "import.meta.env.VITE_SERVER_URL": JSON.stringify(server.origin) },
  build: { outDir: dir + "/renderer", reportCompressedSize: false },
  plugins: [
    react(),
    {
      name: "desktop",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/main.jsx")) return 'import "/desktop/fonts.css";\n' + code;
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

// Do paczki trafia tylko klient. Serwer i zależności narzędzi zostają w repozytorium.
const manifest = {
  name: "legendary-inventors-game",
  productName: "Legendary Inventors",
  description: "Legendary Inventors",
  author: "Szymon Gniadek, Mateusz Gniadek",
  version: VERSION.replace(/^(\d+\.\d+\.\d+)\.(\d+)$/, "$1-$2"),
  main: "main.cjs",
};
await writeFile(dir + "/package.json", JSON.stringify(manifest, null, 2));
await copyFile("desktop/main.cjs", dir + "/main.cjs");
await mkdir(dir + "/licenses", { recursive: true });
for (const font of ["barlow", "poltawski-nowy", "cinzel", "vt323", "share-tech-mono"]) {
  await copyFile(`node_modules/@fontsource/${font}/LICENSE`, `${dir}/licenses/${font}.txt`);
}
