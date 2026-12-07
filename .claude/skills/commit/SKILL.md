---
name: commit
description: Write and create a git commit in this repository. Use whenever a commit is requested — "commit this", "커밋해줘", staging and committing work, amending a message, or splitting changes into commits. Covers the repo's Conventional Commits format (which no hook enforces, so it must be self-checked), the English-only rule, what belongs in a commit body, and the paths that must never be staged.
---

# Committing in this repository

## Non-negotiable rules

1. **English only.** Subject and body are written in English, even when the
   conversation is in another language.
2. **Conventional Commits**, per `.commitlintrc.json`
   (`@commitlint/config-conventional`). **Nothing checks this automatically — you
   are the check.** `.husky/commit-msg` exists but does not run: `/etc/gitconfig`
   sets `core.hooksPath` to git-defender's hook directory machine-wide, `.husky/_/`
   was never installed, and commitlint is not installed either. Re-read the message
   against the Format section below before committing. Do not repoint
   `core.hooksPath` — a security tool owns it.
3. **AI attribution is allowed.** A `Co-Authored-By: Claude <noreply@anthropic.com>`
   trailer is fine when Claude did the work. Keep it as a trailer at the end, after a
   blank line, so commitlint still parses the message. Do not pass `--author` — the
   commit is authored by the repository's configured git user and the trailer records
   the assistance.
4. **Never disable hooks.** No `--no-verify`, no `-c core.hooksPath=/dev/null`.
   The hooks that do run here are git-defender's (secret scanning, etc.) and they
   must stay on.

## Format

```
<type>(<optional scope>): <subject>

<optional body>

<optional footer>
```

- **type** — one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`,
  `build`, `ci`, `chore`, `revert`.
- **subject** — imperative mood ("add", not "added"/"adds"), lowercase first letter,
  no trailing period, ≤ 72 characters (commitlint's hard limit is 100).
- **body** — wrap at 100 characters per line (commitlint `body-max-line-length`).
  Separate from the subject with a blank line.

Pick the type by what the change does to the product, not by which files moved.
Deleting a file to replace a feature is still `feat` or `refactor`, not `chore`.

## What the body is for

Explain **why**, and record anything a future reader could not reconstruct from the
diff: a measured number, a constraint discovered the hard way, a behaviour that
looks wrong but is intentional.

Do not narrate the file list — the diff already shows it. Do not include status
updates, next steps, or anything addressed to a person reading the conversation.

Good:

```
fix: separate overlapping diagram edges with fixed connection points

Orthogonal routing removes X-shaped crossings but leaves two edges on the
same path, drawn as a single visible line. exitX/entryX pin different
connection points so the runs stay apart.

Edges that change rank also need explicit waypoints; without them both
descend through the same vertical channel.
```

Bad:

```
chore: update files

Updated figures.mjs, build.mjs and render.mjs. Also fixed some things.
```

## Before committing

1. `git status --short` and `git diff --cached --name-only` — read what is actually
   staged.
2. **This repository is a public GitHub Pages site.** Everything committed here is
   world-readable. `/temp` — where AWS customer case notes were kept — is in
   `.gitignore`, but `.gitignore` only covers what it names, so read the staged
   list rather than trusting it:

   ```bash
   git diff --cached --name-only
   ```

3. Do not commit `.env`, credentials, `.claude/settings.local.json`, or anything
   under a path that looks like a secret store.
4. Generated diagram output (`astro-prototype/public/diagrams/`,
   `src/generated/`) is deliberately ignored — CI regenerates it with draw.io.
   Do not add it, even with `-f`.
5. If the working tree mixes unrelated changes, stage and commit them separately
   rather than writing one vague message.

## Branching

Commit on a feature branch, never directly on `master`. `release` is the deploy
branch — do not commit there by hand.

If the current branch is `master`, create a branch first.

## Writing the message

Use a heredoc so the body keeps its line breaks:

```bash
git commit -F - <<'MSG'
feat: add tag browsing and Pagefind search

...
MSG
```

Then confirm the result:

```bash
git log --oneline -1
git status --short
```
