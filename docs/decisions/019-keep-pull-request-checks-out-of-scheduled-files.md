# ADR-019: Keep pull request checks out of scheduled workflow files

- **Date:** 2026-12-28
- **Status:** Accepted

## Context

In a public repository, GitHub disables a workflow that has a `schedule` trigger once the repository has gone 60 days without activity ([GitHub's documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)).
It disables the whole **file**, so every other trigger in it stops too, and a new pull request does not switch it back on.

The documented `markdown-links.yml` caller put `pull_request`, `push`, `schedule` and `workflow_dispatch` in one file, because the reusable workflow selects its job by event.
A quiet repository therefore lost its required `markdown-links / internal` check along with the sweep, and its next pull request waited forever on a context that never reported.
That happened in `claude-plugins` and `terraform-github`, and this repository's own `ci.yml` had the same shape.

## Decision

A workflow file that reports a pull request check carries no `schedule` trigger.
Where one reusable workflow serves both, the caller is two files: one with `pull_request` and `push`, one with `schedule` and `workflow_dispatch`.

Both files keep the same caller job ID — the reusable workflow's filename, per [ADR-010](010-caller-job-ids-match-the-workflow-filename.md) — so every context keeps its name and no branch protection rule changes.
For `markdown-links.yml` that is the whole change, because its jobs already select themselves by event.
This repository's scheduled self-CI moves out of `ci.yml` into `self-scheduled.yml`.

## Consequences

### Positive

- A required check can no longer be switched off by inactivity, whatever happens to the scheduled work.
- No reusable workflow, input or context changes, so it is non-breaking on `v2`.

### Negative — trade-offs

- An adopter keeps two caller files for `markdown-links.yml`.
- GitHub indexes a workflow with only `schedule` and `workflow_dispatch` once it is on the default branch, so the sweep's caller cannot be dispatched before the adopting pull request merges.
- The scheduled half is still disabled after 60 quiet days; [ADR-020](020-switch-inactivity-disabled-workflows-back-on.md) is what switches it back on.
