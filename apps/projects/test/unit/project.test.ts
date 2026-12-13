import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decideArchival,
  type ArchivalDecision,
  type ProjectStatus,
} from "../../src/domain/project";

const cases: ReadonlyArray<{
  name: string;
  status: ProjectStatus;
  expected: ArchivalDecision;
}> = [
  {
    name: "an open project may be archived",
    status: "open",
    expected: { kind: "archived", status: "archived" },
  },
  {
    name: "an archived project cannot be archived again",
    status: "archived",
    expected: { kind: "rejected", code: "PROJECT_ALREADY_ARCHIVED" },
  },
];

for (const { name, status, expected } of cases) {
  test(name, () => {
    assert.deepEqual(decideArchival(status), expected);
  });
}
