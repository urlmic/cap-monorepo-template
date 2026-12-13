import assert from "node:assert/strict";
import { test } from "node:test";
import {
  archiveProject,
  type ArchiveProjectResult,
  type Project,
  type ProjectStore,
} from "../../src/application/archive-project";
import type { ProjectStatus } from "../../src/domain/project";

type Write = Readonly<{ id: string; expected: ProjectStatus; next: ProjectStatus }>;

const openProject: Project = Object.freeze({
  id: "project-1",
  title: "Review the starter",
  status: "open",
});

const cases: ReadonlyArray<{
  name: string;
  id: string;
  existing: Project;
  writeSucceeds: boolean;
  expected: ArchiveProjectResult;
  expectedWrites: readonly Write[];
}> = [
  {
    name: "an accepted decision is persisted with its expected state",
    id: openProject.id,
    existing: openProject,
    writeSucceeds: true,
    expected: { kind: "archived", project: { ...openProject, status: "archived" } },
    expectedWrites: [{ id: openProject.id, expected: "open", next: "archived" }],
  },
  {
    name: "a rejected decision does not attempt a write",
    id: openProject.id,
    existing: Object.freeze({ ...openProject, status: "archived" }),
    writeSucceeds: true,
    expected: { kind: "rejected", code: "PROJECT_ALREADY_ARCHIVED" },
    expectedWrites: [],
  },
  {
    name: "a missing project does not attempt a write",
    id: "missing",
    existing: openProject,
    writeSucceeds: true,
    expected: { kind: "rejected", code: "PROJECT_NOT_FOUND" },
    expectedWrites: [],
  },
  {
    name: "a failed conditional write produces a conflict",
    id: openProject.id,
    existing: openProject,
    writeSucceeds: false,
    expected: { kind: "rejected", code: "PROJECT_CONFLICT" },
    expectedWrites: [{ id: openProject.id, expected: "open", next: "archived" }],
  },
];

for (const { name, id, existing, writeSucceeds, expected, expectedWrites } of cases) {
  test(name, async () => {
    const writes: Write[] = [];
    const store: ProjectStore = {
      async loadProject(requestedId) {
        return existing.id === requestedId ? existing : undefined;
      },
      async setStatusIfUnchanged(id, expected, next) {
        writes.push({ id, expected, next });
        return writeSucceeds;
      },
    };

    assert.deepEqual(await archiveProject(id, store), expected);
    assert.deepEqual(writes, expectedWrites);
  });
}
