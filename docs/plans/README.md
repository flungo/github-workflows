# Plans

One-time build or onboarding procedures with status tracking, retired (deleted) when complete.
The permanent record lives in ADRs and reference docs, not the plan.
Contrast [`../runbooks/`](../runbooks/) (repeatable procedures, kept indefinitely).

| Plan | Purpose |
| --- | --- |
| [`mdformat-sembr-upstream-fixes.md`](mdformat-sembr-upstream-fixes.md) | Track the mdformat-sembr contributions — three bug fixes, now released in 0.3.0, and two design-change issues still open on its GitHub home — and the re-evaluation trigger ADR-017 names, which now waits only on the insert-only mode |
| [`v3-cut.md`](v3-cut.md) | Stage the v3 major (originally scoped as v2; deferred behind the ADR-011/012 naming cut): pre-cut work on `v2`, six breaking changes implemented during the settling window, per-consumer migration, and promotion once the whole fleet has adopted |
