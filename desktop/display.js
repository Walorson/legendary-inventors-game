import { useSyncExternalStore } from "react";
import { currentMonitor, getCurrentWindow, PhysicalSize } from "@tauri-apps/api/window";

export const desktop = import.meta.env.MODE === "desktop";
export const defaults = { fullscreen: false, resolution: "max" };
const presets = ["960x540", "1024x576", "1152x648", "1280x720", "1280x800",
  "1366x768", "1440x900", "1600x900", "1920x1080", "2560x1440"];
const listeners = new Set();
let state = { ...defaults, sizes: [] };

export const getDisplay = () => state;
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const useDisplay = () => useSyncExternalStore(subscribe, getDisplay);

async function availableSizes() {
  const monitor = await currentMonitor();
  if (!monitor) return [];
  const { width, height } = monitor.workArea.size;
  const scale = monitor.scaleFactor;
  return presets.filter(size => {
    const [w, h] = size.split("x").map(Number);
    return w >= 800 * scale && h >= 540 * scale &&
      w + 16 * scale <= width && h + 40 * scale <= height;
  });
}

let pending = Promise.resolve();
export function changeDisplay(next) {
  pending = pending.then(async () => {
    const win = getCurrentWindow();
    const sizes = await availableSizes();
    const fullscreen = next.fullscreen ?? state.fullscreen;
    const requested = next.resolution ?? state.resolution;
    const resolution = sizes.includes(requested) ? requested : "max";
    if (fullscreen !== state.fullscreen) await win.setFullscreen(fullscreen);
    if (!fullscreen) {
      if (resolution === "max") await win.maximize();
      else {
        const [width, height] = resolution.split("x").map(Number);
        await win.unmaximize();
        await win.setSize(new PhysicalSize(width, height));
        await win.center();
      }
    }
    state = { fullscreen, resolution, sizes };
    listeners.forEach(fn => fn());
    localStorage.setItem("desktop-resolution", resolution);
    localStorage.setItem("desktop-fullscreen", String(fullscreen));
  }).catch(error => console.error("Window settings", error));
  return pending;
}

export function initDisplay() {
  return changeDisplay({
    fullscreen: localStorage.getItem("desktop-fullscreen") === "true",
    resolution: localStorage.getItem("desktop-resolution") || "max",
  });
}
