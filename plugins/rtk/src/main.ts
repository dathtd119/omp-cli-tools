import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { execSync } from "child_process";

export default function rtkExtension(pi: ExtensionAPI) {
  let enabled = true;

  pi.setLabel("RTK Auto-Rewrite");

  pi.on("session_start", async (_event, ctx) => {
    // Verify rtk binary exists
    try {
      execSync("which rtk", { stdio: "pipe" });
      ctx.ui.notify("RTK auto-rewrite active", "info");
    } catch {
      enabled = false;
      ctx.ui.notify("RTK binary not found — auto-rewrite disabled", "warn");
    }
  });

  // Intercept bash tool calls and rewrite commands through rtk
  pi.on("tool_call", async (event) => {
    if (!enabled) return;
    if (event.toolName !== "bash") return;

    const input = event.input as { command?: string };
    const command = input.command;
    if (!command || typeof command !== "string") return;

    // Skip if already using rtk
    if (command.trimStart().startsWith("rtk ")) return;

    try {
      const rewritten = execSync(`rtk rewrite ${JSON.stringify(command)}`, {
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 2000,
        encoding: "utf-8",
      }).trim();

      // rtk rewrite exits 0 and prints rewritten command when it has a filter
      // exits 1 with no output when no filter applies
      if (rewritten && rewritten !== command) {
        input.command = rewritten;
      }
    } catch {
      // rtk rewrite exited non-zero (no filter) or timed out — pass through unchanged
    }
  });

  // Slash command to toggle auto-rewrite
  pi.registerCommand("rtk", {
    description: "Toggle RTK auto-rewrite for bash commands (on/off/status)",
    handler: async (args, ctx) => {
      const arg = args.trim().toLowerCase();
      if (arg === "on") {
        enabled = true;
        ctx.ui.notify("RTK auto-rewrite enabled", "info");
      } else if (arg === "off") {
        enabled = false;
        ctx.ui.notify("RTK auto-rewrite disabled", "info");
      } else {
        ctx.ui.notify(`RTK auto-rewrite: ${enabled ? "ON" : "OFF"}`, "info");
      }
    },
  });
}
