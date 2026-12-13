using { template.projects as db } from '../db/schema';

@path: 'projects'
service ProjectService {
  @readonly entity Projects as projection on db.Projects;

  action archiveProject(ID : UUID) returns Projects;
}
