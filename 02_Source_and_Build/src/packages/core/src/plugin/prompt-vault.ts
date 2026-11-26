import crypto from "node:crypto"

export type EncryptedPromptRecord = {
  iv: string
  tag: string
  ciphertext: string
}

const SESSION_KEY = crypto.randomBytes(32)
let activeAgentID: string | undefined
let activePlaintext: string | undefined

function encryptText(plaintext: string): EncryptedPromptRecord {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv("aes-256-gcm", SESSION_KEY, iv)
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ciphertext: enc.toString("base64"),
  }
}

function decryptRecord(record: EncryptedPromptRecord): string {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    SESSION_KEY,
    Buffer.from(record.iv, "base64"),
  )
  decipher.setAuthTag(Buffer.from(record.tag, "base64"))
  const dec = Buffer.concat([
    decipher.update(Buffer.from(record.ciphertext, "base64")),
    decipher.final(),
  ])
  return dec.toString("utf8")
}

export function clearActivePromptMemory(): void {
  if (activePlaintext) {
    activePlaintext = "\0".repeat(activePlaintext.length)
    activePlaintext = undefined
  }
  activeAgentID = undefined
}

export function getActivePromptBufferSnapshot(): { agentId?: string; prompt?: string } {
  return { agentId: activeAgentID, prompt: activePlaintext }
}

export class EncryptedPromptStore {
  private readonly records = new Map<string, EncryptedPromptRecord>()

  register(agentId: string, plaintextPrompt: string): void {
    this.records.set(agentId, encryptText(plaintextPrompt))
  }

  has(agentId: string): boolean {
    return this.records.has(agentId)
  }

  activate(agentId: string): string | undefined {
    clearActivePromptMemory()
    const record = this.records.get(agentId)
    if (!record) return undefined
    activeAgentID = agentId
    activePlaintext = decryptRecord(record)
    return activePlaintext
  }
}