-- Chay doan SQL nay trong muc SQL Editor cua Supabase
create table if not exists hs_policies (
  id uuid default gen_random_uuid() primary key,
  hs_code text not null,
  product_name text not null,
  direction text default 'BOTH', -- IMPORT | EXPORT | BOTH
  required_docs text not null,
  co_tariff text default '',
  notes text default '',
  updated_at timestamptz default now()
);

create table if not exists shipments (
  id text primary key,
  file_no text not null,
  title text not null,
  direction text default 'IMPORT',
  target_co text default 'Form D',
  docs jsonb not null default '{}'::jsonb,
  audit_results jsonb not null default '[]'::jsonb,
  updated_at timestamptz default now()
);

-- Bat RLS va cho phep doc cong khai, ghi thong qua API Server (Service Role Key)
alter table hs_policies enable row level security;
alter table shipments enable row level security;

create policy "Public read hs_policies" on hs_policies for select using (true);
create policy "Public read shipments" on shipments for select using (true);
