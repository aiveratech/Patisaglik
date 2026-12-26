import fs from "node:fs/promises";
import path from "node:path";
import { getAgentDefinition } from "./registry";

/**
 * Load role prompts from the repository root on the server.
 * The registry is allowlisted; callers cannot supply arbitrary paths.
 */
export async function loadAgentInstruction(agentId: string, repositoryRoot = process.cwd()): Promise<string> {
  const definition = getAgentDefinition(agentId);
  if (!definition) throw new Error("Unknown agent.");
  const root = path.resolve(repositoryRoot);
  const filePath = path.resolve(root, definition.promptPath);
  if (!filePath.startsWith(root + path.sep)) throw new Error("Invalid agent prompt path.");
  const content = await fs.readFile(filePath, "utf8");
  if (!content.trim()) throw new Error("Agent prompt is empty.");
  return content;
}
