-- RupeeTrade Journal — Complete Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Run this script once in Supabase Dashboard -> SQL Editor.

-- 1. User Profiles (auto-created on Email/Password or Google/Gmail OAuth signup)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default 'Trader',
  avatar_url text,
  auth_provider text not null default 'email',
  default_broker_id text not null default 'zerodha',
  starting_capital numeric not null default 500000,
  max_daily_loss numeric not null default 6000,
  max_trades_per_day integer not null default 3,
  risk_per_trade_pct numeric not null default 1.5,
  custom_charges jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Trigger to auto-create profile on sign up (supports Google OAuth metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, avatar_url, auth_provider)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, 'trader'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(new.raw_app_meta_data ->> 'provider', 'email')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. User Workspace Snapshot (Trades, Accounts, Capital Ledger, Rules, Playbooks, Journal)
-- Using a JSONB document table keyed by auth.uid() keeps client sync instantaneous
-- while enforcing strict PostgreSQL Row-Level Security per user.
create table if not exists public.workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  trades jsonb not null default '[]'::jsonb,
  accounts jsonb not null default '[]'::jsonb,
  capital_ledger jsonb not null default '[]'::jsonb,
  rules jsonb not null default '[]'::jsonb,
  playbooks jsonb not null default '[]'::jsonb,
  journal_entries jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

create policy "Users can read own workspace"
  on public.workspaces for select using (auth.uid() = user_id);
create policy "Users can insert own workspace"
  on public.workspaces for insert with check (auth.uid() = user_id);
create policy "Users can update own workspace"
  on public.workspaces for update using (auth.uid() = user_id);
create policy "Users can delete own workspace"
  on public.workspaces for delete using (auth.uid() = user_id);
