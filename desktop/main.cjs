const { app, BrowserWindow, Menu, net, protocol, session } = require("electron");
const { readdirSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

protocol.registerSchemesAsPrivileged([{
  scheme: "game",
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

const files = new Set(["index.html", "favicon.png",
  ...readdirSync(path.join(__dirname, "renderer", "assets")).map(name => "assets/" + name),
]);

// Wspólny, stały adres dla ustawień i zapisów niezależnie od miejsca instalacji.
function serveGame(request) {
  const url = new URL(request.url);
  const file = decodeURIComponent(url.pathname.slice(1));
  if (url.host !== "app" || !files.has(file)) {
    return new Response(null, { status: 404 });
  }
  return net.fetch(pathToFileURL(path.join(__dirname, "renderer", file)).href, {
    headers: request.headers,
  });
}

function createWindow() {
  const win = new BrowserWindow({
    title: "Legendary Inventors",
    icon: path.join(__dirname, "renderer", "favicon.png"),
    width: 1440, height: 900, minWidth: 800, minHeight: 540,
    backgroundColor: "#15191a",
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.on("before-input-event", (event, input) => {
    if (input.key === "F11") {
      event.preventDefault();
      if (input.type === "keyDown" && !input.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
    }
  });
  win.once("ready-to-show", () => {
    win.maximize();
    win.show();
  });
  win.loadURL("game://app/index.html");
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  protocol.handle("game", serveGame);
  createWindow();
  app.on("activate", () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
