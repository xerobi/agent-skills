---
name: xerobi-writing-guidelines
description: Review docs/prose for Writing Guidelines compliance. Use when asked to "review my docs", "check writing style", "audit prose", "review docs voice and tone", or "check this page against the writing handbook".
license: MIT
metadata:
  author: xerobi-labs
  version: "1.0.0"
  argument-hint: <file-or-pattern>
---

# Writing Guidelines

Review files for compliance with Writing Guidelines.

## How It Works

1. Read the bundled guidelines at [references/command.md](references/command.md). Do not fetch rules from the network.
2. Read the specified files (or prompt the user for files or a pattern)
3. Check against all rules in the guidelines. Where they say `$ARGUMENTS`, use the files the user asked to review
4. Output findings in the terse `file:line` format the guidelines define
