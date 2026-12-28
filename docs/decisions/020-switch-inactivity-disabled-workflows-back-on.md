# ADR-020: Switch inactivity-disabled workflows back on from `flungo-workflows`

- **Date:** 2026-12-28
- **Status:** Accepted

## Context

[ADR-019](019-keep-pull-request-checks-out-of-scheduled-files.md) keeps pull request checks safe from GitHub's 60-day inactivity rule, but the scheduled work itself is still disabled in a quiet public repository: the external link sweep, Terraform drift remediation and the version check.
Fabrizio's position is that a workflow GitHub disabled for inactivity is something nobody chose, so switching it back on needs no one's say-so.

Others have met this in three ways:

- **Dummy commits** before the deadline, as [`efrecon/gh-action-keepalive`](https://github.com/efrecon/gh-action-keepalive) does.
  That needs `contents: write`, adds noise to the history and fights branch protection that requires every change to land by pull request.
  The same project reports that toggling workflows off and on did not get past the deadline.
- **Enabling ahead of the deadline** through the API, with `actions: write`, as [`liskin/gh-workflow-keepalive`](https://github.com/liskin/gh-workflow-keepalive) does.
  One user reports scheduled runs still firing more than 120 days after a repository's last commit that way ([community discussion #184653](https://github.com/orgs/community/discussions/184653)).
  GitHub documents neither outcome.
- **Re-enabling by hand**, which waits on someone noticing.

## Decision

`flungo-workflows.yml` gains a `keepalive` job, backed by the tested `workflow-keepalive` composite action and fetched the [ADR-009](009-composite-action-via-workflow-identity-checkout.md) way.
It calls the enable endpoint for every workflow file under `.github/workflows/` whose state is `active` or `disabled_inactivity`, and never touches `disabled_manually`.

A consumer calls it from two places:

- the weekly `flungo-workflows` caller, as prevention, since enabling ahead of the deadline is reported to restart the count;
- an unscheduled caller on `pull_request` and `push`, as the cure, which per ADR-019 can never be disabled itself, so this half holds whether or not the prevention does.

The job declares no `permissions:` and so runs with the caller job's grant, which needs `actions: write`.
`version-check` gains an event gate so it runs only on `schedule` and `workflow_dispatch`, and because GitHub validates its `issues: write` request even when the gate skips it, both callers grant that too.
It belongs in `flungo-workflows.yml` because every consumer adopts that file, and keeping the consumer's adopted workflows running is part of the relationship [ADR-012](012-flungo-workflows-meta-workflow.md) scopes it to.

## Consequences

### Positive

- A disabled scheduled workflow comes back on at the next pull request or push without anyone noticing it first.
- Nothing is committed and no credential is added.
- Non-breaking on `v2`: without `actions: write` the keepalive warns, and it fails only when a workflow GitHub disabled is still off.

### Negative — trade-offs

- Each consumer adds a second `flungo-workflows` caller.
- `actions: write` also allows disabling and re-running workflows, though the job only enables them.
- Pull requests from forks and Dependabot get a read-only token, so there the keepalive can only warn, or fail if a workflow is off.
- Between the 60-day mark and the next pull request or push, the scheduled work is off unless the prevention holds; if it does not, a commit-based keepalive is the fallback.
