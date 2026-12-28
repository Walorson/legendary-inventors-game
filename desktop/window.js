import { getCurrentWindow } from "@tauri-apps/api/window";
import { showExit } from "../src/components/DesktopExit";
import { initDisplay, changeDisplay, getDisplay } from "./display";
import "./window.css";

getCurrentWindow().onCloseRequested(event => {
  event.preventDefault();
  showExit();
});

window.addEventListener("keydown", event => {
  if (document.querySelector(".desktop-exit[open]")) {
    // Klawisze w dialogu nie mogą sterować grą ani ekranem startowym.
    event.stopImmediatePropagation();
    if (event.key === "Escape") document.querySelector(".desktop-exit").close();
    return;
  }
  if (event.key !== "F11") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) changeDisplay({ fullscreen: !getDisplay().fullscreen });
}, true);

initDisplay();
