#!/bin/bash
# dia-log add_entry.sh
# Adds a timestamped entry to a topic file without needing Claude.
# Works for Claude Code users and OpenClaw users on any platform.
#
# Usage:
#   ./add_entry.sh <topic-name> "<entry text>" [monologue|dialogue|log]
#
# Examples:
#   ./add_entry.sh reflections "Started reading a new book on systems thinking" monologue
#   ./add_entry.sh project-alpha "Decided to use PostgreSQL over SQLite" log
#   ./add_entry.sh human-ai-interfaces "Discussed search API options" dialogue

set -euo pipefail

TOPIC="${1:-}"
ENTRY="${2:-}"
TYPE="${3:-}"

# Usage check
if [ -z "$TOPIC" ] || [ -z "$ENTRY" ]; then
  echo "Usage: $0 <topic-name> \"<entry text>\" [monologue|dialogue|log]"
  echo ""
  echo "Entry types (optional):"
  echo "  monologue  — solo reflection"
  echo "  dialogue   — conversation worth keeping"
  echo "  log        — activity note or decision"
  exit 1
fi

# Validate type if provided
if [ -n "$TYPE" ] && [[ ! "$TYPE" =~ ^(monologue|dialogue|log)$ ]]; then
  echo "Warning: Unknown entry type '$TYPE'. Valid types: monologue, dialogue, log."
  echo "Proceeding with custom type tag."
fi

# Validate topic name (no path traversal, no special chars)
if [[ "$TOPIC" =~ [/\\\ ] ]]; then
  echo "Error: Topic name must not contain slashes or spaces. Use hyphens instead."
  echo "  Bad:  'my project'  or  '../secrets'"
  echo "  Good: 'my-project'  or  'human-ai-interfaces'"
  exit 1
fi

# Resolve storage path from preferences.md or default to ~/dia-log
STORAGE_PATH="$HOME/dia-log"
PREFS="$STORAGE_PATH/preferences.md"
if [ -f "$PREFS" ]; then
  CUSTOM=$(grep "^storage_path:" "$PREFS" | awk '{print $2}' | tr -d '[:space:]')
  if [ -n "$CUSTOM" ]; then
    STORAGE_PATH="${CUSTOM/#\~/$HOME}"
  fi
fi

TOPIC_DIR="$STORAGE_PATH/topics"
TOPIC_FILE="$TOPIC_DIR/${TOPIC}.md"
TEMPLATE="$STORAGE_PATH/template.md"
INDEX="$TOPIC_DIR/index.md"
TIMESTAMP=$(date -u "+%Y-%m-%d %H:%M UTC")
TODAY=$(date -u "+%Y-%m-%d")

# Ensure topics directory exists
mkdir -p "$TOPIC_DIR" || {
  echo "Error: Could not create topics directory at '$TOPIC_DIR'"
  echo "Check permissions or update storage_path in preferences.md"
  exit 1
}

# Create topic file from template if it doesn't exist
if [ ! -f "$TOPIC_FILE" ]; then
  if [ -f "$TEMPLATE" ]; then
    cp "$TEMPLATE" "$TOPIC_FILE"
    sed -i "s/\[Topic Name\]/$TOPIC/g" "$TOPIC_FILE"
    sed -i "s/YYYY-MM-DD HH:MM UTC/$TIMESTAMP/g" "$TOPIC_FILE"
    sed -i "s/\[Brief description.*\]/Topic started on $TODAY/g" "$TOPIC_FILE"
  else
    cat > "$TOPIC_FILE" << EOF
# Topic: $TOPIC
*Started: $TIMESTAMP*
*Last updated: $TIMESTAMP*

## Summary
Topic started on $TODAY.

## Timeline
EOF
  fi
  echo "Created new topic: $TOPIC"

  # Initialize or update index
  if [ ! -f "$INDEX" ]; then
    cat > "$INDEX" << 'INDEXEOF'
# dia-log Topic Index

| Topic | Entries | Last Updated |
|-------|---------|--------------|
INDEXEOF
  fi
  echo "| [$TOPIC](${TOPIC}.md) | 1 | $TODAY |" >> "$INDEX"
else
  # Update entry count and last updated in index
  if [ -f "$INDEX" ]; then
    # Increment entry count for this topic (arithmetic via awk, not subshell-in-sed)
    awk -v topic="$TOPIC" -v today="$TODAY" '
      $0 ~ "\\[" topic "\\]" {
        match($0, /\| ([0-9]+) \|/, arr)
        n = arr[1] + 1
        sub(/\| [0-9]+ \| [0-9-]+ \|/, "| " n " | " today " |")
      }
      { print }
    ' "$INDEX" > "${INDEX}.tmp" && mv "${INDEX}.tmp" "$INDEX" || true
  fi
fi

# Build the entry line with optional type tag
if [ -n "$TYPE" ]; then
  ENTRY_LINE="- **$TIMESTAMP** [$TYPE] $ENTRY"
else
  ENTRY_LINE="- **$TIMESTAMP** $ENTRY"
fi

# Append entry to timeline
echo "$ENTRY_LINE" >> "$TOPIC_FILE" || {
  echo "Error: Could not write to '$TOPIC_FILE'"
  exit 1
}

# Update last updated timestamp
sed -i "s/\*Last updated: .*\*/*Last updated: $TIMESTAMP*/" "$TOPIC_FILE"

echo "Added${TYPE:+ [$TYPE]} entry to topic '$TOPIC'"
echo "  File: $TOPIC_FILE"
