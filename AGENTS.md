# Repository instructions

Read [README.md](README.md) for purpose and entry points and [CONTRIBUTING.md](CONTRIBUTING.md) for verification and contribution rules. Read [Architecture](docs/architecture.md) when changing service behavior, module boundaries, models, transactions or integrations. Keep its description of current structure and dependencies aligned with the repository; distinguish future patterns from implemented paths.

- Keep business decisions and behavioral use-case coordination independently executable without CAP. Keep CDS boundary models, CAP requests, CQN, database rows and integration code at their respective boundaries. Use explicit, operation-specific ports for effects.
- Protect each sample state transition through its command. Generic CRUD must not bypass its invariant.
- Use CAP's request transaction for effects inside handlers. Make consistency across systems explicit when adding remote effects.
- Keep sample and test data under each application's `test/data/`. Reserve its `db/data/` for initial data intended for production deployment.
- Treat app-local `gen/`, `@cds-models/` and `packages/contracts/dist/` as generated. Do not edit or commit them.
- Keep credentials and real environment bindings out of version control.

When an existing glossary, ADR, architecture document or other authoritative project source is relevant to the change, inspect it before acting. Distinguish current behavior, accepted decisions, hypotheses and intended future work. Resolve material contradictions rather than silently promoting provisional information to policy.

- Each app owns its CDS models, persistence and business behavior. Cross-workspace imports must use declared package dependencies and public exports, never relative paths into another workspace.
- Build the contracts package after changing it. Keep the root lockfile authoritative. Verify packaging changes in an isolated install, not only inside the workspace.
