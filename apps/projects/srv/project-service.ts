import { hasNonEmptyId } from "@cap-template/contracts";
import cds from "@sap/cds";
import { projectStore } from "../src/adapters/project-store";
import { archiveProject } from "../src/application/archive-project";

const errors = {
  PROJECT_NOT_FOUND: { status: 404, message: "Project not found" },
  PROJECT_ALREADY_ARCHIVED: { status: 409, message: "Project is already archived" },
  PROJECT_CONFLICT: { status: 409, message: "Project changed concurrently" },
};

export default class ProjectService extends cds.ApplicationService {
  async init() {
    this.on("archiveProject", async (req) => {
      const id: unknown = req.data.ID;
      if (!hasNonEmptyId(id)) {
        return req.reject({
          status: 400,
          code: "PROJECT_ID_REQUIRED",
          message: "Project ID is required",
        });
      }

      const result = await archiveProject(id, projectStore);
      if (result.kind === "rejected") {
        return req.reject({ code: result.code, ...errors[result.code] });
      }

      const project = result.project;
      return { ID: project.id, title: project.title, status: project.status };
    });

    return super.init();
  }
}
