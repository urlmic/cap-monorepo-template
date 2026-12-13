export type TaskStatus = "open" | "completed";

export type CompletionRejection = Readonly<{ kind: "rejected"; code: "TASK_ALREADY_COMPLETED" }>;

export type CompletionDecision =
  | Readonly<{ kind: "completed"; status: "completed" }>
  | CompletionRejection;

export function decideCompletion(status: TaskStatus): CompletionDecision {
  if (status === "completed") {
    return { kind: "rejected", code: "TASK_ALREADY_COMPLETED" };
  }
  return { kind: "completed", status: "completed" };
}
