alter table public.cars add column photo_cutout text, add column spin text[];
comment on column public.cars.photo_cutout is 'Front photo on a transparent background, used for the floating cars.';
comment on column public.cars.spin is 'Frames of a 360-degree turn, in order.';
