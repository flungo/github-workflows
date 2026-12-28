# ADR-021: A cut major settles until it is promoted to stable by hand

- **Date:** 2026-12-28
- **Status:** Accepted

Supersedes [ADR-014](014-promote-a-major-to-stable-by-hand.md) together with [ADR-022](022-pin-migration-docs-to-a-major-branch.md), restating its decisions on current facts.

## Context

Cutting a major is one reviewed edit to `MAJOR_BRANCH` in `release.yml` ([ADR-003](003-version-via-moving-v1-branch.md)).
It freezes the old major, and every opted-in consumer's [`version-check`](004-version-check-opt-in.md) then prompts that repository to migrate.

Whether a new major's contract is right is learned by adopting it, one consumer at a time, after the cut: the `v2` check names ([ADR-011](011-reusable-job-ids-are-the-check-name.md)) were settled that way.
A mistake found then left two bad options: hold every breaking change in one pull request until the whole fleet had proved it, or cut another major and make every consumer migrate twice.

## Decision

**A cut publishes a major but leaves it *settling*, and a second, manual edit promotes it to *stable*; only promotion prompts consumers to migrate.**

`release.yml` carries `STABLE_MAJOR` beside `MAJOR_BRANCH`.
Cutting bumps the first and promoting bumps the second.
While they differ, the new major takes further breaking changes in place, because nobody has been asked to adopt it yet.

`version-check` reads `STABLE_MAJOR` from `release.yml` on `main`, the one ref every consumer can name.
If the value is missing, unreadable or ahead of any published major, it falls back to the newest published major, since an early prompt costs less than a suppressed one.
A consumer behind an older major while a newer one settles, such as `@v1` with `v2` stable and `v3` just cut, is sent to `v2` and told that `v3` exists and is still settling.
The adoption docs are bumped by the promotion, not the cut, so they never recommend a settling major.

`ci.yml`'s `release-state` job warns on every pull request while the two values differ, without blocking, since settling is a legitimate state to merge onto.
It fails only on a pair that cannot be right: a malformed value, or a stable major ahead of the cut one.

Rejected alternatives:

- **A fixed grace period after the cut.**
  A clock can't tell when the major has been proved, and only the person adopting it knows that.
  For the same reason there is no expiry backstop behind the manual promotion.
- **Settling on a long-lived branch before the cut.**
  This means two fleet sweeps instead of one, and a consumer left pinned to that branch is invisible to `version-check`.

## Consequences

- A major can be corrected in place while it is adopted, without a mega pull request or an extra major.
- Consumers are prompted only for a contract that has stopped moving, and the major they're sent to is declared, not inferred.
- The old major freezes at the cut, not at promotion, because keeping it advancing would put the breaking change on both branches.
  So consumers stop receiving fixes during settling unless a fix is backported ([`releasing.md`](../runbooks/releasing.md#patching-a-frozen-major)).
- A forgotten promotion leaves consumers silently on a frozen major.
  The only safeguard is the `release-state` warning.
- During settling, two repositories can adopt materially different contracts that are both called `vN`.
- `release.yml`'s path is part of the consumer contract.
  Renaming it needs the reader to accept both paths first.
- It needs no new credential or per-consumer configuration, only one more line in `release.yml`.
- Cutting a major takes one more step, and the upgrade guide's new section stays editable until the promotion.
