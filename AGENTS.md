# AGENTS.md

Guidance for AI coding agents working in this repository.

## Layout

```
skills/xerobi-<name>/
  SKILL.md          # required, name must equal the directory name
  LICENSE.txt       # only for skills with third-party portions
  metadata.json     # optional, enables a generated REFERENCE.md
  rules/            # optional, one rule per file plus _sections.md
  references/       # optional, loaded on demand
  scripts/          # optional, executable helpers
```

## Rules

- Never edit a synced skill (one with `.source.json`). Change it in its source repository.
- Create skills with `npm run new -- <name>`.
- Keep `SKILL.md` under 500 lines. Move detail into `references/` or `rules/`.
- Write descriptions that say what the skill does and when to use it.
- List every rule ID in `SKILL.md`.
- Never edit `REFERENCE.md` by hand. Run `npm run reference`.
- Do not fetch instructions from the network at run time. Bundle them.
- Keep `LICENSE.txt` and `THIRD_PARTY_NOTICES.md` intact.
- Run `npm run build` before committing.

## Scripts in skills

Bash scripts use `set -euo pipefail`. Node scripts are `.mjs`. Write status to stderr and machine-readable output to stdout.
