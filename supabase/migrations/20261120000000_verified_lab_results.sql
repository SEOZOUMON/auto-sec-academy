create table public.verified_lab_results (
  proof_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  scenario_id text not null,
  scenario_version text not null,
  assessed_at timestamptz not null default now(),
  evidence jsonb not null check (jsonb_typeof(evidence) = 'object'),
  constraint verified_lab_results_user_scenario_version_key
    unique (user_id, scenario_id, scenario_version)
);

alter table public.verified_lab_results enable row level security;
revoke all on table public.verified_lab_results from public, anon, authenticated, service_role;
grant select, insert on table public.verified_lab_results to service_role;
