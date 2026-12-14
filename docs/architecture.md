# Architecture

## Current repository

This is an npm workspace monorepo with two CAP applications and one shared TypeScript library. The repository is a development and integration boundary, not a single CAP application.

```text
apps/
  tasks/
    db/schema.cds
    srv/task-service.cds
    srv/task-service.ts
    src/
      domain/task.ts
      application/complete-task.ts
      adapters/task-store.ts
    test/{data,unit,integration}/
    package.json
    tsconfig.json
    tsconfig.cdsbuild.json
  projects/
    db/schema.cds
    srv/project-service.cds
    srv/project-service.ts
    src/
      domain/project.ts
      application/archive-project.ts
      adapters/project-store.ts
    test/{data,unit,integration}/
    package.json
    tsconfig.json
    tsconfig.cdsbuild.json
packages/
  contracts/
    src/index.ts
    test/id.test.ts
    package.json
    tsconfig.json
    tsconfig.test.json
scripts/test-isolated.cjs
.github/workflows/ci.yml
docs/architecture.md
package.json
package-lock.json
tsconfig.base.json
mise.toml
```

The tree shows architectural entry points and omits administrative files. All paths in this section are repository-relative. Build outputs and installed dependencies are not source directories.

## Workspace boundaries

```mermaid
flowchart TD
    subgraph Tasks["apps/tasks · @cap-template/tasks"]
        TH["TaskService"]
        TA["Complete task"]
        TD["Task decision"]
        TS["Task store"]
        TB[("Tasks persistence")]
        TH --> TA
        TH --> TS
        TA --> TD
        TS --> TB
    end
    subgraph Projects["apps/projects · @cap-template/projects"]
        PH["ProjectService"]
        PA["Archive project"]
        PD["Project decision"]
        PS["Project store"]
        PB[("Projects persistence")]
        PH --> PA
        PH --> PS
        PA --> PD
        PS --> PB
    end
    C["packages/contracts · @cap-template/contracts"]
    TH --> C
    PH --> C
    TS -. "implements application port" .-> TA
    PS -. "implements application port" .-> PA
```

Solid arrows show calls or use of a resource; dashed arrows show implementation of an application-owned port. The two persistence resources are separate in-memory SQLite databases in the development and test profiles, not a claim about a production topology.

| Workspace | Responsibility | Owns |
| --- | --- | --- |
| [apps/tasks](../apps/tasks/) | Complete tasks | Tasks data, service, rules, effects |
| [apps/projects](../apps/projects/) | Archive projects | Projects data, service, rules, effects |
| [packages/contracts](../packages/contracts/) | Shared transport-boundary check | Public function `hasNonEmptyId` |

Both applications declare `@cap-template/contracts: "*"` in their package manifests and import its public entry point only in their CAP handlers. Neither app depends on the other. The contracts package has no runtime dependencies. It checks for a nonempty string, not UUID validity or domain identity. The two state transitions are intentionally separate business decisions.

The root [package.json](../package.json) defines workspace membership and orchestration. The root lockfile pins the development dependency graph. Each workspace declares its own dependencies; shared TypeScript defaults live in [tsconfig.base.json](../tsconfig.base.json). npm may hoist packages, which does not make them implicit dependencies of every workspace.

## Application boundaries

Both apps implement the same responsibility pattern independently. Paths below are relative to the application workspace.

| Responsibility | Tasks | Projects |
| --- | --- | --- |
| Persistence model | `db/schema.cds` | `db/schema.cds` |
| Service contract | `srv/task-service.cds` | `srv/project-service.cds` |
| Handler and error mapping | `srv/task-service.ts` | `srv/project-service.ts` |
| Use case and store port | `src/application/complete-task.ts` | `src/application/archive-project.ts` |
| Pure decision | `src/domain/task.ts` | `src/domain/project.ts` |
| CQN and row mapping | `src/adapters/task-store.ts` | `src/adapters/project-store.ts` |

The CDS service exposes a read-only projection and an explicit command. Tasks uses `completeTask` at `/odata/v4/tasks`; Projects uses `archiveProject` at `/odata/v4/projects`. The respective handler validates the identifier through the shared package, supplies the app-local store to the use case and maps the outcome to the HTTP contract.

```mermaid
sequenceDiagram
    participant H as CAP handler
    participant C as Shared contracts
    participant A as Application use case
    participant S as Store adapter
    participant D as Database
    participant R as Domain decision
    H->>C: hasNonEmptyId
    Note over H,C: Invalid input is rejected before use case
    H->>A: Command with ID and store port
    A->>S: Load by ID
    S->>D: SELECT
    D-->>S: Row or absence
    S-->>A: Plain domain-facing data or absence
    Note over A: Missing record is rejected
    A->>R: Decide from observed status
    R-->>A: Accepted or rejected
    alt Accepted decision
        A->>S: Conditional status update
        S->>D: UPDATE matching ID and observed status
        D-->>S: Affected row count
        S-->>A: Updated or conflict
    end
    A-->>H: Explicit result
```

The sequence illustrates the existing-record path. The use case owns load–decide–persist coordination and rejects missing records and failed conditional updates. The pure domain function owns the legal transition. The CAP adapter owns CQN and persistence mapping; its calls use CAP's request transaction. Domain and application code import neither CAP nor the shared transport check.

## Build and deployment artifacts

```mermaid
flowchart TD
    I["Root npm ci"] --> C["Compile contracts: packages/contracts/dist"]
    C --> T["Tasks: cds build --production --ws-pack"]
    C --> P["Projects: cds build --production --ws-pack"]
    T --> TG["apps/tasks/gen/srv"]
    P --> PG["apps/projects/gen/srv"]
    TG --> IT["Isolated Tasks install and HTTP tests"]
    PG --> IP["Isolated Projects install and HTTP tests"]
```

The root postinstall compiles the contracts library. Each app also rebuilds the library in its prebuild script. The package exports compiled JavaScript, declarations and its package metadata (needed by CAP workspace packing). Its npm pack allowlist includes `dist/`.

Each app runs the CAP production build from its own workspace using `--ws-pack`. The verified build produces `gen/srv/` with compiled handlers, a deployment manifest and the local tarball `cap-template-contracts-0.1.0.tgz`. CAP also generates `gen/db/` for the database build; it is not included in the server isolation test. The generated manifest references the contracts tarball via a local file dependency.

The [isolation script](../scripts/test-isolated.cjs) copies only the app's `gen/srv/` to a temporary directory outside the repository. It rejects symlinks, embedded node_modules and the sample CSV identifier, validates that the contracts tarball is contained in the artifact, installs production dependencies and checks that the contracts module resolves from the temporary installation. It then adds test-only dependencies to that disposable copy and executes the same HTTP contract against the compiled app. This tests server artifact portability, not cloud deployment or the generated database deployer.

## Verification

| Scope | Existing checks |
| --- | --- |
| Shared library | `packages/contracts/test/` |
| Business decisions and use cases | `apps/*/test/unit/` |
| HTTP contract against source | `apps/*/test/integration/source.test.cjs` |
| HTTP contract against compiled app | `apps/*/test/integration/built.test.cjs` |
| Server artifact outside repository | `scripts/test-isolated.cjs` |
| CI and production dependency audit | `.github/workflows/ci.yml` |

Run `npm run ci` at the root for the full check; see [CONTRIBUTING.md](../CONTRIBUTING.md) for selective commands. Source and built tests use the same app-local HTTP contract, with different expected sample-data visibility. Development and test fixtures belong in each app's `test/data/`; reserve app-local `db/data/` for production initial data if needed.

The [M0–M3 CI run](https://github.com/urlmic/cap-monorepo-template/actions/runs/49173154872) on commit `54c5acb` passed both isolated installs and all 42 unit and HTTP test executions, with zero findings in the production dependency audit at that time. The root install still reported a development dependency vulnerability. This is historical verification of that commit, not a guarantee about future changes.

## Rules for evolution (not additional implemented structure)

- Keep an application in one workspace while it shares data ownership, invariants and deployment lifecycle. Multiple CAP service definitions alone do not justify splitting it.
- Organize a growing application by cohesive features when changes repeatedly span global layer directories. Keep that organization inside its workspace unless a separate package boundary is justified. No feature-first directory layout is implemented here.
- Use generic CAP providers for straightforward reads and CRUD. Introduce explicit use cases when business behavior needs a protected write path. Keep operation-specific ports and explicit mapping at boundaries.
- Extract shared packages only for a common contract or independently reusable capability. Declare dependencies and import public exports; avoid cross-workspace relative imports, cycles and shared persistence ownership. Shared CDS packages are not demonstrated by this template.
- Keep environment configuration and credentials outside source-controlled bindings. Use CAP profiles for framework configuration and validate custom configuration as needed.
- Treat remote effects as a separate consistency problem; a local CAP transaction cannot make a remote effect atomic. Add explicit reliability mechanisms only when required.
- Add newly introduced workspaces to the root build and CI orchestration where appropriate. Current root commands explicitly name Tasks, Projects and Contracts for ordered builds and isolation.

The template has no production database binding, identity setup, authorization design, MTA descriptor or combined development launcher. CAP workspace packaging uses the `--ws-pack` option; its portability is verified for these two server artifacts, not every package shape. Choose production infrastructure and verify actual deployment artifacts before deployment.
