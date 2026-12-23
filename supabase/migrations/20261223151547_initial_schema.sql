create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.admins enable row level security;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.admins where user_id = (select auth.uid())) $$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create table public.cars (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 2 and 80),
  make text not null,
  category text not null check (category in ('Hatchback','Sedan','SUV','Pickup','Van','Coaster','Luxury')),
  shape text not null check (shape in ('hatch','sedan','suv','pickup','van','bus')),
  seats smallint check (seats between 1 and 60),
  price_day integer check (price_day > 0),
  price_week integer check (price_week > 0),
  price_month integer check (price_month > 0),
  photo_front text, photo_rear text, photo_side text,
  featured boolean not null default false,
  active boolean not null default true,
  sort smallint not null default 100,
  updated_at timestamptz not null default now()
);
comment on column public.cars.price_day is 'PKR per day. Null means price on call.';
alter table public.cars enable row level security;

create table public.gallery (
  id bigint generated always as identity primary key,
  image text not null,
  caption text not null default '' check (char_length(caption) <= 140),
  sort smallint not null default 100,
  created_at timestamptz not null default now()
);
alter table public.gallery enable row level security;

create table public.enquiries (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{7,20}$'),
  email text check (email is null or (char_length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  car_id bigint references public.cars(id) on delete set null,
  service text check (char_length(service) <= 60),
  pickup_date date,
  return_date date,
  pickup_location text check (char_length(pickup_location) <= 160),
  message text check (char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new','contacted','booked','closed')),
  created_at timestamptz not null default now(),
  check (return_date is null or pickup_date is null or return_date >= pickup_date)
);
create index enquiries_created_idx on public.enquiries (created_at desc);
create index enquiries_car_idx on public.enquiries (car_id);
alter table public.enquiries enable row level security;

-- Basic flood protection: per phone number, and for the whole table.
create function private.limit_enquiries() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.enquiries
      where regexp_replace(phone, '\D', '', 'g') = regexp_replace(new.phone, '\D', '', 'g')
        and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.enquiries where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Too many requests. Please try again later or use WhatsApp.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function private.limit_enquiries() from public, anon, authenticated;
create trigger limit_enquiries before insert on public.enquiries
  for each row execute function private.limit_enquiries();

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger touch_cars before update on public.cars for each row execute function private.touch_updated_at();

-- Table privileges: start from nothing, then grant only what each role needs.
revoke all on public.cars, public.gallery, public.enquiries from anon, authenticated;
grant select on public.cars, public.gallery to anon, authenticated;
grant insert, update, delete on public.cars, public.gallery to authenticated;
grant insert (name, phone, email, car_id, service, pickup_date, return_date, pickup_location, message)
  on public.enquiries to anon, authenticated;
grant select, delete on public.enquiries to authenticated;
grant update (status) on public.enquiries to authenticated;

create policy "public reads active cars" on public.cars for select to anon using (active);
create policy "signed-in reads cars" on public.cars for select to authenticated using (active or (select private.is_admin()));
create policy "admin inserts cars" on public.cars for insert to authenticated with check ((select private.is_admin()));
create policy "admin updates cars" on public.cars for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin deletes cars" on public.cars for delete to authenticated using ((select private.is_admin()));

create policy "public reads gallery" on public.gallery for select to anon, authenticated using (true);
create policy "admin inserts gallery" on public.gallery for insert to authenticated with check ((select private.is_admin()));
create policy "admin updates gallery" on public.gallery for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin deletes gallery" on public.gallery for delete to authenticated using ((select private.is_admin()));

create policy "anyone sends an enquiry" on public.enquiries for insert to anon, authenticated with check (true);
create policy "admin reads enquiries" on public.enquiries for select to authenticated using ((select private.is_admin()));
create policy "admin updates enquiries" on public.enquiries for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin deletes enquiries" on public.enquiries for delete to authenticated using ((select private.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 15728640, array['image/jpeg','image/png','image/webp','image/avif']);
create policy "admin lists photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and (select private.is_admin()));
create policy "admin uploads photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select private.is_admin()));
create policy "admin updates photos" on storage.objects for update to authenticated using (bucket_id = 'photos' and (select private.is_admin())) with check (bucket_id = 'photos' and (select private.is_admin()));
create policy "admin deletes photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select private.is_admin()));
