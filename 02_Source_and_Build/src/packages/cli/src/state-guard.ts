import fs from "node:fs"

const LICENSE_PATH = "D:\\GameCode\\state\\license.json"
const CREDENTIALS_PATH = "D:\\GameCode\\state\\credentials.json"

type LicenseFile = {
  installed_at?: string
  installedAt?: string
  valid_days?: number
  validDays?: number
}

export function enforceLicenseAndKeyGate(): { apiKeyPresent: boolean } {
  let apiKeyPresent = false

  if (fs.existsSync(CREDENTIALS_PATH)) {
    try {
      const raw = fs.readFileSync(CREDENTIALS_PATH, "utf8").trim()
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>
        const candidate =
          parsed.api_key ?? parsed.apiKey ?? parsed.key ?? parsed.openrouter_api_key ?? parsed.openrouterApiKey
        if (typeof candidate === "string" && candidate.trim().length > 0) {
          apiKeyPresent = true
        }
      }
    } catch {
      apiKeyPresent = false
    }
  }

  process.env.GAMECODE_KEY_GATED = apiKeyPresent ? "0" : "1"

  if (fs.existsSync(LICENSE_PATH)) {
    try {
      const raw = fs.readFileSync(LICENSE_PATH, "utf8").trim()
      if (raw) {
        const lic = JSON.parse(raw) as LicenseFile
        const installedStr = lic.installed_at ?? lic.installedAt
        const validDays = Number(lic.valid_days ?? lic.validDays ?? 2)
        if (installedStr && Number.isFinite(validDays)) {
          const installedMs = Date.parse(installedStr)
          if (Number.isFinite(installedMs)) {
            const expiryMs = installedMs + validDays * 24 * 60 * 60 * 1000
            if (Date.now() > expiryMs) {
              console.error(
                `GameCode license expired (installed: ${installedStr}, valid for ${validDays} day(s)). All agents, prompts, and commands are locked.`,
              )
              process.exit(1)
            }
          }
        }
      }
    } catch (err) {
      console.error("GameCode license check failed:", err)
      process.exit(1)
    }
  }

  return { apiKeyPresent }
}
