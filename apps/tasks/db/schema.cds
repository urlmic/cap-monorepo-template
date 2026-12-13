namespace template.tasks;

type TaskStatus : String(12) enum {
  open;
  completed;
};

entity Tasks {
  key ID : UUID;
  title  : String(100) not null;
  status : TaskStatus not null default #open;
}
