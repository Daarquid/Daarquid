-- PreStocks Fantasy League — database schema (idempotent; safe to re-run)
create table if not exists users (
  wallet text primary key,
  created_at timestamptz not null default now()
);

create table if not exists price_snapshots (
  coingecko_id text not null,
  taken_at timestamptz not null,           -- hour bucket (UTC)
  price_usd double precision not null,
  primary key (coingecko_id, taken_at)
);
create index if not exists price_snapshots_taken_at on price_snapshots (taken_at desc);

create table if not exists liquidity_snapshots (
  coingecko_id text not null,
  taken_at timestamptz not null,
  liquidity_usd double precision,
  primary key (coingecko_id, taken_at)
);

create table if not exists rounds (
  id text primary key,                     -- gw-YYYY-MM-DD | sprint-YYYY-MM-DD
  league text not null check (league in ('global','sprint')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'open' check (status in ('open','live','final')),
  credits jsonb not null default '{}',
  excluded jsonb not null default '[]',
  start_prices jsonb,
  weekend_prices jsonb,
  end_prices jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists squads (
  wallet text not null references users(wallet),
  round_id text not null references rounds(id),
  league text not null,
  picks jsonb not null,
  captain text not null,
  chip text,
  transfers int not null default 0,
  transfer_hit int not null default 0,
  points double precision not null default 0,
  breakdown jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (wallet, round_id)            -- one squad per wallet per round
);
create index if not exists squads_round_points on squads (round_id, points desc);

create table if not exists chips (
  wallet text not null,
  chip text not null check (chip in ('triple_captain','weekend_warrior','free_hit')),
  round_id text not null,
  primary key (wallet, chip)                -- each chip once a season
);

create table if not exists winners (
  round_id text not null,
  rank int not null,
  wallet text not null,
  prize_usd numeric not null,
  token_symbol text not null,
  tx_signature text,
  paid_at timestamptz,
  primary key (round_id, rank)
);

create table if not exists purchases (
  signature text primary key,
  wallet text not null,
  usdc_amount numeric not null,
  output jsonb,
  created_at timestamptz not null default now()
);

create or replace view latest_prices as
  select distinct on (coingecko_id) coingecko_id, taken_at, price_usd
  from price_snapshots order by coingecko_id, taken_at desc;

create or replace view latest_liquidity as
  select distinct on (coingecko_id) coingecko_id, taken_at, liquidity_usd
  from liquidity_snapshots order by coingecko_id, taken_at desc;

-- Only the server (service_role) touches data. RLS on + no policies = the public anon key can read/write nothing.
alter table users enable row level security;
alter table price_snapshots enable row level security;
alter table liquidity_snapshots enable row level security;
alter table rounds enable row level security;
alter table squads enable row level security;
alter table chips enable row level security;
alter table winners enable row level security;
alter table purchases enable row level security;
alter view latest_prices set (security_invoker = true);
alter view latest_liquidity set (security_invoker = true);

-- Newer Supabase projects don't auto-grant API roles on new tables: give the server role (service_role) access.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
