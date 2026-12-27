import { spawn } from "node:child_process";
import electron from "electron";

// Niektóre edytory ustawiają tę zmienną dla procesów potomnych.
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, ["dist-desktop"], { env, stdio: "inherit" });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
