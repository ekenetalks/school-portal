-- ============================================================================
-- 001_init.sql — Single-School Management Schema, RLS & Audit Triggers
-- ============================================================================

-- 1. Extensions
create extension if not exists "pgcrypto";

-- 2. Enum Types
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('admin', 'teacher', 'student', 'parent');
  end if;

  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum ('cash', 'bank_transfer', 'pos', 'cheque');
  end if;

  if not exists (select 1 from pg_type where typname = 'ledger_entry_type') then
    create type public.ledger_entry_type as enum ('payment', 'adjustment', 'reversal');
  end if;
end
$$;

-- 4. Profiles Table (synced from auth.users; role cannot be self-elevated)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  role public.user_role not null default 'student',
  student_code text unique,
  class_name text,
  guardian_id uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_guardian_id on public.profiles(guardian_id);

-- Auto-create profile on auth.users insert (always lowest privilege: 'student')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, 'user'), '@', 1)
  );

  insert into public.profiles (id, full_name, role, is_active)
  values (new.id, left(derived_name, 120), 'student', true)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Helper Function for RLS Role Checks (SECURITY DEFINER, locked search_path)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and is_active = true;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'teacher'), false);
$$;



-- 5. Manual Payments Ledger (append-friendly bookkeeping; use reversals for refunds)
create table if not exists public.payments_ledger (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete restrict,
  entry_type public.ledger_entry_type not null default 'payment',
  amount numeric(12, 2) not null check (amount > 0 and amount <= 10000000),
  currency text not null default 'NGN' check (currency in ('NGN', 'USD', 'GBP')),
  payment_method public.payment_method not null,
  receipt_code text not null unique check (receipt_code ~ '^[A-Z0-9-]{4,40}$'),
  term text not null check (char_length(trim(term)) between 2 and 40),
  academic_year text not null check (academic_year ~ '^\d{4}/\d{4}$'),
  notes text check (notes is null or char_length(notes) <= 300),
  reference_entry_id uuid references public.payments_ledger(id) on delete restrict,
  recorded_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_ledger_student on public.payments_ledger(student_id);
create index if not exists idx_payments_ledger_term_year on public.payments_ledger(academic_year, term);
create index if not exists idx_payments_ledger_created_at on public.payments_ledger(created_at desc);

-- 6. Student Results / Grades Table
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null check (char_length(trim(subject)) between 2 and 80),
  term text not null check (char_length(trim(term)) between 2 and 40),
  academic_year text not null check (academic_year ~ '^\d{4}/\d{4}$'),
  ca_score numeric(5, 2) not null check (ca_score >= 0 and ca_score <= 40),
  exam_score numeric(5, 2) not null check (exam_score >= 0 and exam_score <= 60),
  total_score numeric(5, 2) generated always as (ca_score + exam_score) stored,
  remark text check (remark is null or char_length(remark) <= 150),
  recorded_by uuid not null references public.profiles(id) on delete restrict,
  updated_at timestamptz not null default now(),
  unique (student_id, subject, term, academic_year)
);

create index if not exists idx_results_student_term on public.results(student_id, academic_year, term);

-- 7. Immutable Audit Logs Table
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_role text,
  table_name text not null,
  record_id text not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_table_record on public.audit_logs(table_name, record_id);
create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);

-- Generic Audit Trigger Function
create or replace function public.log_table_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_role text;
  v_record_id text;
begin
  v_actor_id := auth.uid();

  if v_actor_id is not null then
    select role::text into v_actor_role
    from public.profiles
    where id = v_actor_id;
  end if;

  if tg_op = 'DELETE' then
    v_record_id := coalesce(old.id::text, '');
    insert into public.audit_logs (actor_id, actor_role, table_name, record_id, action, old_data, new_data)
    values (v_actor_id, v_actor_role, tg_table_name, v_record_id, tg_op, to_jsonb(old), null);
    return old;
  elsif tg_op = 'UPDATE' then
    v_record_id := coalesce(new.id::text, '');
    insert into public.audit_logs (actor_id, actor_role, table_name, record_id, action, old_data, new_data)
    values (v_actor_id, v_actor_role, tg_table_name, v_record_id, tg_op, to_jsonb(old), to_jsonb(new));
    return new;
  else
    v_record_id := coalesce(new.id::text, '');
    insert into public.audit_logs (actor_id, actor_role, table_name, record_id, action, old_data, new_data)
    values (v_actor_id, v_actor_role, tg_table_name, v_record_id, tg_op, null, to_jsonb(new));
    return new;
  end if;
end;
$$;

-- Prevent UPDATE/DELETE on audit_logs (append-only ledger of actions)
create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only and cannot be modified or deleted.';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_mutation();

-- Attach audit triggers to sensitive tables
drop trigger if exists trg_audit_profiles on public.profiles;
create trigger trg_audit_profiles
  after insert or update or delete on public.profiles
  for each row execute function public.log_table_audit();

drop trigger if exists trg_audit_payments_ledger on public.payments_ledger;
create trigger trg_audit_payments_ledger
  after insert or update or delete on public.payments_ledger
  for each row execute function public.log_table_audit();

drop trigger if exists trg_audit_results on public.results;
create trigger trg_audit_results
  after insert or update or delete on public.results
  for each row execute function public.log_table_audit();

-- Keep updated_at fresh on profiles and results
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_results_updated_at on public.results;
create trigger trg_results_updated_at
  before update on public.results
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. Row-Level Security (Strict Deny-by-Default)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.payments_ledger enable row level security;
alter table public.results enable row level security;
alter table public.audit_logs enable row level security;

-- PROFILES policies
create policy "profiles_select_own_or_guardian_or_staff"
  on public.profiles for select
  using (
    id = auth.uid()
    or guardian_id = auth.uid()
    or public.is_staff()
  );

create policy "profiles_insert_admin_only"
  on public.profiles for insert
  with check (public.is_admin());

create policy "profiles_update_admin_only"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "profiles_delete_admin_only"
  on public.profiles for delete
  using (public.is_admin());

-- PAYMENTS_LEDGER policies
create policy "ledger_select_owner_guardian_or_admin"
  on public.payments_ledger for select
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = payments_ledger.student_id
        and p.guardian_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "ledger_insert_admin_only"
  on public.payments_ledger for insert
  with check (
    public.is_admin()
    and recorded_by = auth.uid()
  );

-- Bookkeeping integrity: no direct UPDATE/DELETE from client roles (use reversal rows)
create policy "ledger_no_update"
  on public.payments_ledger for update
  using (false);

create policy "ledger_no_delete"
  on public.payments_ledger for delete
  using (false);

-- RESULTS policies
create policy "results_select_owner_guardian_or_staff"
  on public.results for select
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = results.student_id
        and p.guardian_id = auth.uid()
    )
    or public.is_staff()
  );

create policy "results_insert_staff_only"
  on public.results for insert
  with check (
    public.is_staff()
    and recorded_by = auth.uid()
  );

create policy "results_update_staff_only"
  on public.results for update
  using (public.is_staff())
  with check (public.is_staff());

create policy "results_delete_admin_only"
  on public.results for delete
  using (public.is_admin());

-- AUDIT_LOGS policies (read-only for admins; writes only via SECURITY DEFINER triggers)
create policy "audit_logs_select_admin_only"
  on public.audit_logs for select
  using (public.is_admin());
