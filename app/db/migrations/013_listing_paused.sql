alter table services drop constraint if exists services_status_check;
alter table services add constraint services_status_check check (status in ('draft','live','paused'));
alter table equipment drop constraint if exists equipment_status_check;
alter table equipment add constraint equipment_status_check check (status in ('draft','live','paused'));
