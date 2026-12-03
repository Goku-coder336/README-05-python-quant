-- Gear handover and return photos. owner_id is the booking id. Kept as evidence for the deposit:
-- either side can add, nobody can delete, and each photo records who added it and when.
alter table media drop constraint media_owner_kind_check;
alter table media add constraint media_owner_kind_check check (owner_kind in ('vendor','service','equipment','handover','return'));
alter table media add column uploaded_by uuid references users(id) on delete set null;
