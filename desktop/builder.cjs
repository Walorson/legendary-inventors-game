module.exports = {
  appId: "com.walorson.legendaryinventors",
  electronVersion: require("electron/package.json").version,
  directories: { app: "dist-desktop", output: "release" },
  electronFuses: { runAsNode: false, enableNodeOptionsEnvironmentVariable: false },
  files: ["!node_modules/**/*", "renderer/**/*", "main.cjs", "licenses/**/*"],
  win: { icon: "desktop/icon.ico", target: ["nsis"] },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    artifactName: "Legendary-Inventors-Setup-${version}.${ext}",
  },
};
