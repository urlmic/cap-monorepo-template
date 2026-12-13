namespace template.projects;

type ProjectStatus : String(12) enum {
  open;
  archived;
};

entity Projects {
  key ID : UUID;
  title  : String(100) not null;
  status : ProjectStatus not null default #open;
}
