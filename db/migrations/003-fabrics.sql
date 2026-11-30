-- Fabrics and categories (spec 09). The fabric_summary view comes in spec 13 with projects.

create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
-- One category per name per user, in any capitals ("christmas" = "Christmas"). Also serves user_id lookups.
create unique index categories_user_name on categories (user_id, lower(name));

create table fabrics (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  kind text not null check (kind in ('precut', 'yardage')),
  precut_type text,            -- Jelly Roll, Charm Pack, ... or a custom value; precut only
  name text,                   -- description, mainly for yardage ("navy flannel")
  fabric_type text,            -- cotton, flannel, minky, ...
  qty numeric(8,3) not null check (qty >= 0),
  collection text,
  maker text,
  notes text,
  date_added date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index fabrics_user on fabrics (user_id);

create table fabric_categories (
  fabric_id uuid not null references fabrics(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  primary key (fabric_id, category_id)
);
-- The primary key covers fabric_id; Postgres doesn't index the other foreign key by itself.
create index fabric_categories_category on fabric_categories (category_id);
