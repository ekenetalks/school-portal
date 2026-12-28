-- ============================================================================
-- 002_add_bursar_role.sql — Add bursar role for manual fee bookkeeping
-- ============================================================================

-- 1. Extend enum (safe to re-run)
alter type public.user_role add value if not exists 'bursar';

-- 2. Helper function for fee-management roles
create or replace function public.can_manage_fees()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'bursar'), false);
$$;

-- 3. Update payments_ledger RLS policies
drop policy if exists "ledger_select_owner_guardian_or_admin" on public.payments_ledger;
create policy "ledger_select_owner_guardian_or_fee_staff"
  on public.payments_ledger for select
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = payments_ledger.student_id
        and p.guardian_id = auth.uid()
    )
    or public.can_manage_fees()
  );

drop policy if exists "ledger_insert_admin_only" on public.payments_ledger;
create policy "ledger_insert_fee_staff_only"
  on public.payments_ledger for insert
  with check (
    public.can_manage_fees()
    and recorded_by = auth.uid()
  );

-- 4. Allow bursar to read student profiles for the ledger dropdown
drop policy if exists "profiles_select_own_or_guardian_or_staff" on public.profiles;
create policy "profiles_select_own_or_guardian_or_staff"
  on public.profiles for select
  using (
    id = auth.uid()
    or guardian_id = auth.uid()
    or public.is_staff()
    or public.can_manage_fees()
  );
