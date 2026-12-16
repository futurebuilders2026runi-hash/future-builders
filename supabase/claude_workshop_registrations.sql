create table if not exists public.claude_workshop_registrations (
  id uuid primary key default gen_random_uuid(),
  "fullName" text not null,
  phone text not null,
  email text not null unique,
  year text not null,
  degree text not null,
  "aiBackground" text not null,
  "claudeAccount" text not null check ("claudeAccount" in ('yes', 'no')),
  locale text not null check (locale in ('he', 'en')),
  "submittedAt" timestamptz not null default now()
);

alter table public.claude_workshop_registrations enable row level security;
revoke all on public.claude_workshop_registrations from public, anon, authenticated;
grant select, insert on public.claude_workshop_registrations to service_role;
notify pgrst, 'reload schema';
