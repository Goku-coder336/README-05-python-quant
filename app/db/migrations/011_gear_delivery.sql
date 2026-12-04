alter table equipment
  add column handover text not null default 'pickup' check (handover in ('pickup','delivery','both')),
  add column delivery_fee_minor bigint not null default 0 check (delivery_fee_minor >= 0),
  add column setup_included boolean not null default false;
