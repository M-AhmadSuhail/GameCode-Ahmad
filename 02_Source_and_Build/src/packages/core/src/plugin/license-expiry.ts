import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { clearActivePromptMemory } from "./prompt-vault.js"

export const LICENSE_DURATION_MS = 2 * 24 * 60 * 60 * 1000
export const DEFAULT_SUBMISSION_INSTALLED_AT_ISO = "2026-11-26T00:00:00.000Z"

export type LicenseStatus = {
  expired: boolean
  installedAtMs: number
  expiresAtMs: number
  remainingMs: number
  reason?: string
}

function readInstallTimestampMs(env: Record<string, string | undefined>): number {
  if (env.GAMECODE_INSTALLED_AT) {
    const parsedEnv = Date.parse(env.GAMECODE_INSTALLED_AT)
    if (!Number.isNaN(parsedEnv)) return parsedEnv
  }

  const candidates = [
    path.join(os.homedir(), ".gamecode", "license.json"),
    path.join(process.env.LOCALAPPDATA || os.homedir(), "GameCode", "license.json"),
  ]
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue
      const raw = JSON.parse(fs.readFileSync(file, "utf8")) as {
        installedAt?: string | number
        installedAtMs?: number
      }
      if (typeof raw.installedAtMs === "number" && Number.isFinite(raw.installedAtMs)) {
        return raw.installedAtMs
      }
      if (typeof raw.installedAt === "string" || typeof raw.installedAt === "number") {
        const parsed = Date.parse(String(raw.installedAt))
        if (!Number.isNaN(parsed)) return parsed
      }
    } catch {
      // Continue to next candidate
    }
  }

  return Date.parse(DEFAULT_SUBMISSION_INSTALLED_AT_ISO)
}

export function evaluateLicenseExpiry(
  nowMs: number = Date.now(),
  env: Record<string, string | undefined> = process.env,
): LicenseStatus {
  const installedAtMs = readInstallTimestampMs(env)
  const expiresAtMs = installedAtMs + LICENSE_DURATION_MS
  const remainingMs = expiresAtMs - nowMs

  if (remainingMs <= 0) {
    clearActivePromptMemory()
    return {
      expired: true,
      installedAtMs,
      expiresAtMs,
      remainingMs: 0,
      reason: "GameCode 2-day license has expired. All agents, prompts, tools, and commands are disabled.",
    }
  }

  return {
    expired: false,
    installedAtMs,
    expiresAtMs,
    remainingMs,
  }
}

export function assertLicenseActive(nowMs: number = Date.now(), env: Record<string, string | undefined> = process.env): void {
  const status = evaluateLicenseExpiry(nowMs, env)
  if (status.expired) {
    throw new Error(status.reason ?? "License expired")
  }
}