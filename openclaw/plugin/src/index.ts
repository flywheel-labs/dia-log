/**
 * dia-log OpenClaw Plugin
 *
 * Exposes dia-log commands inside the NemoClaw/OpenClaw sandbox.
 * Reads/writes to /home/sandbox/dia-log/ which is mounted from
 * the host's ~/dia-log/ directory via the OpenShell filesystem policy.
 *
 * Note: OpenClaw plugin types are mirrored from the host SDK at runtime.
 * This file assumes the OpenClaw host process injects the SDK types.
 */

import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const STORAGE_PATH = path.join(os.homedir(), "dia-log");
const PREFERENCES_FILE = path.join(STORAGE_PATH, "preferences.md");

function getStoragePath(): string {
  if (!fs.existsSync(PREFERENCES_FILE)) {
    return STORAGE_PATH;
  }
  const prefs = fs.readFileSync(PREFERENCES_FILE, "utf-8");
  const match = prefs.match(/^storage_path:\s*(.+)$/m);
  if (match) {
    return match[1].trim().replace("~", os.homedir());
  }
  return STORAGE_PATH;
}

function ensureDirectories(storagePath: string): void {
  const dirs = [
    storagePath,
    path.join(storagePath, "monologues"),
    path.join(storagePath, "captains-log"),
    path.join(storagePath, "dialogues"),
    path.join(storagePath, "topics"),
    path.join(storagePath, "summaries"),
  ];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

function today(): string {
  return new Date().toISOString().split("T")[0];
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Append to today's captain's log */
function appendCaptainsLog(storagePath: string, note: string): string {
  const date = today();
  const logFile = path.join(storagePath, "captains-log", `${date}.md`);
  const header = `# Captain's Log — ${date}\n`;
  const entry = `\n## ${nowTime()} — ${note}\n\n---\n`;

  if (!fs.existsSync(logFile)) {
    fs.writeFileSync(logFile, header + entry);
  } else {
    fs.appendFileSync(logFile, entry);
  }
  return logFile;
}

/** Write a monologue entry */
function writeMonologue(storagePath: string, title: string, content: string): string {
  const slug = slugify(title);
  const filename = `${today()}-${slug}.md`;
  const filepath = path.join(storagePath, "monologues", filename);
  const frontmatter = `---\ndate: ${today()}\ntime: ${nowTime()}\ntype: monologue\ntopic: uncategorized\ntags: []\n---\n\n# ${title}\n\n${content}\n`;
  fs.writeFileSync(filepath, frontmatter);
  return filepath;
}

/** Write a dialogue entry */
function writeDialogue(storagePath: string, topic: string, content: string): string {
  const slug = slugify(topic);
  const filename = `${today()}-${slug}.md`;
  const filepath = path.join(storagePath, "dialogues", filename);
  const frontmatter = `---\ndate: ${today()}\ntime: ${nowTime()}\ntype: dialogue\ntopic: ${topic}\ntags: []\n---\n\n# ${topic}\n\n${content}\n`;
  fs.writeFileSync(filepath, frontmatter);
  return filepath;
}

/** List topics */
function listTopics(storagePath: string): string {
  const indexFile = path.join(storagePath, "topics", "INDEX.md");
  if (!fs.existsSync(indexFile)) {
    return "No topics yet. Use `/dia-log topic {name}` to create one.";
  }
  return fs.readFileSync(indexFile, "utf-8");
}

// Plugin command handler — called by OpenClaw when user runs /dia-log
export function handleCommand(args: string[]): string {
  const storagePath = getStoragePath();
  ensureDirectories(storagePath);

  const command = args[0] || "help";
  const rest = args.slice(1).join(" ");

  switch (command) {
    case "log":
      if (!rest) return "Usage: /dia-log log <note>";
      const logFile = appendCaptainsLog(storagePath, rest);
      return `Logged to ${logFile}`;

    case "monologue":
      const title = rest || `Monologue ${today()}`;
      return `Starting monologue: "${title}". Type your thoughts, then say 'save'.`;

    case "dialogue":
      const topic = rest || "conversation";
      return `Saving dialogue under topic: "${topic}". Provide the content to save.`;

    case "topic":
      if (rest === "list" || !rest) return listTopics(storagePath);
      const topicFile = path.join(storagePath, "topics", `${slugify(rest)}.md`);
      if (!fs.existsSync(topicFile)) return `Topic "${rest}" not found. Use /dia-log topic ${rest} add to create it.`;
      return fs.readFileSync(topicFile, "utf-8");

    case "preferences":
      if (!fs.existsSync(PREFERENCES_FILE)) return "No preferences file found. Run /dia-log from Claude Code first.";
      return fs.readFileSync(PREFERENCES_FILE, "utf-8");

    case "help":
    default:
      return [
        "dia-log commands:",
        "  /dia-log monologue [title]       — record a solo reflection",
        "  /dia-log log <note>              — append to today's captain's log",
        "  /dia-log dialogue [topic]        — save a dialogue entry",
        "  /dia-log topic [name|list]       — view or list topics",
        "  /dia-log summarize [topic]       — generate a summary",
        "  /dia-log remind [topic] [freq]   — set a reminder",
        "  /dia-log preferences             — view settings",
      ].join("\n");
  }
}
