import assert from "node:assert/strict";
import { test } from "node:test";
import {
  completeTask,
  type CompleteTaskResult,
  type Task,
  type TaskStore,
} from "../../src/application/complete-task";
import type { TaskStatus } from "../../src/domain/task";

type Write = Readonly<{ id: string; expected: TaskStatus; next: TaskStatus }>;

const openTask: Task = Object.freeze({
  id: "task-1",
  title: "Review the starter",
  status: "open",
});

const cases: ReadonlyArray<{
  name: string;
  id: string;
  existing: Task;
  writeSucceeds: boolean;
  expected: CompleteTaskResult;
  expectedWrites: readonly Write[];
}> = [
  {
    name: "an accepted decision is persisted with its expected state",
    id: openTask.id,
    existing: openTask,
    writeSucceeds: true,
    expected: { kind: "completed", task: { ...openTask, status: "completed" } },
    expectedWrites: [{ id: openTask.id, expected: "open", next: "completed" }],
  },
  {
    name: "a rejected decision does not attempt a write",
    id: openTask.id,
    existing: Object.freeze({ ...openTask, status: "completed" }),
    writeSucceeds: true,
    expected: { kind: "rejected", code: "TASK_ALREADY_COMPLETED" },
    expectedWrites: [],
  },
  {
    name: "a missing task does not attempt a write",
    id: "missing",
    existing: openTask,
    writeSucceeds: true,
    expected: { kind: "rejected", code: "TASK_NOT_FOUND" },
    expectedWrites: [],
  },
  {
    name: "a failed conditional write produces a conflict",
    id: openTask.id,
    existing: openTask,
    writeSucceeds: false,
    expected: { kind: "rejected", code: "TASK_CONFLICT" },
    expectedWrites: [{ id: openTask.id, expected: "open", next: "completed" }],
  },
];

for (const { name, id, existing, writeSucceeds, expected, expectedWrites } of cases) {
  test(name, async () => {
    const writes: Write[] = [];
    const store: TaskStore = {
      async loadTask(requestedId) {
        return existing.id === requestedId ? existing : undefined;
      },
      async setStatusIfUnchanged(id, expected, next) {
        writes.push({ id, expected, next });
        return writeSucceeds;
      },
    };

    assert.deepEqual(await completeTask(id, store), expected);
    assert.deepEqual(writes, expectedWrites);
  });
}
