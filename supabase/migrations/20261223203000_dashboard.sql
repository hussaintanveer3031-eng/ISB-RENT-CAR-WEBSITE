-- What the dashboard needs: business details anyone can read and admins can edit, and one-time links that let an admin add another.

create table public.settings (
  id boolean primary key default true check (id),
  whatsapp text not null check (whatsapp ~ '^[1-9][0-9]{9,14}$'),
  address text not null check (char_length(btrim(address)) between 5 and 240),
  facebook text check (facebook ~ '^https://' and char_length(facebook) <= 300),
  instagram text check (instagram ~ '^https://' and char_length(instagram) <= 300),
  youtube text check (youtube ~ '^https://' and char_length(youtube) <= 300),
  tiktok text check (tiktok ~ '^https://' and char_length(tiktok) <= 300),
  x text check (x ~ '^https://' and char_length(x) <= 300),
  snapchat text check (snapchat ~ '^https://' and char_length(snapchat) <= 300),
  linkedin text check (linkedin ~ '^https://' and char_length(linkedin) <= 300),
  updated_at timestamptz not null default now()
);
comment on table public.settings is 'One row. Bookings open WhatsApp on this number.';
insert into public.settings (whatsapp, address, facebook, instagram, youtube, x, snapchat, linkedin) values (
  '923124891113',
  'Office 201, 2nd Floor, Chinar Plaza, D, Main PWD Road, PWD Housing Society, Islamabad 45710',
  'https://www.facebook.com/isbrentacar.pk',
  'https://www.instagram.com/islamabad_rent_a_car',
  'https://youtube.com/channel/UCU_TywujCjVx2gtF_eY3o2w',
  'https://twitter.com/rent_islamabad',
  'https://www.snapchat.com/add/isbrentacar.pk',
  'https://www.linkedin.com/in/islamabad-rent-a-car-8a83a2209');
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
grant select on public.settings to anon, authenticated;
grant update (whatsapp, address, facebook, instagram, youtube, tiktok, x, snapchat, linkedin) on public.settings to authenticated;
create policy "public reads settings" on public.settings for select to anon, authenticated using (true);
create policy "admin updates settings" on public.settings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create trigger touch_settings before update on public.settings for each row execute function private.touch_updated_at();

-- One-time codes. Only a hash is kept, so reading this table does not give anyone a working code.
create table private.admin_invites (
  code_hash text primary key,
  created_by uuid references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null
);
alter table private.admin_invites enable row level security;

create function private.invite_hash(code text) returns text
language sql immutable set search_path = ''
as $$ select encode(extensions.digest(code, 'sha256'), 'hex') $$;
revoke all on function private.invite_hash(text) from public, anon, authenticated;

create function public.create_admin_invite() returns text
language plpgsql security definer set search_path = ''
as $$
declare code text := encode(extensions.gen_random_bytes(20), 'hex');
begin
  if not private.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  insert into private.admin_invites (code_hash, created_by) values (private.invite_hash(code), (select auth.uid()));
  return code;
end $$;

-- Empty for anyone who is not an admin, which is also how the dashboard checks the account.
create function public.list_admins() returns table (user_id uuid, email text, added timestamptz, you boolean)
language sql stable security definer set search_path = ''
as $$
  select a.user_id, u.email::text, a.created_at, a.user_id = (select auth.uid())
  from private.admins a join auth.users u on u.id = a.user_id
  where private.is_admin() order by a.created_at
$$;

create function public.remove_admin(target uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  if target = (select auth.uid()) then raise exception 'You cannot remove yourself.' using errcode = 'P0001'; end if;
  delete from private.admins where user_id = target;
  delete from private.admin_invites where created_by = target and used_at is null;
end $$;

-- The two below are for the admin-signup function only.
create function public.check_admin_invite(code text, for_email text) returns table (valid boolean, existing uuid)
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from private.admin_invites where code_hash = private.invite_hash(code) and used_at is null and expires_at > now()),
         (select id from auth.users where lower(email) = lower(for_email) limit 1)
$$;
create function public.use_admin_invite(code text, new_admin uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update private.admin_invites set used_at = now(), used_by = new_admin
    where code_hash = private.invite_hash(code) and used_at is null and expires_at > now();
  if not found then return false; end if;
  insert into private.admins (user_id) values (new_admin) on conflict do nothing;
  return true;
end $$;

revoke all on function public.create_admin_invite(), public.list_admins(), public.remove_admin(uuid),
  public.check_admin_invite(text, text), public.use_admin_invite(text, uuid) from public, anon, authenticated;
grant execute on function public.create_admin_invite(), public.list_admins(), public.remove_admin(uuid) to authenticated;
grant execute on function public.check_admin_invite(text, text), public.use_admin_invite(text, uuid) to service_role;
