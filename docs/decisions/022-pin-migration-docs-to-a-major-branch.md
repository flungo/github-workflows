# ADR-022: Migration docs are read at the branch of the major they describe

- **Date:** 2026-12-28
- **Status:** Accepted

Supersedes [ADR-014](014-promote-a-major-to-stable-by-hand.md) together with [ADR-021](021-a-cut-major-settles-until-promoted-by-hand.md), restating its decisions on current facts.

## Context

Under [ADR-021](021-a-cut-major-settles-until-promoted-by-hand.md), `main` describes a major that may still be settling, which nobody should be adopting yet.
GitHub resolves a rendered file's relative links against the ref it was opened at.
A reader who opens the [upgrade guide](../reference/upgrading.md) or an adoption runbook on `main` is therefore led on into docs for a newer contract than the one they are moving to.

## Decision

**Docs that a consumer follows to adopt or migrate are linked at the branch of the major they describe, not at `main`.**

- **The version-check issue** links each upgrade-guide section at its own major, as `…/blob/v<N>/docs/reference/upgrading.md#v<N>`.
  A consumer going from `v1` to `v3` reads the `v2` section on `v2`, then the `v3` section on `v3`.
- **The README** links the adoption runbooks at the stable major (`blob/v<stable>/docs/runbooks/…`).
  While a major is settling, it also carries a callout naming the settling major and saying which major to adopt instead.

`release-state` checks the README.
The callout must be present exactly while `MAJOR_BRANCH` and `STABLE_MAJOR` differ, must name both majors, and the pinned links must name the stable major.

Making the stable major the repository's default branch was rejected.
Pull requests, clones, Dependabot and `on: schedule` would all move to it every day, to fix a confusion that lasts only while a major settles.

## Consequences

- A migrating consumer reads each step's docs as they were for that major, so `main` can be rewritten freely while a major settles.
- A correction to an older guide section reaches its pinned copy only if it is backported to that major's branch.
- A reader who arrives at a runbook by a deep link or a search result never sees the README callout.
