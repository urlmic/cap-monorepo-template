import cds from "@sap/cds";
import type { Task, TaskStore } from "../application/complete-task";

const { SELECT, UPDATE } = cds.ql;
const tasks = "template.tasks.Tasks";

function mapTask(row: unknown): Task | undefined {
  if (row === null || row === undefined) return undefined;
  if (typeof row !== "object" || Array.isArray(row)) {
    throw new Error("Unexpected task row from persistence");
  }

  const { ID, title, status } = row as Record<string, unknown>;
  if (
    typeof ID !== "string" ||
    typeof title !== "string" ||
    (status !== "open" && status !== "completed")
  ) {
    throw new Error("Unexpected task fields from persistence");
  }

  return { id: ID, title, status };
}

export const taskStore: TaskStore = {
  async loadTask(id) {
    const row: unknown = await cds.run(SELECT.one.from(tasks).where({ ID: id }));
    return mapTask(row);
  },

  async setStatusIfUnchanged(id, expected, next) {
    const changed = await cds.run(
      UPDATE.entity(tasks).set({ status: next }).where({ ID: id, status: expected }),
    );
    return changed === 1;
  },
};
