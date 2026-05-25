import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { execFile } from "child_process";

function run(
  args: string[],
  signal?: AbortSignal,
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  return new Promise((resolve) => {
    const proc = execFile("witr", args, { timeout: 15000, maxBuffer: 512 * 1024 }, (err, stdout, stderr) => {
      resolve({
        stdout: stdout ?? "",
        stderr: stderr ?? "",
        exitCode: err && "code" in err ? (err.code as number) : err ? 1 : 0,
      });
    });
    signal?.addEventListener("abort", () => proc.kill(), { once: true });
  });
}

export default function witrExtension(pi: ExtensionAPI) {
  const { z } = pi.zod;

  pi.setLabel("witr Process Inspector");

  pi.registerTool({
    name: "witr",
    label: "witr",
    description: [
      "Investigate why a process or port is running by tracing its ancestry.",
      "Use to inspect running processes by name/PID, find what listens on a port,",
      "find what holds a file lock, show process trees, environment variables,",
      "and warnings about suspicious behavior.",
      "",
      "Examples: witr({names: ['nginx']}), witr({ports: ['8080']}),",
      "witr({pids: ['1234'], tree: true}), witr({names: ['node'], env: true})",
    ].join("\n"),
    parameters: z.object({
      names: z
        .array(z.string())
        .optional()
        .describe("Process names to inspect (substring match by default)"),
      pids: z
        .array(z.string())
        .optional()
        .describe("PIDs to look up"),
      ports: z
        .array(z.string())
        .optional()
        .describe("Ports to find the listening process for"),
      files: z
        .array(z.string())
        .optional()
        .describe("File paths to find the process holding a lock"),
      exact: z
        .boolean()
        .optional()
        .describe("Use exact name matching instead of substring search"),
      tree: z
        .boolean()
        .optional()
        .describe("Show process ancestry as a tree"),
      env: z
        .boolean()
        .optional()
        .describe("Show environment variables of the process"),
      warnings: z
        .boolean()
        .optional()
        .describe("Show only warnings (suspicious env, arguments, parents)"),
      verbose: z
        .boolean()
        .optional()
        .describe("Show extended info (memory, I/O, file descriptors)"),
      short: z
        .boolean()
        .optional()
        .describe("Single-line output per process"),
    }),
    async execute(_id, params, signal) {
      const args: string[] = ["--no-color"];

      // Flags
      if (params.exact) args.push("--exact");
      if (params.tree) args.push("--tree");
      if (params.env) args.push("--env");
      if (params.warnings) args.push("--warnings");
      if (params.verbose) args.push("--verbose");
      if (params.short) args.push("--short");

      // Inputs
      if (params.pids) {
        for (const pid of params.pids) args.push("--pid", pid);
      }
      if (params.ports) {
        for (const port of params.ports) args.push("--port", port);
      }
      if (params.files) {
        for (const file of params.files) args.push("--file", file);
      }
      // Names go as positional args at the end
      if (params.names) {
        args.push(...params.names);
      }

      // Must have at least one target
      if (!params.names?.length && !params.pids?.length && !params.ports?.length && !params.files?.length) {
        return {
          content: [{ type: "text", text: "Error: provide at least one of names, pids, ports, or files" }],
          isError: true,
        };
      }

      const result = await run(args, signal);
      const output = (result.stdout + result.stderr).trim();

      if (!output) {
        return {
          content: [{ type: "text", text: "No matching process found." }],
        };
      }

      return {
        content: [{ type: "text", text: output }],
        details: { exitCode: result.exitCode, args },
      };
    },
  });
}
