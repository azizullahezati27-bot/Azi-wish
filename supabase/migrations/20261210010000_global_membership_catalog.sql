-- AZi global membership catalog and subscription ledger.
-- Checkout is intentionally not enabled until a compliant payment provider is selected.
create table if not exists public.azi_membership_plans (
  plan_code text primary key check (plan_code in ('free','plus','creator')),
  display_name text not null,
  monthly_price_usd numeric(8,2),
  features jsonb not null default '[]'::jsonb,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  check (monthly_price_usd is null or monthly_price_usd >= 0)
);
insert into public.azi_membership_plans(plan_code,display_name,monthly_price_usd,features)
values
 ('free','AZi Free',0,'["Watch public videos","Create a profile","Join public communities"]'::jsonb),
 ('plus','AZi Plus',null,'["Ad-light experience (planned)","Expanded personal library (planned)","Profile customization (planned)"]'::jsonb),
 ('creator','AZi Creator',null,'["Creator analytics (planned)","Audience tools (planned)","Monetization application access"]'::jsonb)
on conflict(plan_code) do nothing;

create table if not exists public.azi_user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null references public.azi_membership_plans(plan_code),
  status text not null default 'pending' check (status in ('pending','active','past_due','cancelled','expired')),
  billing_provider text,
  provider_customer_ref text,
  provider_subscription_ref text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists azi_user_subscriptions_user_created_idx
  on public.azi_user_subscriptions(user_id,created_at desc);
alter table public.azi_membership_plans enable row level security;
alter table public.azi_user_subscriptions enable row level security;
drop policy if exists "Anyone can view available AZi membership plans" on public.azi_membership_plans;
create policy "Anyone can view available AZi membership plans"
  on public.azi_membership_plans for select to anon, authenticated using (is_available = true);
drop policy if exists "Users can view own AZi subscriptions" on public.azi_user_subscriptions;
create policy "Users can view own AZi subscriptions"
  on public.azi_user_subscriptions for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.azi_membership_plans to anon, authenticated;
grant select on public.azi_user_subscriptions to authenticated;
revoke insert,update,delete on public.azi_membership_plans from anon,authenticated;
revoke insert,update,delete on public.azi_user_subscriptions from anon,authenticated;