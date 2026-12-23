-- Places for what only the business can supply: how each car is hired out, and real customer reviews.
alter table public.cars add column driver text check (driver in ('With driver', 'Self-drive', 'With driver or self-drive'));

create table public.reviews (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 60),
  body text not null check (char_length(body) between 10 and 600),
  rating smallint check (rating between 1 and 5),
  link text check (link ~ '^https://' and char_length(link) <= 300),
  created_at timestamptz not null default now()
);
comment on table public.reviews is 'Real reviews only, added on the dashboard. link points to the original, such as Google.';
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (name, body, rating, link), delete on public.reviews to authenticated;
create policy "public reads reviews" on public.reviews for select to anon, authenticated using (true);
create policy "admin inserts reviews" on public.reviews for insert to authenticated with check ((select private.is_admin()));
create policy "admin deletes reviews" on public.reviews for delete to authenticated using ((select private.is_admin()));
