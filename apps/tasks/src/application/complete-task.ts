import { decideCompletion, type CompletionRejection, type TaskStatus } from "../domain/task";

export type Task = Readonly<{ id: string; title: string; status: TaskStatus }>;

export type TaskStore = Readonly<{
  loadTask(id: string): Promise<Task | undefined>;
  setStatusIfUnchanged(id: string, expected: TaskStatus, next: TaskStatus): Promise<boolean>;
}>;

export type CompleteTaskResult =
  | Readonly<{ kind: "completed"; task: Task }>
  | CompletionRejection
  | Readonly<{ kind: "rejected"; code: "TASK_NOT_FOUND" | "TASK_CONFLICT" }>;

export async function completeTask(id: string, store: TaskStore): Promise<CompleteTaskResult> {
  const task = await store.loadTask(id);
  if (!task) return { kind: "rejected", code: "TASK_NOT_FOUND" };

  const decision = decideCompletion(task.status);
  if (decision.kind === "rejected") return decision;

  const changed = await store.setStatusIfUnchanged(id, task.status, decision.status);
  if (!changed) return { kind: "rejected", code: "TASK_CONFLICT" };

  return { kind: "completed", task: { ...task, status: decision.status } };
}
