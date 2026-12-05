-- Utsella database update, 5 Dec 2026. Paste into Supabase > SQL Editor > Run. Safe to run more than once: each step runs only if not already applied.

create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now());

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='008_availability.sql') then
  execute $sql$-- Days a vendor is not taking work (holidays, private events). New booking requests on these days are refused,
-- for services and gear alike. Booking and blocking both lock the vendor row, so the two cannot race.
create table vendor_blocks (
  id bigserial primary key,
  vendor_id text not null references vendors(id) on delete cascade,
  period daterange not null check (not isempty(period)),
  note text not null default '' check (length(note) <= 120),
  created_at timestamptz not null default now()
);
create index on vendor_blocks using gist (vendor_id, period);
$sql$;
  insert into schema_migrations(name) values ('008_availability.sql');
  raise notice 'applied 008_availability.sql';
 end if;
end $mig$;

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='009_cars_live_art.sql') then
  execute $sql$-- Cars are for every event, not only weddings; live art is a new entertainment category.
update categories set name = 'Travel and cars' where id = 'k-car';
insert into categories (id, slug, name, kind, icon) values
  ('k-liveart', 'live-art', 'Live art and caricatures', 'service', 'PaintBrushBroad')
on conflict (id) do nothing;
$sql$;
  insert into schema_migrations(name) values ('009_cars_live_art.sql');
  raise notice 'applied 009_cars_live_art.sql';
 end if;
end $mig$;

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='010_handover_photos.sql') then
  execute $sql$-- Gear handover and return photos. owner_id is the booking id. Kept as evidence for the deposit:
-- either side can add, nobody can delete, and each photo records who added it and when.
alter table media drop constraint media_owner_kind_check;
alter table media add constraint media_owner_kind_check check (owner_kind in ('vendor','service','equipment','handover','return'));
alter table media add column uploaded_by uuid references users(id) on delete set null;
$sql$;
  insert into schema_migrations(name) values ('010_handover_photos.sql');
  raise notice 'applied 010_handover_photos.sql';
 end if;
end $mig$;

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='011_gear_delivery.sql') then
  execute $sql$alter table equipment
  add column handover text not null default 'pickup' check (handover in ('pickup','delivery','both')),
  add column delivery_fee_minor bigint not null default 0 check (delivery_fee_minor >= 0),
  add column setup_included boolean not null default false;
$sql$;
  insert into schema_migrations(name) values ('011_gear_delivery.sql');
  raise notice 'applied 011_gear_delivery.sql';
 end if;
end $mig$;

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='012_quotes.sql') then
  execute $sql$-- Quote requests for bigger events. The customer asks, vendors in the city reply in one format, the customer chooses.
create table quote_requests (
  id text primary key default ('q-' || substr(gen_random_uuid()::text,1,12)),
  owner_id uuid not null references users(id) on delete cascade,
  city_id text not null references regions(id) on delete restrict,
  category_id text not null references categories(id) on delete restrict,
  event_type_id text references event_types(id) on delete set null,
  event_date date not null,
  guests int check (guests between 1 and 20000),
  venue_area text not null default '' check (length(venue_area) <= 80),
  budget_min_minor bigint check (budget_min_minor >= 0),
  budget_max_minor bigint check (budget_max_minor >= 0),
  currency char(3) not null,
  details text not null check (length(details) between 10 and 1000),
  status text not null default 'open' check (status in ('open','chosen','closed')),
  chosen_quote_id text,
  created_at timestamptz not null default now()
);
create index on quote_requests (city_id, category_id, status);
create index on quote_requests (owner_id, created_at desc);

create table quotes (
  id text primary key default ('qt-' || substr(gen_random_uuid()::text,1,12)),
  request_id text not null references quote_requests(id) on delete cascade,
  vendor_id text not null references vendors(id) on delete cascade,
  total_minor bigint not null check (total_minor > 0),
  included text not null check (length(included) >= 10),
  not_included text not null default '',
  date_free boolean not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (request_id, vendor_id)
);
create index on quotes (vendor_id);
$sql$;
  insert into schema_migrations(name) values ('012_quotes.sql');
  raise notice 'applied 012_quotes.sql';
 end if;
end $mig$;

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='013_listing_paused.sql') then
  execute $sql$alter table services drop constraint if exists services_status_check;
alter table services add constraint services_status_check check (status in ('draft','live','paused'));
alter table equipment drop constraint if exists equipment_status_check;
alter table equipment add constraint equipment_status_check check (status in ('draft','live','paused'));
$sql$;
  insert into schema_migrations(name) values ('013_listing_paused.sql');
  raise notice 'applied 013_listing_paused.sql';
 end if;
end $mig$;

do $mig$ begin
 if not exists (select 1 from schema_migrations where name='014_enquiries.sql') then
  execute $sql$-- Call enquiries taken by the phone voice agent. Reviewed by an admin at /admin/enquiries.
create table enquiries (
  id uuid primary key default gen_random_uuid(),
  source text default 'voice',
  caller_name text, caller_phone text, event_type text, event_date date null, city text,
  question text not null,
  urgent boolean default false,
  language text, conversation_id text null,
  status text default 'new' check (status in ('new','called_back','closed')),
  created_at timestamptz default now()
);
create index on enquiries (created_at desc);
$sql$;
  insert into schema_migrations(name) values ('014_enquiries.sql');
  raise notice 'applied 014_enquiries.sql';
 end if;
end $mig$;
