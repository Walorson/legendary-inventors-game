import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { createRequire } from "node:module";
import { VERSION } from "../src/version.js";

const cli = createRequire(import.meta.url).resolve("@tauri-apps/cli/tauri.js");
const version = VERSION.replace(/^(\d+\.\d+\.\d+)\.(\d+)$/, "$1-$2");
const action = process.argv[2];
process.env.PATH += ";" + join(homedir(), ".cargo", "bin");
const result = spawnSync(process.execPath, [
  cli, action, "--config", JSON.stringify({ version }),
], {
  stdio: "inherit",
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

if (action === "build") {
  const dir = "src-tauri/target/release/bundle/nsis";
  const installer = readdirSync(dir).find(file => file.endsWith(`_${version}_x64-setup.exe`));
  if (!installer) throw new Error("NSIS installer missing");
  mkdirSync("release", { recursive: true });
  const target = `release/Legendary-Inventors-Setup-${version}.exe`;
  copyFileSync(join(dir, installer), target);
  console.log(target);
}
