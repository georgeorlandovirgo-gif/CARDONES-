-- Atomic daily AI request budget; intentionally conservative.
create table if not exists public.cardones_ai_daily (day date primary key, used integer not null check(used between 0 and 150));
alter table public.cardones_ai_daily enable row level security;
revoke all on public.cardones_ai_daily from anon, authenticated;
create or replace function public.take_cardones_ai_slot() returns boolean language plpgsql security definer set search_path=public as $$
declare n integer;
begin
 insert into public.cardones_ai_daily(day,used) values ((now() at time zone 'UTC')::date,1)
 on conflict(day) do update set used=cardones_ai_daily.used+1 where cardones_ai_daily.used<150 returning used into n;
 return n is not null;
end;
$$;
revoke all on function public.take_cardones_ai_slot() from public,anon,authenticated;
grant execute on function public.take_cardones_ai_slot() to service_role;
