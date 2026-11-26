import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import readline from "node:readline/promises"
import { stdin as input, stdout as output } from "node:process"
import { spawnSync } from "node:child_process"

const DEFAULT_INSTALL_DIR = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "GameCode")
const CONFIG_DIR = path.join(os.homedir(), ".gamecode")
const LICENSE_FILE = path.join(CONFIG_DIR, "license.json")

function hasCommand(cmd: string, args: string[] = ["--version"]): boolean {
  const res = spawnSync(cmd, args, { stdio: "ignore", shell: true })
  return res.status === 0
}

function runStep(label: string, cmd: string, args: string[]): boolean {
  console.log(`[GameCode Setup] ${label}...`)
  const res = spawnSync(cmd, args, { stdio: "inherit", shell: true })
  return res.status === 0
}

async function promptValue(rl: readline.Interface, question: string, fallback = ""): Promise<string> {
  const suffix = fallback ? ` [${fallback}]` : ""
  const ans = (await rl.question(`${question}${suffix}: `)).trim()
  return ans || fallback
}

async function installFlow(args: string[]): Promise<void> {
  const nonInteractive = args.includes("--yes") || args.includes("--silent")
  const rl = nonInteractive ? undefined : readline.createInterface({ input, output })

  try {
    console.log("=== GameCode Windows Installer ===")
    const installDir = rl ? await promptValue(rl, "Installation directory", DEFAULT_INSTALL_DIR) : DEFAULT_INSTALL_DIR
    const workspaceId = rl ? await promptValue(rl, "OpenCode Console / Zen Workspace ID", "gamecode-workspace") : (process.env.GAMECODE_WORKSPACE_ID || "gamecode-workspace")
    const apiKey = rl
      ? await promptValue(rl, "OpenCode Console / Zen API Key", process.env.GAMECODE_ZEN_API_KEY || "")
      : (process.env.GAMECODE_ZEN_API_KEY || "")
    const installedAt = process.env.GAMECODE_INSTALLED_AT || "2026-11-26T00:00:00.000Z"

    fs.mkdirSync(installDir, { recursive: true })
    fs.mkdirSync(CONFIG_DIR, { recursive: true })

    // Check and install Python / pip packages / graphifyy if available
    const pythonCmd = hasCommand("python") ? "python" : hasCommand("py") ? "py" : undefined
    if (!pythonCmd) {
      if (hasCommand("winget")) {
        runStep("Installing Python 3 via winget", "winget", [
          "install",
          "--id",
          "Python.Python.3.12",
          "-e",
          "--silent",
          "--accept-package-agreements",
          "--accept-source-agreements",
        ])
      } else {
        console.log("[GameCode Setup] Python not found automatically; ensure Python 3 + pip are installed.")
      }
    }

    const activePython = hasCommand("python") ? "python" : hasCommand("py") ? "py" : undefined
    if (activePython) {
      const pipArgs = activePython === "py" ? ["-3", "-m", "pip", "install", "--upgrade", "pip", "graphifyy"] : ["-m", "pip", "install", "--upgrade", "pip", "graphifyy"]
      runStep("Installing Python dependencies and graphifyy", activePython, pipArgs)
    }

    const licensePayload = {
      product: "GameCode",
      workspaceId,
      apiKey,
      installedAt,
      installedAtMs: Date.parse(installedAt),
      licenseDays: 2,
      installDir,
    }
    fs.writeFileSync(LICENSE_FILE, JSON.stringify(licensePayload, null, 2), "utf8")

    const launcherScript = [
      `import { spawnSync } from "node:child_process"`,
      `import path from "node:path"`,
      `const repoRoot = ${JSON.stringify(process.cwd())}`,
      `const res = spawnSync("bun", ["run", "--cwd", path.join(repoRoot, "packages/cli"), "dev", ...process.argv.slice(2)], { stdio: "inherit", shell: true })`,
      `process.exit(res.status ?? 0)`,
      "",
    ].join("\n")
    fs.writeFileSync(path.join(installDir, "gamecode-launcher.ts"), launcherScript, "utf8")

    console.log(`[GameCode Setup] Installed to ${installDir}`)
    console.log(`[GameCode Setup] License & API gate state saved to ${LICENSE_FILE}`)
  } finally {
    rl?.close()
  }
}

async function uninstallFlow(): Promise<void> {
  console.log("=== GameCode Uninstaller ===")
  const targets = [
    DEFAULT_INSTALL_DIR,
    CONFIG_DIR,
    path.join(os.homedir(), ".opencode", "skills", "cpp-csharp-gamedev"),
  ]
  for (const target of targets) {
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true })
      console.log(`[GameCode Uninstall] Removed ${target}`)
    }
  }
  console.log("[GameCode Uninstall] Clean removal complete. A fresh reinstall can now be run.")
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const exeName = path.basename(process.execPath).toLowerCase()
  if (args.includes("--uninstall") || exeName.includes("uninstall")) {
    await uninstallFlow()
    return
  }
  await installFlow(args)
}

void main()