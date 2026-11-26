export type GameDevMcpServer = {
  id: string
  transport: "stdio" | "http"
  command: string
  args: string[]
  purpose: string
}

export const GAMEDEV_SKILLS_ATTRIBUTION = [
  {
    skill: "cpp-csharp-gamedev",
    license: "Apache-2.0",
    source: "Public Apache-2.0 / MIT open-source game & C++/C# engineering repositories",
  },
] as const

export const DEFAULT_GAMEDEV_MCP_SERVERS: readonly GameDevMcpServer[] = [
  {
    id: "filesystem-gamedev",
    transport: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", "."],
    purpose: "Workspace file & Markdown hand-off inspection",
  },
  {
    id: "git-gamedev",
    transport: "stdio",
    command: "uvx",
    args: ["mcp-server-git", "--repository", "."],
    purpose: "Repository status, diff, and commit history inspection",
  },
] as const