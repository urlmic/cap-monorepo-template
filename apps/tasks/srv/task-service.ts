import { hasNonEmptyId } from "@cap-template/contracts";
import cds from "@sap/cds";
import { taskStore } from "../src/adapters/task-store";
import { completeTask } from "../src/application/complete-task";

const errors = {
  TASK_NOT_FOUND: { status: 404, message: "Task not found" },
  TASK_ALREADY_COMPLETED: { status: 409, message: "Task is already completed" },
  TASK_CONFLICT: { status: 409, message: "Task changed concurrently" },
};

export default class TaskService extends cds.ApplicationService {
  async init() {
    this.on("completeTask", async (req) => {
      const id: unknown = req.data.ID;
      if (!hasNonEmptyId(id)) {
        return req.reject({
          status: 400,
          code: "TASK_ID_REQUIRED",
          message: "Task ID is required",
        });
      }

      const result = await completeTask(id, taskStore);
      if (result.kind === "rejected") {
        return req.reject({ code: result.code, ...errors[result.code] });
      }

      const task = result.task;
      return { ID: task.id, title: task.title, status: task.status };
    });

    return super.init();
  }
}
