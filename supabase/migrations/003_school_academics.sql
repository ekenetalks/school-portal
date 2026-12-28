-- 003_school_academics.sql
-- Adds classes, class_enrollments, student_details, and attendance_records

-- 1. Attendance status enum
do $$
begin
  if not exists (select 1 from pg_type where typname = 'attendance_status') then
    create type public.attendance_status as enum ('present', 'absent', 'late', 'excused');
  end if;
end $$;

-- 2. Classes (e.g., JSS 1A, SS 2 Science)
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text,
  academic_session text not null, -- e.g. '2026/2027'
  term text not null,             -- e.g. 'First Term'
  teacher_id uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, academic_session, term)
);

-- 3. Student details (extends public.profiles for student-specific fields)
create table if not exists public.student_details (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  admission_no text unique not null,
  date_of_birth date,
  gender text,
  guardian_id uuid references public.profiles(id) on delete set null,
  guardian_phone text,
  blood_group text,
  medical_notes text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Class enrollments (links students to classes per term/session)
create table if not exists public.class_enrollments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  roll_number text,
  status text not null default 'active' check (status in ('active', 'transferred', 'withdrawn')),
  enrolled_at timestamptz not null default now(),
  unique (class_id, student_id)
);

-- 5. Attendance records
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  attendance_date date not null default current_date,
  status public.attendance_status not null default 'present',
  note text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_id, student_id, attendance_date)
);

-- Indexes for fast portal queries
create index if not exists idx_classes_teacher on public.classes(teacher_id);
create index if not exists idx_enrollments_class on public.class_enrollments(class_id);
create index if not exists idx_enrollments_student on public.class_enrollments(student_id);
create index if not exists idx_attendance_class_date on public.attendance_records(class_id, attendance_date);
create index if not exists idx_attendance_student on public.attendance_records(student_id);

-- 6. Enable RLS
alter table public.classes enable row level security;
alter table public.student_details enable row level security;
alter table public.class_enrollments enable row level security;
alter table public.attendance_records enable row level security;

-- 7. Grants for authenticated role (prevents 42501 permission denied)
grant select, insert, update, delete on table public.classes to authenticated;
grant select, insert, update, delete on table public.student_details to authenticated;
grant select, insert, update, delete on table public.class_enrollments to authenticated;
grant select, insert, update, delete on table public.attendance_records to authenticated;

-- 8. RLS Policies

-- CLASSES: staff/bursar can view all; students/parents can view their enrolled class; admin manages
create policy classes_select on public.classes
  for select to authenticated
  using (
    is_admin()
    or is_staff()
    or can_manage_fees()
    or exists (
      select 1 from public.class_enrollments ce
      join public.student_details sd on sd.student_id = ce.student_id
      where ce.class_id = classes.id
        and (ce.student_id = auth.uid() or sd.guardian_id = auth.uid())
    )
  );

create policy classes_admin_all on public.classes
  for all to authenticated
  using (is_admin())
  with check (is_admin());

-- STUDENT DETAILS: own/guardian/staff/bursar can view; admin manages
create policy student_details_select on public.student_details
  for select to authenticated
  using (
    student_id = auth.uid()
    or guardian_id = auth.uid()
    or is_admin()
    or is_staff()
    or can_manage_fees()
  );

create policy student_details_admin_all on public.student_details
  for all to authenticated
  using (is_admin())
  with check (is_admin());

-- CLASS ENROLLMENTS: own/guardian/staff/bursar can view; admin manages
create policy enrollments_select on public.class_enrollments
  for select to authenticated
  using (
    student_id = auth.uid()
    or is_admin()
    or is_staff()
    or can_manage_fees()
    or exists (
      select 1 from public.student_details sd
      where sd.student_id = class_enrollments.student_id
        and sd.guardian_id = auth.uid()
    )
  );

create policy enrollments_admin_all on public.class_enrollments
  for all to authenticated
  using (is_admin())
  with check (is_admin());

-- ATTENDANCE: own/guardian/staff can view; admin & assigned teacher can insert/update
create policy attendance_select on public.attendance_records
  for select to authenticated
  using (
    student_id = auth.uid()
    or is_admin()
    or is_staff()
    or exists (
      select 1 from public.student_details sd
      where sd.student_id = attendance_records.student_id
        and sd.guardian_id = auth.uid()
    )
  );

create policy attendance_write_staff on public.attendance_records
  for insert to authenticated
  with check (
    is_admin()
    or exists (
      select 1 from public.classes c
      where c.id = attendance_records.class_id
        and c.teacher_id = auth.uid()
    )
  );

create policy attendance_update_staff on public.attendance_records
  for update to authenticated
  using (
    is_admin()
    or exists (
      select 1 from public.classes c
      where c.id = attendance_records.class_id
        and c.teacher_id = auth.uid()
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from public.classes c
      where c.id = attendance_records.class_id
        and c.teacher_id = auth.uid()
    )
  );

create policy attendance_delete_admin on public.attendance_records
  for delete to authenticated
  using (is_admin());
