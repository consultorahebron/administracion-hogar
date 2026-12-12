begin;
create table if not exists public.hogar_miembros (
  usuario uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.hogar_caja (
  id int primary key check(id=1),
  revision integer not null default 0,
  datos jsonb not null default '{"start":0,"list":[],"extra":[]}'::jsonb,
  logo text,
  check(jsonb_typeof(datos->'list')='array' and jsonb_typeof(datos->'start')='number')
);
insert into public.hogar_caja(id) values(1) on conflict do nothing;
alter table public.hogar_miembros enable row level security;
alter table public.hogar_caja enable row level security;
revoke all on public.hogar_miembros, public.hogar_caja from public, anon, authenticated;
grant select on public.hogar_miembros, public.hogar_caja to authenticated;
grant update(datos,revision,logo) on public.hogar_caja to authenticated;
drop policy if exists miembro on public.hogar_miembros;
create policy miembro on public.hogar_miembros for select to authenticated using (usuario=(select auth.uid()));
drop policy if exists familia on public.hogar_caja;
create policy familia on public.hogar_caja for all to authenticated
using (exists (select 1 from public.hogar_miembros where usuario=(select auth.uid())))
with check (exists (select 1 from public.hogar_miembros where usuario=(select auth.uid())));
commit;