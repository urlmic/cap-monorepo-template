# Architecture

## Workspace boundaries

Each CAP app owns its service and persistence models, business rules and transaction boundary. Tasks and Projects have no dependency on one another and can run separately. Their similar state transitions are deliberate independent examples, not a shared business policy. The only shared runtime dependency is @cap-template/contracts, which exports a transport-level nonempty identifier check. This check is not UUID validation and does not define domain identity. Do not infer a shared domain from similar code.

The root owns npm workspace membership, the lockfile, shared TypeScript defaults and orchestration. Each package declares its own dependencies. Shared contracts have explicit public exports, a compiled JavaScript entry point, declaration files, a pack allowlist and independent tests. Applications never import another workspace by relative path.

## Build and isolation

CAP 9 uses cds build --production --ws-pack (SAP documents workspace packing as beta). A local workspace dependency uses the "*" version marker. Its compiled package must be packed as a local tarball. Each app builds from its own directory into gen/srv. CAP's generated package.json must resolve shared contracts to a local tarball. See https://cap.cloud.sap/docs/guides/deploy/build#npm-workspace-support for the underlying CAP behavior.

The isolated test copies only gen/srv to a fresh OS temporary directory, rejects symlinks and sample CSV contents, validates the tarball reference, installs production dependencies, checks the shared runtime module resolves inside that directory, then installs explicitly identified test-only SQLite and CAP test dependencies into the temporary copy. It runs the same HTTP contract against the compiled app there. It never uses workspace node_modules. This proves neither HANA nor BTP bindings, authorization, cloud staging or deployment. Test-only dependencies are not added to the generated artifact in the repository.

## Application boundaries

The following source architecture was inherited from the single-package starter and applies independently to each app (Projects substitutes archive for complete):

Each application keeps one CAP application package and lets the framework supply generic read behavior. Business decisions live in ordinary TypeScript functions independent of CAP.

## Current implementation

```mermaid
flowchart TD
    Client["HTTP client"] --> Service["srv/task-service.cds"]
    Service --> Handler["srv/task-service.ts"]
    Handler --> UseCase["src/application/complete-task.ts"]
    Handler --> Store["src/adapters/task-store.ts"]
    UseCase --> Rule["src/domain/task.ts"]
    UseCase --> Port["TaskStore port"]
    Store -. implements .-> Port
    Store --> DB["db/schema.cds · SQLite"]
```

The Tasks projection is read-only. The completeTask action reads the existing state, calls the pure decision function, and updates the database if the decision succeeds. A conditional update compares the observed state with the stored state before changing it. Repeated completion, an absent task and a conflicting update produce explicit errors.

The CAP handler maps the request, supplies the CAP-backed TaskStore and translates the result to the API contract. The application use case owns the load-decide-persist sequence and the missing-task and conflict outcomes. The domain function owns the allowed state transition. The TaskStore port describes the persistence operations needed by this use case. Its CAP adapter owns CQN and explicit row mapping. CAP manages the handler's request transaction, which includes the adapter's database calls. The CDS status type describes the boundary values, while the domain function defines the behavioral rule.

## Responsibility boundaries

| Concern | Owner |
| --- | --- |
| API and coarse authorization contracts | `srv/*.cds` |
| Request mapping, CAP handlers and error translation | `srv/*.ts` |
| Invariants, decisions and transitions | `src/domain/` |
| Use-case orchestration and ports | `src/application/` |
| Persistence contracts | `db/*.cds` |
| Persistence and external I/O adapters | `src/adapters/` |

Keep dependencies directed inward from CAP adapters to application use cases and domain decisions. The domain and application modules have no CAP imports. Both the handler and persistence adapter depend on the application contract. Do not use CAP requests, CQN, generated model types or database rows as domain inputs. Map the relevant facts to plain TypeScript data. Pass time, identity and other external facts explicitly when they affect a decision.

## Evolving the application

Classify each slice before adding structure.

- Data-centric CRUD can use CAP's generic handlers and CDS constraints.
- Behavioral commands need authoritative business rules and a write path that cannot bypass them.
- Queries and reports can use direct read adapters with data shaped for the consumer.
- Integrations need explicit mappings, transport and failure handling. Introduce independent decision logic when the integration contains policy.

The sample action demonstrates a complete behavioral command with an application use case and a small operation-specific persistence port. It can be called from another adapter and tested without CAP. Use direct CAP generic providers for straightforward CRUD and reads. Introduce additional use cases or adapters when they provide meaningful separation of responsibilities. Ordinary functions and explicit ports are sufficient for this example.

## Feature-oriented organization

The starter groups its few modules by responsibility to make the boundaries visible. As the application grows, group code by cohesive business capability when that improves change locality. Typical signals are changes to a capability repeatedly touching several global layer directories, independently evolving capabilities, or tests and ownership that are difficult to associate with their feature.

For example, an application with tasks and projects might adopt the following structure.

```text
src/
  tasks/
    task.ts
    complete-task.ts
    task-store.ts
  projects/
    project.ts
    archive-project.ts
    project-store.ts
srv/
  tasks/
    task-service.cds
    task-service.ts
  projects/
    project-service.cds
    project-service.ts
db/
  tasks/
  projects/
test/
  unit/
    tasks/
    projects/
  integration/
    tasks/
    projects/
```

Keep CAP's model and service boundaries while organizing their contents by capability. The same inward dependency rule applies inside each feature. Add local domain, application and adapter subdirectories when a feature itself has enough modules to benefit. Update test discovery and model/build verification when moving files.

Choose feature boundaries around coherent business behavior and data ownership. Closely coupled operations sharing an invariant belong together. Use explicit contracts for cross-feature dependencies and avoid cycles. Extract shared definitions only when multiple capabilities genuinely need the same contract. Feature organization can remain inside one package and one deployment.

## Configuration and effects

Use CAP configuration profiles and service bindings for framework and infrastructure settings. Validate custom settings explicitly. A direct parser is appropriate for a few scalar values. Consider runtime schema libraries for complex structures, or JSON Schema when several consumers need the same machine-readable contract. Keep one authoritative definition and distinguish invalid values from missing values.

Keep credentials in bindings or environment-specific secret management. The provided SQLite configuration is for development and tests. Production persistence, authentication and access control must be chosen for the actual application. For BTP, introduce HANA, an appropriate identity setup, Destination or Event Mesh when required.

Preserve the transaction boundary around state changes. A local database transaction does not guarantee atomicity with a remote system. When an external effect must reliably follow a local state change, consider an outbox or another explicit consistency strategy, with idempotency and failure handling appropriate to the requirement.

## Package and deployment boundaries

Use one package while the application shares dependencies, build artifacts, deployment and data ownership. Multiple service definitions alone do not require separate packages. Split into npm workspaces when independently deployable applications or reusable packages need explicit dependency boundaries. Verify their independent builds and the artifacts actually deployed. Shared CDS models should have clear ownership and versioned contracts where consumers evolve independently.

## Verification

| Boundary | Test |
| --- | --- |
| Decision | Test accepted and rejected transitions without CAP. |
| Application | Test the complete use case with a fake TaskStore, including successful persistence, rejection without writes, missing tasks and conditional-write conflicts. |
| Service | Test the actual action, persistence and protection against generic writes through HTTP. |
| Build | Compile the CDS model and TypeScript handlers, then exercise the HTTP contract using the generated JavaScript. |
| Production integrations | Add targeted environment tests when actual production bindings and dependencies exist. |

The source and compiled application share the same HTTP contract. See [CONTRIBUTING.md](../CONTRIBUTING.md) for the data-driven testing convention.

The test environment uses in-memory SQLite. A successful local test establishes the tested behavior for that environment. It does not establish HANA-specific behavior, BTP authorization or deployment correctness.

See [CONTRIBUTING.md](../CONTRIBUTING.md) for verification commands and [CAP TypeScript support](https://cap.cloud.sap/docs/node.js/typescript) for framework conventions.
