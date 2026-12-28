window.addEventListener("keydown", event => {
  if (event.key !== "F11") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return;
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}, true);
