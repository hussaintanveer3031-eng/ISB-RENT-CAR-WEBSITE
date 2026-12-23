-- Full booking requests: times, destination, passengers, a reference, and an estimate worked out by the database.

alter table public.cars
  add column units smallint not null default 1 check (units between 0 and 200),
  add column transmission text check (transmission in ('Automatic','Manual')),
  add column fuel text check (fuel in ('Petrol','Diesel','Hybrid','Electric')),
  add column features text[] not null default '{}' check (cardinality(features) <= 20);
comment on column public.cars.units is 'How many of this car the business has. Used to work out when it is fully booked.';

alter table public.enquiries
  add column ref text unique check (ref ~ '^ISB-[A-HJ-NP-Z2-9]{6}$'),
  add column pickup_time time,
  add column return_time time,
  add column destination text check (char_length(destination) <= 160),
  add column passengers smallint check (passengers between 1 and 60),
  add column days smallint,
  add column estimate_pkr integer,
  add constraint enquiries_return_after_pickup check (
    pickup_date is null or return_date is null or pickup_time is null or return_time is null
    or return_date + return_time > pickup_date + pickup_time);
comment on column public.enquiries.estimate_pkr is 'Set by the database from the car rates. A visitor cannot write it.';

create index enquiries_booked_idx on public.enquiries (car_id, pickup_date) where status = 'booked';

-- Days are 24 hours, and a part day counts as a full one. src/lib.ts quote() uses the same rule.
create function private.price_enquiry() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  c record;
  left_days integer;
  total integer := 0;
begin
  new.days := null;
  new.estimate_pkr := null;
  if new.pickup_date is null or new.return_date is null then return new; end if;
  if new.return_date - new.pickup_date > 365 then
    raise exception 'Choose dates less than a year apart.' using errcode = 'P0001';
  end if;
  new.days := greatest(1, ceil(extract(epoch from
    (new.return_date + coalesce(new.return_time, '10:00')) - (new.pickup_date + coalesce(new.pickup_time, '10:00'))) / 86400));
  select price_day, price_week, price_month into c from public.cars where id = new.car_id and active;
  if c.price_day is null then return new; end if;
  left_days := new.days;
  if c.price_month is not null then total := total + left_days / 30 * c.price_month; left_days := left_days % 30; end if;
  if c.price_week is not null then total := total + left_days / 7 * c.price_week; left_days := left_days % 7; end if;
  new.estimate_pkr := total + left_days * c.price_day;
  return new;
end $$;
revoke all on function private.price_enquiry() from public, anon, authenticated;
create trigger price_enquiry before insert on public.enquiries for each row execute function private.price_enquiry();

-- Which cars are fully booked between two times. Returns car ids only, never anything about the customer.
create function public.booked_cars(from_time timestamp, to_time timestamp) returns table (car_id bigint)
language sql stable security definer set search_path = ''
as $$
  select c.id from public.cars c
  where c.active and c.units <= (
    select count(*) from public.enquiries e
    where e.car_id = c.id and e.status = 'booked'
      and e.pickup_date + coalesce(e.pickup_time, '00:00') < to_time
      and coalesce(e.return_date, e.pickup_date) + coalesce(e.return_time, '23:59') > from_time)
$$;
revoke all on function public.booked_cars(timestamp, timestamp) from public;
grant execute on function public.booked_cars(timestamp, timestamp) to anon, authenticated;

grant insert (ref, pickup_time, return_time, destination, passengers) on public.enquiries to anon, authenticated;
