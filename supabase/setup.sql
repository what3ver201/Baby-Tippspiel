-- ═══════════════════════════════════════════════════════════════
--  Baby-Tippspiel · Supabase-Einrichtung
--  1. In Supabase: SQL Editor → New query → dieses Skript einfügen
--  2. Unten bei  'HIER-DEIN-ADMIN-PASSWORT'  dein Passwort eintragen
--  3. Run
--  Gäste brauchen kein Konto: Sie dürfen nur über die Funktionen
--  unten Tipps lesen und abgeben. Bezahlstatus sieht nur der Admin.
-- ═══════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.tips (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 2 and 60),
  gender      text not null check (gender in ('m','w')),
  birth_date  date not null check (birth_date between date '2026-12-01' and date '2027-01-31'),
  paid        boolean not null default false,
  paid_at     timestamptz,
  note        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.settings (
  id            int primary key default 1 check (id = 1),
  admin_hash    text not null,
  result_gender text check (result_gender in ('m','w')),
  result_date   date
);

-- Direkter Tabellenzugriff ist für Gäste komplett gesperrt (RLS ohne Policies).
alter table public.tips     enable row level security;
alter table public.settings enable row level security;

insert into public.settings (id, admin_hash)
values (1, extensions.crypt('HIER-DEIN-ADMIN-PASSWORT', extensions.gen_salt('bf')))
on conflict (id) do update set admin_hash = excluded.admin_hash;

-- ── interne Passwortprüfung ───────────────────────────────────
create or replace function public._is_admin(pw text) returns boolean
language sql security definer set search_path = public, extensions as $$
  select exists (select 1 from settings where admin_hash = crypt(coalesce(pw,''), admin_hash));
$$;
revoke all on function public._is_admin(text) from public, anon, authenticated;

-- ── öffentlich ────────────────────────────────────────────────
create or replace function public.public_tips()
returns table (id uuid, name text, gender text, birth_date date, created_at timestamptz)
language sql security definer set search_path = public as $$
  select id, name, gender, birth_date, created_at from tips order by birth_date, created_at;
$$;

create or replace function public.public_result()
returns table (result_gender text, result_date date)
language sql security definer set search_path = public as $$
  select result_gender, result_date from settings where id = 1;
$$;

create or replace function public.submit_tip(p_name text, p_gender text, p_date date)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if now() >= timestamptz '2026-12-25 00:00:00 Europe/Berlin' then
    raise exception 'Tippschluss ist vorbei.';
  end if;
  if (select result_date from settings where id = 1) is not null then
    raise exception 'Das Baby ist schon da.';
  end if;
  if (select count(*) from tips where created_at > now() - interval '1 minute') > 30 then
    raise exception 'Zu viele Tipps gerade. Bitte kurz warten.';
  end if;
  insert into tips (name, gender, birth_date) values (btrim(p_name), p_gender, p_date)
  returning id into new_id;
  return new_id;
end $$;

-- ── Admin (jede Funktion prüft das Passwort) ──────────────────
create or replace function public.admin_login(pw text) returns boolean
language sql security definer set search_path = public as $$ select _is_admin(pw); $$;

create or replace function public.admin_tips(pw text) returns setof public.tips
language plpgsql security definer set search_path = public as $$
begin
  if not _is_admin(pw) then raise exception 'Falsches Passwort.'; end if;
  return query select * from tips order by created_at;
end $$;

create or replace function public.admin_set_paid(pw text, p_id uuid, p_paid boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _is_admin(pw) then raise exception 'Falsches Passwort.'; end if;
  update tips set paid = p_paid, paid_at = case when p_paid then now() end where id = p_id;
end $$;

create or replace function public.admin_save_tip(pw text, p_id uuid, p_name text, p_gender text,
  p_date date, p_paid boolean, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not _is_admin(pw) then raise exception 'Falsches Passwort.'; end if;
  if p_id is null then
    insert into tips (name, gender, birth_date, paid, paid_at, note)
    values (btrim(p_name), p_gender, p_date, p_paid, case when p_paid then now() end, p_note)
    returning id into rid;
  else
    update tips set name = btrim(p_name), gender = p_gender, birth_date = p_date, note = p_note,
      paid_at = case when p_paid and not paid then now() when not p_paid then null else paid_at end,
      paid = p_paid
    where id = p_id returning id into rid;
  end if;
  return rid;
end $$;

create or replace function public.admin_delete_tip(pw text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _is_admin(pw) then raise exception 'Falsches Passwort.'; end if;
  delete from tips where id = p_id;
end $$;

create or replace function public.admin_set_result(pw text, p_gender text, p_date date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _is_admin(pw) then raise exception 'Falsches Passwort.'; end if;
  update settings set result_gender = p_gender, result_date = p_date where id = 1;
end $$;

grant execute on function public.public_tips(), public.public_result(),
  public.submit_tip(text,text,date), public.admin_login(text), public.admin_tips(text),
  public.admin_set_paid(text,uuid,boolean), public.admin_save_tip(text,uuid,text,text,date,boolean,text),
  public.admin_delete_tip(text,uuid), public.admin_set_result(text,text,date)
to anon, authenticated;
