# Installing AXIS

## Build and Install from Source

Requires Rust toolchain (`cargo` and `rustc`) and `git`:

```bash
git clone https://github.com/DDharm007/Axis.git
cd Axis
cargo install --path crates/axis-cli
```

Verify the installation:

```bash
axis --version
axis doctor --repo .
```

## Build Release Binary Only

```bash
cargo build --release -p axis-cli
```

The compiled executable will be at:
- Windows: `target/release/axis.exe`
- Linux / macOS: `target/release/axis`

## Staging Host Integrations

Ensure `axis` is on your `PATH`, then configure the desired host adapter:

- **Antigravity**: Copy `adapters/antigravity/` to `.agents/plugins/axis/` (workspace) or `~/.agents/plugins/axis/` (user global). Verify `hooks.json` sits directly at the plugin root alongside `plugin.json`.
- **OpenAI Codex CLI**: Copy `adapters/codex/AGENTS.md` to repo root, `adapters/codex/hooks.json` to `.codex/hooks.json`, and `adapters/codex/skills/axis/` to `.agents/skills/axis/`.
- **Claude Code**: Copy `adapters/claude-code/CLAUDE.md` to repo root, merge `adapters/claude-code/settings.json` into `.claude/settings.json`, and copy `adapters/claude-code/skills/axis/` to `.claude/skills/axis/`.
- **Cursor**: Copy `adapters/cursor/axis.mdc` to `.cursor/rules/axis.mdc` and `adapters/cursor/hooks.json` to `.cursor/hooks.json`.

## Persistent Data & External Anchors

- Workspace state lives under `<repo>/.axis/` (`axis.db` SQLite WAL database, `config.json`, `runs/<run_id>/evidence.jsonl`).
- Tamper-detection external anchors live outside the workspace root under `~/.axis/anchors/<run_id>.anchor.json` (configurable via `anchor_dir` in `.axis/config.json`).
