import fs from "node:fs"
import os from "node:os"
import path from "node:path"

export type ApiKeyGateStatus = {
  valid: boolean
  source?: string
  reason?: string
}

function readPersistedKey(): string | undefined {
  const candidates = [
    path.join(os.homedir(), ".gamecode", "license.json"),
    path.join(process.env.LOCALAPPDATA || os.homedir(), "GameCode", "license.json"),
  ]
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue
      const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as { apiKey?: string; workspaceId?: string }
      if (typeof parsed.apiKey === "string" && parsed.apiKey.trim().length > 0) {
        return parsed.apiKey.trim()
      }
    } catch {
      // Ignore malformed license file and continue checking sources
    }
  }
  return undefined
}

export function evaluateApiKeyGate(env: Record<string, string | undefined> = process.env): ApiKeyGateStatus {
  const envKey = (env.GAMECODE_ZEN_API_KEY || env.OPENCODE_ZEN_API_KEY || env.OPENCODE_API_KEY)?.trim()
  if (envKey && envKey.length >= 8) {
    return { valid: true, source: "env" }
  }

  const fileKey = readPersistedKey()
  if (fileKey && fileKey.length >= 8) {
    return { valid: true, source: "installer-license" }
  }

  return {
    valid: false,
    reason: "Missing valid OpenCode Console / Zen API key. Only default Build and Plan agents are available.",
  }
}

export function isCustomAgentAllowed(agentId: string, env: Record<string, string | undefined> = process.env): boolean {
  const normalized = agentId.toLowerCase()
  const isCustom = /^agent[1-5](-sub)?$/.test(normalized)
  if (!isCustom) return true
  return evaluateApiKeyGate(env).valid
}