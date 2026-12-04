-- Quote requests for bigger events. The customer asks, vendors in the city reply in one format, the customer chooses.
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
