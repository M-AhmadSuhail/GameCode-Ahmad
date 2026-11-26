import fs from "node:fs/promises"
import path from "node:path"

export type HandoffNoteInput = {
  workspaceDir: string
  fromAgent: string
  toAgent: string
  summary: string
  contextItems?: string[]
  outputPath?: string
}

export async function writeAgentHandoffMd(input: HandoffNoteInput): Promise<string> {
  const dir = path.join(input.workspaceDir, ".gamecode", "handoff")
  await fs.mkdir(dir, { recursive: true })
  const targetFile = path.join(dir, `${input.toAgent.toLowerCase()}.md`)
  const bullets = (input.contextItems ?? []).map((item) => `- ${item}`).join("\n")
  const content = [
    `# Handoff: ${input.fromAgent} -> ${input.toAgent}`,
    "",
    "## Summary",
    input.summary,
    "",
    "## Preserved Context",
    bullets || "- No additional items.",
    "",
  ].join("\n")
  await fs.writeFile(targetFile, content, "utf8")

  if (input.outputPath) {
    const resolvedOutput = path.resolve(input.workspaceDir, input.outputPath)
    await fs.mkdir(path.dirname(resolvedOutput), { recursive: true })
    await fs.writeFile(resolvedOutput, content, "utf8")
  }

  return targetFile
}

export async function readAgentHandoffMd(workspaceDir: string, agentId: string): Promise<string | undefined> {
  const targetFile = path.join(workspaceDir, ".gamecode", "handoff", `${agentId.toLowerCase()}.md`)
  try {
    return await fs.readFile(targetFile, "utf8")
  } catch {
    return undefined
  }
}