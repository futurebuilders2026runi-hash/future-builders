-- The server alone can access the board state.
begin;

create table if not exists public.workshop_board_state (
  workshop text primary key,
  revision integer not null default 0,
  notes jsonb not null default '[]'::jsonb check (jsonb_typeof(notes) = 'array')
);

alter table public.workshop_board_state
  add column if not exists profiles jsonb not null default '[]'::jsonb check (jsonb_typeof(profiles) = 'array');

insert into public.workshop_board_state (workshop)
values ('base44-2026-12')
on conflict (workshop) do nothing;

alter table public.workshop_board_state enable row level security;
revoke all on public.workshop_board_state from anon, authenticated;
grant select, update on public.workshop_board_state to service_role;

commit;
