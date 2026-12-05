-- Cars are for every event, not only weddings; live art is a new entertainment category.
update categories set name = 'Travel and cars' where id = 'k-car';
insert into categories (id, slug, name, kind, icon) values
  ('k-liveart', 'live-art', 'Live art and caricatures', 'service', 'PaintBrushBroad')
on conflict (id) do nothing;
