# Runbooks

Step-by-step operational procedures for repeatable tasks — task-oriented how-to guides referenced indefinitely (no completion checkboxes).
Contrast [`../plans/`](../plans/) (one-time procedures, retired when done) and [`../reference/`](../reference/) (information-oriented lookup).

| Document | Purpose |
| --- | --- |
| [`adopting-terraform-workflows.md`](adopting-terraform-workflows.md) | How a Terraform repo calls `terraform.yml` / `terraform-drift.yml` — inputs, secrets, and copy-paste callers |
| [`adopting-terraform-provider-workflows.md`](adopting-terraform-provider-workflows.md) | How a Terraform provider repo calls `terraform-provider-test.yml` / `terraform-provider-docs.yml` / `terraform-provider-release.yml` — inputs, secrets, copy-paste callers, and why acceptance tests stay local |
| [`adopting-markdown-workflows.md`](adopting-markdown-workflows.md) | How any repo adopts the Markdown lint/link workflows — callers (the link check split into a pull request file and a scheduled one), required permissions, per-repo config, token provisioning, the order to add them in, when a `paths:` filter is and is not safe, and the adoption pitfalls; what adopting means in a repo managed by `terraform-github`, whose `markdown` flag makes the caller job names a cross-repo contract; plus the optional `markdown-standards` plugin for Fabrizio's own conventions |
| [`adopting-flungo-workflows.md`](adopting-flungo-workflows.md) | How any consumer opts into `flungo-workflows` — its two callers, and the jobs that keep its relationship with this repo healthy: `version-check`, which flags (via an issue in its own repo) when the consumer is left pinning a now-frozen major, and `keepalive`, which switches back on workflows GitHub disabled for inactivity; highly recommended |
| [`releasing.md`](releasing.md) | How `@vN` advances — automatic fast-forward on merge, cutting the next major by bumping `MAJOR_BRANCH` in a breaking PR, dry-run testing, branch protection and the release-push identity (the release App), and recovery |
