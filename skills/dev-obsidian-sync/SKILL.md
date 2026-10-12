---
name: dev-obsidian-sync
description: Documents the session in the Obsidian vault (second brain) — a note per TOPIC under Projects/<project>/ plus a short entry in today's Daily Note. Use at the end of a relevant session (architecture decision, hard bug, integration, tooling setup) or when the user asks for "/dev-obsidian-sync", "/obsidian-sync", "documenta no Obsidian", "save to Obsidian", "salva no segundo cérebro".
metadata:
  bundle: core
  tags: "obsidian, knowledge-management, documentation"
---

# Obsidian Sync

Writes the session's knowledge to the Obsidian vault, following `insight-harness/global/OBSIDIAN.md`.

## Configuration

- **VAULT:** `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind` (note: "obsedian" with an "e").
- **Project folder:** the one named in the project's `AGENTS.md`, section "Knowledge management".
  If none, use `{VAULT}\Projects\<project folder name>\`.
- **Daily Note:** `{VAULT}\Daily Notes\<today YYYY-MM-DD>.md`.
- **Language:** write in the project's working language (the language of its `AGENTS.md`).
  International/client projects → English. InsightEsfera projects → Brazilian Portuguese.

If the VAULT does not exist, **tell the user and stop**. Never create a vault from scratch.

## When to use

Only for relevant sessions: technical decision, costly bug, integration, schema change, deploy, large
refactor, tooling setup. Skip typos, simple CSS tweaks, questions answered without code.
Golden rule: if you would not look this up a month from now, do not document it.

## Steps

### 1. Gather the content (only what actually happened)
- Session goal and problem solved
- Deliverables / changes
- Technical decisions with the why and the discarded alternatives
- Problems and fixes
- Next steps
- New lessons (`docs/lessons.md`, if the project has one)

### 2. Note per TOPIC (main output)
Name it by subject, **never by date** (`Workspace folder in InsightEsfera.md`, not `Session 2026-10-10.md`).

- Look (Glob) for an existing note on the same topic in the project folder.
  - **Exists** → update it: bump `updated:` and add what is new to each section. Never delete history.
  - **Does not exist** → create it from the template below (create the project folder if missing).

```markdown
---
tags: [<project>, <layer>, <domain>]
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
project: <project>
status: active
---

# <Descriptive title>

## 🎯 Goal
## 📋 What Was Done
## 🧭 Technical Decisions
### Decision: <title>
**Context**: ... **Solution**: ... **Trade-offs**: ...
## 🔗 Related
- [[Related note]]
## 📎 References
## ⏭️ Next Steps
- [ ] ...
```

(For Portuguese projects, use the same structure with the headings from `global/OBSIDIAN.md`.)

### 3. Daily Note entry (short)
- **Exists** → APPEND a block `## 💻 <Project> — <topic>` with 2-4 lines and the wikilink `[[<Note title>]]`.
  **Never** overwrite existing content.
- **Does not exist** → create it with frontmatter `date` + `tags: [daily]`, title `# <YYYY-MM-DD>`
  and the block above. Leave an empty `## 🌙 Personal Reflection` section at the end for the user.

### 4. Confirm
Report: topic note **created** or **updated** (full path) and whether the Daily Note was created or
appended to.

## Rules
- Do not invent: record only what happened in the session.
- **No secrets** (keys, tokens, passwords) in any note.
- **Client projects** (the `AGENTS.md` mentions confidentiality): record learnings and decisions in
  general terms; no client code, data, documents or internal names.
- Link notes with wikilinks `[[Title]]`; lowercase tags, from general to specific.
