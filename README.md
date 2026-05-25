# omp-cli-tools

Oh My Pi marketplace with two CLI power-tool plugins:

| Plugin | What it does |
|--------|-------------|
| **rtk** | Auto-rewrites bash commands through [RTK](https://github.com/contextcraft/rtk) for token-optimized output. Hooks into `tool_call` — no manual `rtk` prefixing needed. |
| **witr** | LLM-callable tool to investigate running processes and ports via [witr](https://github.com/contextcraft/witr). Trace ancestry, check env, diagnose resource usage. |

## Prerequisites

Both plugins require the respective CLI binaries on `$PATH`:

```bash
# RTK (Rust Token Killer)
cargo install rtk

# witr
cargo install witr
```

## Install

```
/marketplace add dathtd119/omp-cli-tools
/marketplace install rtk@omp-cli-tools
/marketplace install witr@omp-cli-tools
```

## Usage

### RTK

Once installed, bash commands are automatically rewritten through `rtk` when a filter exists (e.g., `git status` → `rtk git status`). Commands without an RTK filter pass through unchanged.

Toggle with the `/rtk` slash command:

```
/rtk status   # check current state
/rtk off      # disable auto-rewrite
/rtk on       # re-enable
```

### witr

The agent can call the `witr` tool directly:

```
witr({names: ["nginx"]})              # inspect by name
witr({ports: ["8080"]})               # find port listener
witr({pids: ["1234"], tree: true})    # show process tree
witr({names: ["node"], env: true})    # show env vars
```

## License

MIT
