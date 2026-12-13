export type ProjectStatus = "open" | "archived";

export type ArchivalRejection = Readonly<{ kind: "rejected"; code: "PROJECT_ALREADY_ARCHIVED" }>;

export type ArchivalDecision =
  | Readonly<{ kind: "archived"; status: "archived" }>
  | ArchivalRejection;

export function decideArchival(status: ProjectStatus): ArchivalDecision {
  if (status === "archived") {
    return { kind: "rejected", code: "PROJECT_ALREADY_ARCHIVED" };
  }
  return { kind: "archived", status: "archived" };
}
