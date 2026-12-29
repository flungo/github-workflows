# Plan: contribute the mdformat-sembr fixes upstream

One-time procedure; retire this file once every item below is done or declined.
The decision it serves is [ADR-017](../decisions/017-keep-home-grown-sembr-tooling-over-mdformat-sembr.md).

## What was contributed

Three bug fixes against [mdformat-sembr](https://github.com/bugrasan/mdformat-sembr) `v0.2.0`, each with tests, and two design changes raised as issues.
All three fixes are released in [`v0.3.0`](https://github.com/bugrasan/mdformat-sembr/blob/main/CHANGELOG.md) (PyPI, 2026-12-15):

| Item | What it asks for | Upstream state |
| --- | --- | --- |
| [Pull request 1](https://github.com/bugrasan/mdformat-sembr/issues/1) | A sentence that opens with a link, image, code span or non-ASCII capital starts a new line | Merged, with follow-up `0d31698`; released in 0.3.0 |
| [Pull request 2](https://github.com/bugrasan/mdformat-sembr/issues/2) | `**A bold lead-in.** The rest.` breaks after the `**`, an existing break there is kept, and `closing_punct` accepts curly quotes and combinations | Merged; released in 0.3.0 |
| [Pull request 3](https://github.com/bugrasan/mdformat-sembr/issues/3) | A hard break, and the whitespace around it, is kept rather than collapsed, so mdformat no longer refuses the file | Merged, with follow-ups `b7104da` and `83827f7`; released in 0.3.0 |
| [Pull request 6](https://github.com/bugrasan/mdformat-sembr/issues/6) | `__version__` reports the installed version | Declined for its five build-time packages; replaced by `811a13b`, which reads the version back from `pyproject.toml`; released in 0.3.0 |
| [Issue 4](https://github.com/bugrasan/mdformat-sembr/issues/4) | An insert-only mode that breaks after each sentence and leaves the paragraph's other line breaks alone | Open, in the backlog; no maintainer decision |
| [Issue 5](https://github.com/bugrasan/mdformat-sembr/issues/5) | A structural initialism guard, and `abbreviations` that extend the default list rather than replace it | Open; [pull request 13](https://github.com/bugrasan/mdformat-sembr/pull/13), from another contributor, adds the guard and the month and weekday abbreviations but keeps the replacing behaviour; no review yet |

0.3.0 also fixes defects the series did not report: a moved break no longer turns the rest of a paragraph into a list, heading or other block (escaped instead, as mdformat escapes its own lines), formatting twice gives the same result, the plugin no longer changes whitespace inside code spans, link titles or inline HTML, and link masking runs in linear time.
The maintainer records the design in `docs/arch-decisions.md` and the known open cases in `docs/edge-cases.md`, both in the upstream repository.

## Where upstream lives

GitHub is the plugin's home since 2026-12-14, and the Codeberg repository is archived: Codeberg's terms of use exclude projects that mostly consist of AI-generated code, which the maintainer's ADR-010 gives as the reason.
GitHub issues and pull requests 1 to 11 recreate the Codeberg ones under the same numbers, so a number in this plan or in ADR-017 names the same item on either forge.

The series was submitted from the fork `flungo/mdformat-sembr` on Codeberg; the same branches also sit on the GitHub fork of the same name.
Further contributions go to GitHub, from the GitHub fork.

## Measured against this repository and `claude-plugins`

With mdformat 1.0.0, mdformat-gfm and mdformat-frontmatter, `--sembr-min-chars 1`, and the plugin's effect isolated by diffing against plain mdformat's output, over every Markdown file outside `fixtures/` on 2026-12-29:

| Repository | 0.2.0 | 0.3.0 |
| --- | --- | --- |
| `github-workflows` | 335 lines removed, 161 added | 19 removed, 14 added |
| `claude-plugins` | 502 removed, 243 added | 20 removed, 10 added |

What 0.3.0 still changes falls into two groups:

- **Joins.**
  Every remaining removal is an existing break joined back: a sentence that opens with a lowercase name (`lychee`, `globby`, `git`, `v3`), a clause-level break, or a sentence end inside a quote within emphasis (`*"…"*`), which `closing_punct` is off for.
  An insert-only mode (issue 4) would leave all of them alone.
- **New breaks.**
  The rest are breaks after a bold lead-in followed by a link or a code span, such as ``**Advancement is automatic.** [`release.yml`](…) runs …``.
  These are correct, and `sembr_check.py` does not flag them: it misses a sentence that opens with a link after an emphasis closer.

## What remains

1. Decide how to move issue 4, the remaining condition in ADR-017: wait for the maintainer, or offer the keep-breaks pull request that the issue's thread already sketched (one mechanism recording each break's indentation, with insert-only as one setting of it).
2. Decide whether to support pull request 13 on issue 5 and ask for additive abbreviations alongside it.
3. Close the checker's gap above, and reflow the lines it would then flag in the repositories that adopt the check.
4. When issue 4 is released or declined, re-evaluate `reflow.py` as ADR-017 says, record the outcome in ADR-017's status line, and retire this plan.

Anything posted upstream waits for Fabrizio's go-ahead.

## Status

- [x] Sentence-start fix submitted, merged and released — pull request 1
- [x] Emphasis-closer fix submitted, merged and released — pull request 2
- [x] Hard-break fix submitted, merged and released — pull request 3
- [x] Insert-only mode proposed — issue 4
- [x] Initialism guard proposed — issue 5
- [ ] Re-evaluation trigger in ADR-017 either met or closed — three fixes released; insert-only mode still open
