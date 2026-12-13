// A transport-boundary check, not a UUID or domain identity validator.
export function hasNonEmptyId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}
