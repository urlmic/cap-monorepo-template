import assert from "node:assert/strict";
import { test } from "node:test";
import { decideCompletion, type CompletionDecision, type TaskStatus } from "../../src/domain/task";

const cases: ReadonlyArray<{
  name: string;
  status: TaskStatus;
  expected: CompletionDecision;
}> = [
  {
    name: "an open task may be completed",
    status: "open",
    expected: { kind: "completed", status: "completed" },
  },
  {
    name: "a completed task cannot be completed again",
    status: "completed",
    expected: { kind: "rejected", code: "TASK_ALREADY_COMPLETED" },
  },
];

for (const { name, status, expected } of cases) {
  test(name, () => {
    assert.deepEqual(decideCompletion(status), expected);
  });
}
