# CAP monorepo template

An npm workspace starter derived from [cap-app-template](https://github.com/urlmic/cap-app-template) (CAP 9, Node.js 24, TypeScript). Two independently runnable CAP applications illustrate explicit package boundaries without additional monorepo tooling.

```sh
npm ci
npm run dev -w apps/tasks
# Or, separately:
npm run dev -w apps/projects -- --port 4005
```

Tasks: /odata/v4/tasks/Tasks; Projects: /odata/v4/projects/Projects. Each has an independent in-memory SQLite database and test-only sample data. Tasks completes a task; Projects archives a project. No production database, identity provider or BTP deployment descriptor is configured.

```sh
npm run test:watch -w apps/tasks
npm run ci
```

The CI gate checks all packages, source HTTP contracts, CAP production builds, compiled HTTP contracts, and isolated installation plus HTTP execution for both deployment artifacts. See [Architecture](docs/architecture.md) and [Contributing](CONTRIBUTING.md).

M0–M3 scope: migrate the starter to workspaces, add a second app, demonstrate a compiled shared runtime package, verify each built artifact in isolation. Until CI passes, implementation and lockfile migration are provisional. M4 (combined development mode) and M5 (further CI/documentation refinement) are outside this increment. The CAP 9 development CLI advisory documented in the upstream starter remains relevant; CI audits production dependencies separately.
