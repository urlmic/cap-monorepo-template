import assert from "node:assert/strict";
import { test } from "node:test";
import { hasNonEmptyId } from "../src/index";

const cases: ReadonlyArray<{ name: string; value: unknown; expected: boolean }> = [
  { name: "nonempty string", value: "a", expected: true },
  { name: "empty string", value: "", expected: false },
  { name: "number", value: 42, expected: false },
  { name: "missing", value: undefined, expected: false },
  { name: "null", value: null, expected: false },
  { name: "whitespace is not UUID validation", value: " ", expected: true },
];

for (const { name, value, expected } of cases) {
  test(name, () => {
    assert.equal(hasNonEmptyId(value), expected);
  });
}
