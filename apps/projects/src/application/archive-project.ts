import { decideArchival, type ArchivalRejection, type ProjectStatus } from "../domain/project";

export type Project = Readonly<{ id: string; title: string; status: ProjectStatus }>;

export type ProjectStore = Readonly<{
  loadProject(id: string): Promise<Project | undefined>;
  setStatusIfUnchanged(id: string, expected: ProjectStatus, next: ProjectStatus): Promise<boolean>;
}>;

export type ArchiveProjectResult =
  | Readonly<{ kind: "archived"; project: Project }>
  | ArchivalRejection
  | Readonly<{ kind: "rejected"; code: "PROJECT_NOT_FOUND" | "PROJECT_CONFLICT" }>;

export async function archiveProject(
  id: string,
  store: ProjectStore,
): Promise<ArchiveProjectResult> {
  const project = await store.loadProject(id);
  if (!project) return { kind: "rejected", code: "PROJECT_NOT_FOUND" };

  const decision = decideArchival(project.status);
  if (decision.kind === "rejected") return decision;

  const changed = await store.setStatusIfUnchanged(id, project.status, decision.status);
  if (!changed) return { kind: "rejected", code: "PROJECT_CONFLICT" };

  return { kind: "archived", project: { ...project, status: decision.status } };
}
