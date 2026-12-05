-- Call enquiries taken by the phone voice agent. Reviewed by an admin at /admin/enquiries.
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
