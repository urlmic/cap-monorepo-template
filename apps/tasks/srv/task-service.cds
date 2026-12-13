using { template.tasks as db } from '../db/schema';

@path: 'tasks'
service TaskService {
  @readonly entity Tasks as projection on db.Tasks;

  action completeTask(ID : UUID) returns Tasks;
}
