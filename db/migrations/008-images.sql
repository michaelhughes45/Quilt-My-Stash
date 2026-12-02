-- Project photos (spec 19). The files live in a private Vercel Blob store under
-- projects/<project id>/; these rows say which photos a project has. Owned through their project.
create table project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  url text not null,           -- Vercel Blob URL (private store: only the server can read it)
  pathname text not null,      -- Blob pathname, for reading and deleting
  caption text,
  is_completed_photo boolean not null default false,
  created_at timestamptz not null default now()
);

create index project_images_project on project_images (project_id);
-- One row per uploaded file, so the same upload can't be saved twice.
create unique index project_images_pathname on project_images (pathname);

alter table projects
  add constraint projects_main_image_fk
  foreign key (main_image_id) references project_images(id) on delete set null;
-- Deleting a photo looks up the project that has it as its main photo.
create index projects_main_image on projects (main_image_id);
