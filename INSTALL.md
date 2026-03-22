# dia-log Installation Guide

## Claude Code Installation

1. Clone the repo into your Claude skills directory:
   ```bash
   git clone https://github.com/your-org/dia-log ~/.claude/skills/dia-log
   ```

2. Restart Claude Code (or start a new session).

3. Run `/dia-log` — on first run it will set up your storage directory and preferences.

**Storage location:** `~/dia-log/` by default. To change it, edit `~/dia-log/preferences.md` after first run.

---

## OpenClaw / NemoClaw Integration

This connects your `~/dia-log/` directory to your NemoClaw Docker sandbox so the same logs are readable from both Claude Code (Windows) and OpenClaw (inside the container).

### How It Works

```
Windows host          Docker sandbox (OpenClaw)
~/dia-log/    ←──────────────────────────────→  /sandbox/.openclaw/workspace/dia-log-shared/
```

- Claude Code reads/writes `~/dia-log/` on Windows (`C:\Users\<you>\dia-log\`)
- OpenClaw reads/writes `/sandbox/.openclaw/workspace/dia-log-shared/` in the container
- The Docker volume mount bridges them — same files, both sides

### Step 1 — The volume mount (already configured in NemoClaw)

The `nemoclaw-blueprint/blueprint.yaml` now declares the volume:
```yaml
sandbox:
  volumes:
    - host: "${DIA_LOG_HOST_PATH:-~/dia-log}"
      container: "/sandbox/.openclaw/workspace/dia-log-shared"
```

And `runner.py` automatically passes `--volume host:container` to `openshell sandbox create`.

### Step 2 — Create the host directory (if it doesn't exist)

```powershell
mkdir $env:USERPROFILE\dia-log
```

Or let runner.py create it automatically on next `apply`.

### Step 3 — Re-apply the blueprint to pick up the volume mount

If your sandbox is already running, you need to recreate it:

```bash
# In WSL / Ubuntu:
cd ~/NemoClaw/nemoclaw-blueprint
python orchestrator/runner.py apply
```

Or from Windows PowerShell (via npx):
```powershell
cd C:\Users\<you>\NemoClaw
npx nemoclaw apply
```

### Step 4 — Verify the mount

From inside the OpenClaw sandbox TUI, ask OpenClaw to run:
```bash
echo "hello from openclaw" > /sandbox/.openclaw/workspace/dia-log-shared/test.txt
```

Then check on Windows:
```powershell
cat $env:USERPROFILE\dia-log\test.txt
```

If you see "hello from openclaw" — the bridge is working.

### Step 5 — Install the OpenClaw plugin (optional)

The OpenClaw plugin exposes `/dia-log` commands inside the sandbox TUI:

```bash
# Inside the sandbox, or via openshell exec:
cp -r /opt/dia-log/openclaw/plugin/ ~/.openclaw/plugins/dia-log/
```

Or install from the host by copying to the shared folder and then moving it inside.

---

## Platform Notes

| Platform | Home directory | dia-log host path | Container path |
|----------|---------------|-------------------|----------------|
| Windows (Claude Code) | `C:\Users\<you>` | `C:\Users\<you>\dia-log\` | — |
| WSL | `/mnt/c/Users/<you>` | `/mnt/c/Users/<you>/dia-log/` | — |
| Docker/sandbox (OpenClaw) | `/sandbox` | — | `/sandbox/.openclaw/workspace/dia-log-shared/` |

To override the host path, set the environment variable before running apply:
```bash
export DIA_LOG_HOST_PATH=/custom/path/dia-log
python orchestrator/runner.py apply
```

---

## Uninstall

```bash
rm -rf ~/.claude/skills/dia-log
```

Your logs in `~/dia-log/` are not affected — they stay unless you delete them manually.
