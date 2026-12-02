-- Project notes: a list of separate notes on each project, newest first.
-- Owned through their project (projects.user_id); deleted with it.
create table project_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index project_notes_project on project_notes (project_id, created_at desc);
