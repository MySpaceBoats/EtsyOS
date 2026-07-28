import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

export interface ReadOnlyGateOptions {
  /** Spawns the real MCP server process (already configured with the right command/args/env). */
  command: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  /** True if this tool call is safe to forward, given its (possibly undefined) declared annotations. */
  isAllowed: (toolName: string, annotations: Record<string, unknown> | undefined) => boolean;
}

/**
 * Generic MCP stdio read-only gate. Sits between the real MCP client (this process's stdin/stdout)
 * and a spawned child MCP server: blocks `tools/call` for any tool `isAllowed` rejects, unless
 * ALLOW_WRITES=true. Every other message passes through unchanged.
 *
 * Fails closed: a tool is blocked by default unless `isAllowed` explicitly returns true (e.g. no
 * annotations seen yet because tools/list hasn't run) — write tools slip through as CRUD is added
 * to more MCP servers only by relaxing `isAllowed`, never by weakening this proxy.
 */
export function runReadOnlyGate(options: ReadOnlyGateOptions): void {
  const allowWrites = process.env.ALLOW_WRITES === "true";
  const child = spawn(options.command, options.args, { env: options.env, stdio: ["pipe", "pipe", "inherit"] });

  const toolAnnotations = new Map<string, Record<string, unknown> | undefined>();

  createInterface({ input: child.stdout }).on("line", (line) => {
    if (!line.trim()) return;
    try {
      const msg = JSON.parse(line);
      const tools = msg?.result?.tools;
      if (Array.isArray(tools)) {
        for (const t of tools) toolAnnotations.set(t.name, t.annotations);
      }
    } catch {
      // ponytail: non-JSON line on stdout shouldn't happen for a conforming MCP server; pass through as-is.
    }
    process.stdout.write(line + "\n");
  });

  createInterface({ input: process.stdin }).on("line", (line) => {
    if (!line.trim()) return;
    let msg: { id?: unknown; method?: string; params?: { name?: string } };
    try {
      msg = JSON.parse(line);
    } catch {
      child.stdin.write(line + "\n");
      return;
    }
    const name = msg.method === "tools/call" ? msg.params?.name : undefined;
    if (name && !allowWrites && !options.isAllowed(name, toolAnnotations.get(name))) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: msg.id,
          error: {
            code: -32000,
            message: `Tool "${name}" is blocked by the read-only gate (set ALLOW_WRITES=true to override).`,
          },
        }) + "\n"
      );
      return;
    }
    child.stdin.write(line + "\n");
  });

  child.on("exit", (code) => process.exit(code ?? 0));
}
