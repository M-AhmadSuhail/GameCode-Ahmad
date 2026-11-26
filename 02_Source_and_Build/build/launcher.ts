import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const appDir = path.dirname(process.execPath);
const exePath = path.join(appDir, "bin", "opencode.exe");
const licensePath = path.join(appDir, "state", "license.json");

process.stdout.write("\x1b]0;GameCode\x07");

function showPopup(title: string, message: string, icon: "Information" | "Warning" | "Error") {
  const escapedMsg = message.replaceAll("'", "''");
  const escapedTitle = title.replaceAll("'", "''");
  const psScript = `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show('${escapedMsg}', '${escapedTitle}', [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::${icon}) | Out-Null`;
  spawnSync(
    "powershell.exe",
    ["-NoProfile", "-WindowStyle", "Hidden", "-Command", psScript],
    { windowsHide: true }
  );
}

try {
  if (!fs.existsSync(licensePath)) {
    showPopup(
      "GameCode License",
      "License file missing. Please reinstall GameCode.",
      "Error"
    );
    process.exit(1);
  }

  const license = JSON.parse(fs.readFileSync(licensePath, "utf8"));
  const installedAt = new Date(license.installed_at).getTime();
  const validDays = Number(license.valid_days ?? 2);
  const expiresAt = installedAt + validDays * 24 * 60 * 60 * 1000;

  if (Number.isNaN(installedAt) || Date.now() > expiresAt) {
    showPopup(
      "GameCode License Expired",
      `Your GameCode license expired after ${validDays} days from installation.`,
      "Warning"
    );
    process.exit(1);
  }

  showPopup(
    "GameCode License",
    `GameCode license active. License expires in ${validDays} days from installation.`,
    "Information"
  );
} catch {
  showPopup(
    "GameCode License",
    "Invalid license state. Please reinstall GameCode.",
    "Error"
  );
  process.exit(1);
}

const home = process.env.USERPROFILE ?? "";
const localAppData = process.env.LOCALAPPDATA ?? "";
const extraPaths = [
  `${home}\\.bun\\bin`,
  `${localAppData}\\Programs\\Python\\Python312`,
  `${localAppData}\\Programs\\Python\\Python312\\Scripts`,
  process.env.PATH ?? "",
].filter(Boolean);

const userArgs = process.argv.slice(2);
const hasServerFlag = userArgs.some(
  (arg) => arg === "--standalone" || arg.startsWith("--server")
);
const finalArgs = hasServerFlag ? userArgs : ["--standalone", ...userArgs];

let openRouterKey = process.env.OPENROUTER_API_KEY ?? "";
if (!openRouterKey && home) {
  try {
    const authPath = path.join(home, ".local", "share", "opencode", "auth.json");
    if (fs.existsSync(authPath)) {
      const auth = JSON.parse(fs.readFileSync(authPath, "utf8"));
      if (typeof auth?.openrouter?.key === "string") {
        openRouterKey = auth.openrouter.key;
      }
    }
  } catch {
    // Ignore malformed auth.json
  }
}

const child = spawn(exePath, finalArgs, {
  cwd: process.cwd(),
  stdio: "inherit",
  env: {
    ...process.env,
    ...(openRouterKey ? { OPENROUTER_API_KEY: openRouterKey } : {}),
    PATH: extraPaths.join(";"),
  },
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
