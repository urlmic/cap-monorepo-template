import cds from "@sap/cds";
import type { Project, ProjectStore } from "../application/archive-project";

const { SELECT, UPDATE } = cds.ql;
const projects = "template.projects.Projects";

function mapProject(row: unknown): Project | undefined {
  if (row === null || row === undefined) return undefined;
  if (typeof row !== "object" || Array.isArray(row)) {
    throw new Error("Unexpected project row from persistence");
  }

  const { ID, title, status } = row as Record<string, unknown>;
  if (
    typeof ID !== "string" ||
    typeof title !== "string" ||
    (status !== "open" && status !== "archived")
  ) {
    throw new Error("Unexpected project fields from persistence");
  }

  return { id: ID, title, status };
}

export const projectStore: ProjectStore = {
  async loadProject(id) {
    const row: unknown = await cds.run(SELECT.one.from(projects).where({ ID: id }));
    return mapProject(row);
  },

  async setStatusIfUnchanged(id, expected, next) {
    const changed = await cds.run(
      UPDATE.entity(projects).set({ status: next }).where({ ID: id, status: expected }),
    );
    return changed === 1;
  },
};
