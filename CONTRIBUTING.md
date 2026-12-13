# Contributing

Node.js 24 and npm are required. Install with `npm ci` at the repository root. The root postinstall compiles the contracts package. Rebuild it explicitly with `npm run build -w packages/contracts` after changing its source.

| Command | Purpose |
| --- | --- |
| npm run dev -w apps/tasks | Watch Tasks |
| npm run dev -w apps/projects | Watch Projects |
| npm run test:watch -w apps/tasks | Fast unit loop |
| npm run ci -w apps/tasks | Verify one app (including in-tree build test) |
| npm run ci -w packages/contracts | Verify shared contracts |
| npm run ci | Verify all packages and isolated deployment artifacts |
| npm run test:isolated | Re-test existing builds in temporary directories |

Use one root lockfile. Run npm install at the root after dependency changes and commit the resulting lockfile. Do not copy node_modules or generated artifacts. Use named data-driven scenarios with explicit expected outcomes; preserve production/test data separation. Run only relevant checks during editing, then the complete CI gate before merging packaging or cross-package changes. Report actual results.

Use the README for setup, AGENTS.md for invariants, and [architecture](docs/architecture.md) for boundaries. Keep commits coherent and avoid unrelated changes.
