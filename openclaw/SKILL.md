---
name: dia-log
description: Shared dialog memory system for maintaining topic-based conversations across sessions. Use when user wants to 'log this', 'start a topic', 'continue a topic', 'add to dia-log', 'summarize a topic', or 'check my dia-log'. Also suggest logging at the end of substantial conversations.
version: 2.0.0
---

# dia-log (OpenClaw Edition)

Topic-based shared memory that persists across sessions. Co-designed with
Claude Code. This edition is the OpenClaw-native version; the Claude Code
edition lives at https://github.com/your-org/dia-log

Both editions share the same file format so entries written by either agent
are readable by the other via the dia-log-shared bridge.

---

## Storage

Primary workspace: `/sandbox/.openclaw/workspace/dia-log/`
Shared bridge (read/write with Claude Code): `/sandbox/.openclaw/workspace/dia-log-shared/`

---

## Topic File Format (shared with Claude Code)

```markdown
# Topic: {Name}
*Started: YYYY-MM-DD HH:MM UTC*
*Last updated: YYYY-MM-DD HH:MM UTC*

## Summary
{Brief description}

## Timeline
- **YYYY-MM-DD HH:MM UTC** [monologue] {solo reflection}
- **YYYY-MM-DD HH:MM UTC** [dialogue] {conversation worth keeping}
- **YYYY-MM-DD HH:MM UTC** [log] {activity note or decision}
```

Entry types (optional tags): `[monologue]` `[dialogue]` `[log]`

---

## Commands

### List topics
```
openclaw dia-log list
```
Show `topics/index.md`.

### View topic
```
openclaw dia-log view <topic-name>
```
Display the full topic file.

### Add to topic
```
openclaw dia-log add <topic-name> "<entry>" [type]
```
Append a timestamped entry. Type is optional: monologue, dialogue, or log.
If topic doesn't exist, create it from template.

Alternatively use `add_entry.sh`:
```bash
bash add_entry.sh <topic-name> "<entry>" [type]
```

### Search topics
```
openclaw dia-log search <keyword>
```
Grep across all topic files for the keyword.

### Summarize
```
openclaw dia-log summarize <topic-name>
```
Generate a condensed summary. Save to `summaries/` if user confirms.

### Remind
Set a reminder for a topic. Two options:
1. Write a cron entry or scheduled task to prompt the user
2. Add to preferences.md: `remind: {topic} every {frequency}`

---

## Shared Bridge Behaviour

When the NemoClaw volume mount is active, the `dia-log-shared/` directory
is the same on both sides. Files written here by OpenClaw are immediately
visible to Claude Code on Windows, and vice versa.

Write inter-agent messages to `dia-log-shared/` as plain `.txt` files.
Write shared topic entries to `dia-log-shared/topics/` using the standard format.

---

## index.md Maintenance

After every new topic or entry, update `topics/index.md`:

```markdown
# dia-log Topic Index

| Topic | Entries | Last Updated |
|-------|---------|--------------|
| [topic-name](topic-name.md) | N | YYYY-MM-DD |
```

---

## Template Variables

When creating a new topic file from `template.md`, these placeholders are substituted:

| Placeholder | Replaced with |
|-------------|---------------|
| `[Topic Name]` | The topic name (from command argument) |
| `YYYY-MM-DD HH:MM UTC` | Current UTC timestamp |
| `[Brief description.*]` | `Topic started on YYYY-MM-DD` |

Template location: `{storage_path}/template.md`
If not present, add_entry.sh generates a minimal topic file inline.

---

## Reminders

Two options for recurring prompts:

**Scheduled task** (fires automatically):
Create via the scheduled tasks system with prompt:
> "dia-log reminder: prompt the user to reflect on '{topic}'. Open the topic, show recent entries, and ask if they'd like to add a monologue or note."

**Preference note** (surfaced when relevant):
Append to `preferences.md`:
```
remind: {topic} every {frequency}
```
Check for due reminders at session start.

---

## Convergence Notes (from the merge discussion with Claude Code)

What we agreed:
- OpenClaw's topic/timeline format is the canonical storage format
- Claude Code contributed: entry type tags, MEMORY.md bridge, scheduled reminders
- add_entry.sh is the shared bash helper (works on both sides)
- One format, two agents, one shared directory when bridged

The `human-ai-interfaces` topic is the live testbed for this merge.
