-- Projects, their items (components) and fabric set aside for them (spec 13), plus fabric_summary.
-- Project notes and photos (and main_image_id's foreign key) come in specs 18-19.

create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  name text not null,
  type text not null,          -- key from src/lib/projectTypes.ts
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'finished')),
  finished_size text not null,
  block_size text,
  date_started date,
  date_finished date,
  main_image_id uuid,          -- FK added after project_images exists, on delete set null
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user on projects (user_id);

create table project_components (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  component text not null,     -- key from src/lib/projectTypes.ts (precut_yardage, background, ..., other)
  label text,                  -- for "other"
  required boolean not null default false,
  unit text not null check (unit in ('yards', 'precuts', 'each')),
  qty_needed numeric(8,3) check (qty_needed >= 0),  -- null = not filled in yet
  sort_order int not null default 0
);
create index project_components_project on project_components (project_id);
-- Each item once per project, except "other", which a bag can have several of.
create unique index project_components_one_each on project_components (project_id, component) where component <> 'other';

create table allocations (
  id uuid primary key default gen_random_uuid(),
  component_id uuid not null references project_components(id) on delete cascade,
  fabric_id uuid references fabrics(id) on delete set null,
  qty numeric(8,3) not null check (qty > 0),
  qty_deducted numeric(8,3),   -- set on Finish
  fabric_snapshot text,        -- set on Finish: "Charm Pack · Laguna Sunrise"
  created_at timestamptz not null default now()
);
-- One row per fabric per item (setting more aside adds to it). Leads with component_id, so it
-- also serves the foreign key. Rows whose fabric was deleted (fabric_id null) don't clash.
create unique index allocations_component on allocations (component_id, fabric_id);
create index allocations_fabric on allocations (fabric_id);

-- Every fabric with what is set aside for unfinished projects. Can be more than qty ("short").
-- EXPLAIN (development, Postgres 18): `where user_id = $1` is applied before the aggregate
-- (grouped by the primary key), using fabrics_user.
create view fabric_summary as
  select f.*,
         coalesce(sum(a.qty) filter (where p.status <> 'finished'), 0) as spoken_for,
         coalesce(array_agg(distinct p.name) filter (where p.status <> 'finished'), '{}') as project_names
  from fabrics f
  left join allocations a on a.fabric_id = f.id
  left join project_components c on c.id = a.component_id
  left join projects p on p.id = c.project_id
  group by f.id;
