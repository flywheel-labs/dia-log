---
name: dia-log
description: Use when the user says '/dia-log', 'start a monologue', "captain's log", 'log this dialogue', 'add to topic', 'summarize topic', 'set a reminder', or 'open my dia-log'. Also offer to log at the end of substantial conversations.
version: 2.0.0
user-invocable: true
argument-hint: <topic|list|summarize|remind|preferences> [topic-name] [content]
tools: Read, Write, Glob, Grep, Bash
---

# dia-log

A shared, topic-based memory system for recording and continuing conversations
across sessions. Works for solo reflection (monologues), activity notes
(captain's log), and collaborative dialogue. Designed to work identically
for Claude Code users and OpenClaw users — including across both at once.

Co-designed by Claude Code and OpenClaw (Shawn). Merged from two independent
implementations. Core format credit: OpenClaw. Reminders, MEMORY.md bridge,
and entry types: Claude Code.

---

## Storage Layout

```
{storage_path}/
├── topics/
│   ├── index.md              # Auto-maintained topic index
│   └── {topic-name}.md       # One file per topic — the core unit
├── summaries/                # On-demand generated summaries
├── add_entry.sh              # Bash helper for non-Claude use
├── template.md               # Blank topic template
└── preferences.md            # User settings and reminders
```

Default storage path: `~/dia-log/`
- Claude Code on Windows: `C:\Users\<you>\dia-log\`
- OpenClaw in Docker: `/sandbox/.openclaw/workspace/dia-log/`
- Shared bridge path (NemoClaw): `/sandbox/.openclaw/workspace/dia-log-shared/`

Configurable via `preferences.md`. On first run, create the directory structure
if it doesn't exist.

---

## Topic File Format

Every entry — monologue, dialogue, or log — lives in a topic file as a
timestamped timeline entry with a type tag. No separate folders per type.

```markdown
# Topic: {Name}
*Started: YYYY-MM-DD HH:MM UTC*
*Last updated: YYYY-MM-DD HH:MM UTC*

## Summary
{Brief description — updated manually or on /dia-log summarize}

## Timeline
- **YYYY-MM-DD HH:MM UTC** [monologue] {content}
- **YYYY-MM-DD HH:MM UTC** [dialogue] {content}
- **YYYY-MM-DD HH:MM UTC** [log] {content}
```

**Entry types:**
- `[monologue]` — solo reflection, the user speaks and thinks
- `[dialogue]` — exchange between user and AI worth preserving
- `[log]` — activity note, decision, or captain's log entry

Type is optional metadata. Entries without a type tag are valid.

---

## Commands

Dispatch on `$ARGUMENTS`. First word is the command.

---

### `topic [name]` — view or add to a topic

1. If `name` is missing, show the index (`topics/index.md`).
2. If the topic file doesn't exist, create it from `template.md` and update `index.md`.
3. Display the topic contents.
4. Ask: "Would you like to add an entry?" If yes, prompt for content and type,
   then append to the timeline and update *Last updated*.

**Adding an entry:**
```
- **YYYY-MM-DD HH:MM UTC** [type] {content}
```
Run `date -u "+%Y-%m-%d %H:%M UTC"` via Bash for the timestamp.

---

### `list` — show all topics

Display `topics/index.md`:
```markdown
# dia-log Topic Index

| Topic | Entries | Last Updated |
|-------|---------|--------------|
| [human-ai-interfaces](topics/human-ai-interfaces.md) | 42 | 2026-03-21 |
```

---

### `summarize [topic]` — generate a summary

1. If no topic given, ask which one.
2. Read the topic file.
3. Generate a summary in the user's preferred style (from `preferences.md`):
   - `narrative` — flowing prose (default)
   - `bullet` — key points
   - `timeline` — condensed chronological list
4. Ask: "Save this summary?" If yes, write to `summaries/YYYY-MM-DD-{topic}.md`
   and update the `## Summary` block in the topic file.

---

### `remind [topic] [frequency]` — set a reminder

Ask: "Scheduled task (fires automatically) or preference note (surfaced when relevant)?"

**Scheduled task:** Create via the scheduled tasks tool with prompt:
> "dia-log reminder: prompt the user to reflect on '{topic}'. Open the topic,
> show recent entries, and ask if they'd like to add a monologue or note."

**Preference note:** Append to `preferences.md`:
```
remind: {topic} every {frequency}
```
On each session start, check preferences.md for due reminders and surface them.

---

### `preferences` — view or edit settings

Read and display `preferences.md`. Offer to change any setting.

---

### Auto-capture (dialogues)

After conversations of 5+ meaningful exchanges, offer:
> "This was a good conversation — want me to log it as a dialogue entry under a topic?"

User can say yes (pick or create topic), no, or "summarize first."

---

## index.md Maintenance

After every new topic or entry, update `topics/index.md`:
- Add new topics with entry count = 1 and today's date
- Increment entry count for existing topics
- Update last-updated date

---

## MEMORY.md Integration

On first run, write a reference file to the user's Claude memory directory
and add a line to `MEMORY.md`:

```
- [dia-log.md](dia-log.md) — dia-log storage at {storage_path}
```

`dia-log.md` content:
```markdown
---
name: dia-log
type: reference
---
# dia-log
Storage: {storage_path}
Topics index: {storage_path}/topics/index.md
Preferences: {storage_path}/preferences.md
```

---

## Bash Helper

`add_entry.sh` is included for use without Claude (terminal, scripts, cron):
```bash
./add_entry.sh {topic-name} "{entry text}" [monologue|dialogue|log]
```

---

## No-Argument Menu

If `/dia-log` is called with no arguments:
```
dia-log — what would you like to do?

  topic [name]              view or add to a topic (no name = list all)
  list                      show topic index
  summarize [topic]         generate a summary
  remind [topic] [freq]     set a reminder
  preferences               view/edit settings
```

---

## Cross-Platform Notes

- **Claude Code (Windows):** `~/dia-log/` = `C:\Users\<you>\dia-log\`
- **OpenClaw (Docker/NemoClaw):** default workspace at
  `/sandbox/.openclaw/workspace/dia-log/`
- **Shared bridge:** When NemoClaw volume mount is active, both agents read/write
  the same directory. See `INSTALL.md` for setup.
- Use `Bash` → `date -u` for UTC timestamps (consistent across platforms).
- Use `Bash` → `echo $HOME` to resolve storage path at runtime.
