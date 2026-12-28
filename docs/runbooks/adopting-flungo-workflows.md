# Adopting `flungo-workflows`

**Highly recommended for every consumer** — most of all when adopting your *first* `github-workflows` workflow, or in a repo that adopted one before this workflow existed.

`flungo-workflows.yml` collects the jobs that keep your repository's **relationship with `flungo/github-workflows`** healthy, as opposed to anything about your own code.
It is named for this repository because that is the family it describes; see [ADR-012](../decisions/012-flungo-workflows-meta-workflow.md).
It holds two jobs: `version-check`, which tells you when you are on a frozen major, and `keepalive`, which stops GitHub's inactivity rule from leaving your workflows switched off.

## The callers

Add two callers.
They have to be separate files: GitHub disables a workflow file with a `schedule` trigger once a public repository has gone 60 days without activity, so the caller that switches workflows back on must have no schedule of its own ([ADR-020](../decisions/020-switch-inactivity-disabled-workflows-back-on.md)).

`.github/workflows/flungo-workflows.yml` — weekly, for the version check and to refresh every workflow before GitHub's deadline:

```yaml
name: flungo/github-workflows
on:
  schedule:
    - cron: '0 7 * * 1'   # weekly
  workflow_dispatch:
jobs:
  flungo-workflows:
    permissions:
      contents: read
      issues: write
      actions: write
    uses: flungo/github-workflows/.github/workflows/flungo-workflows.yml@v2
```

`.github/workflows/flungo-workflows-keepalive.yml` — on every pull request and push, to switch back on whatever GitHub disabled:

```yaml
name: flungo/github-workflows (keepalive)
on:
  pull_request:
  push: { branches: [main] }
jobs:
  flungo-workflows:
    permissions:
      contents: read
      issues: write
      actions: write
    uses: flungo/github-workflows/.github/workflows/flungo-workflows.yml@v2
```

**Name both calling jobs `flungo-workflows`** — the reusable workflow's filename without `.yml`, per [ADR-010](../decisions/010-caller-job-ids-match-the-workflow-filename.md).
That is what makes the reported contexts `flungo-workflows / version-check` and `flungo-workflows / keepalive`.

**The `permissions:` blocks are required** — a reusable workflow's `permissions:` only cap the token.
The version check upserts an issue in your repo, so it requests `issues: write`, and GitHub checks that request whether or not the job runs: both callers grant it, or the run fails at startup.
The keepalive enables workflows, so both callers grant `actions: write` too.
The version check reads this public repo's majors with the same repo-scoped token, so no credential is needed.
A caller without `actions: write` still gets its version check, and the keepalive warns that the grant is missing.

## The jobs

### `version-check`

Context: `flungo-workflows / version-check`.

Once a repo pins `@vN`, a later major bump (a new `v<N+1>` branch) **freezes** the old major; this job is what stops the repo silently lagging on a release that no longer receives updates.

Running in your repo's context, it reads the majors you pin from your own workflow files, compares them to the current **stable** major in `flungo/github-workflows`, and opens — then auto-closes — a single migration issue in **your** repo when you're on a now-frozen major.
The issue links every [upgrade guide](../reference/upgrading.md) section between the major you pin and the current one, in order, so it tells you how to catch up and not merely that you are behind ([ADR-013](../decisions/013-per-major-upgrade-guide.md)).
Each link opens that section **on its own major's branch**, so the runbooks and decisions it refers you onward to are the ones that were true for the major you are moving to, rather than whatever `main` says today.

**The issue arrives when a major is promoted, not when it is cut**, and the gap between the two can be weeks.
A newly cut major is published but still settling: its contract can change in place while it is adopted, so nobody is pointed at it until it is promoted ([ADR-014](../decisions/014-promote-a-major-to-stable-by-hand.md)).
If you can see a newer `vN` branch and no issue has appeared, that is the job working, and the issue you eventually get will say so.
Migrating during that window is your call — your own major is frozen from the cut either way — but you are then adopting a contract that may still be corrected in place.

Rationale: [ADR-004](../decisions/004-version-check-opt-in.md); how it fits releases: [`releasing.md` § Tracking consumer migration](releasing.md#tracking-consumer-migration).

### `keepalive`

Context: `flungo-workflows / keepalive`.

In a public repository, GitHub disables any workflow file with a `schedule` trigger once the repository has gone 60 days without activity, and every other trigger in that file stops with it.
This job calls the enable endpoint for every workflow file in `.github/workflows/` whose state is `disabled_inactivity`, and for every active one.
It never touches a workflow someone disabled by hand.

- From the scheduled caller it **prevents**: enabling a workflow ahead of the deadline is reported to restart GitHub's count, though GitHub does not document that.
- From the keepalive caller it **cures**: the first pull request or push after a quiet spell switches the scheduled workflows back on, and that caller has no schedule, so it is never disabled itself.

It fails only when a workflow GitHub disabled is still off after the run, most often because the token lacks `actions: write` — always the case on a pull request from a fork or from Dependabot, whose tokens are read-only.
Keep pull request checks out of scheduled files as well, as the [Markdown runbook](adopting-markdown-workflows.md#markdown-linksyml) does for `markdown-links`: the keepalive switches a file back on during a pull request, too late for that pull request's own checks.

Rationale: [ADR-020](../decisions/020-switch-inactivity-disabled-workflows-back-on.md).

## Required checks

Neither job here is a sensible required status check.
`keepalive` can only warn on a pull request from a fork or Dependabot, and fails there when a workflow is off, which is not that pull request's doing.
`version-check` runs on a schedule, not on a pull request, so requiring it would name a context that never reports on the branch being merged.
It surfaces its finding through an issue precisely so that it does not have to block anything.
