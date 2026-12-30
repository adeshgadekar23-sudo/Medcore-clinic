-- ============================================================
-- MedCore Clinic — Phase 2: Row Level Security (Run 2nd BEFORE data)
-- ============================================================

alter table public.staff        enable row level security;
alter table public.patients     enable row level security;
alter table public.doctors      enable row level security;
alter table public.appointments enable row level security;
alter table public.visits       enable row level security;
alter table public.medicines    enable row level security;
alter table public.invoices     enable row level security;

create or replace function public.current_staff_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.staff where id = auth.uid();
$$;

-- STAFF: only admin may change staff; any logged-in staff can read own row
drop policy if exists "staff_select_own_or_admin" on public.staff;
create policy "staff_select_own_or_admin" on public.staff for select to authenticated
  using (id = auth.uid() or public.current_staff_role() = 'admin');
drop policy if exists "staff_admin_insert" on public.staff;
create policy "staff_admin_insert" on public.staff for insert to authenticated
  with check (public.current_staff_role() = 'admin');
drop policy if exists "staff_admin_update" on public.staff;
create policy "staff_admin_update" on public.staff for update to authenticated
  using (public.current_staff_role() = 'admin') with check (public.current_staff_role() = 'admin');
drop policy if exists "staff_admin_delete" on public.staff;
create policy "staff_admin_delete" on public.staff for delete to authenticated
  using (public.current_staff_role() = 'admin');

-- PATIENTS
drop policy if exists "patients_staff_select" on public.patients;
create policy "patients_staff_select" on public.patients for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "patients_staff_insert" on public.patients;
create policy "patients_staff_insert" on public.patients for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "patients_staff_update" on public.patients;
create policy "patients_staff_update" on public.patients for update to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'))
  with check (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "patients_admin_delete" on public.patients;
create policy "patients_admin_delete" on public.patients for delete to authenticated
  using (public.current_staff_role() = 'admin');

-- DOCTORS
drop policy if exists "doctors_staff_select" on public.doctors;
create policy "doctors_staff_select" on public.doctors for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "doctors_admin_write" on public.doctors;
create policy "doctors_admin_write" on public.doctors for all to authenticated
  using (public.current_staff_role() = 'admin') with check (public.current_staff_role() = 'admin');

-- APPOINTMENTS
drop policy if exists "appointments_staff_select" on public.appointments;
create policy "appointments_staff_select" on public.appointments for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "appointments_staff_insert" on public.appointments;
create policy "appointments_staff_insert" on public.appointments for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "appointments_staff_update" on public.appointments;
create policy "appointments_staff_update" on public.appointments for update to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'))
  with check (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "appointments_admin_reception_delete" on public.appointments;
create policy "appointments_admin_reception_delete" on public.appointments for delete to authenticated
  using (public.current_staff_role() in ('admin', 'reception'));

-- VISITS: strictly admin and doctor only
drop policy if exists "visits_admin_doctor_select" on public.visits;
create policy "visits_admin_doctor_select" on public.visits for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'));
drop policy if exists "visits_admin_doctor_insert" on public.visits;
create policy "visits_admin_doctor_insert" on public.visits for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'doctor'));
drop policy if exists "visits_admin_doctor_update" on public.visits;
create policy "visits_admin_doctor_update" on public.visits for update to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'))
  with check (public.current_staff_role() in ('admin', 'doctor'));
drop policy if exists "visits_admin_delete" on public.visits;
create policy "visits_admin_delete" on public.visits for delete to authenticated
  using (public.current_staff_role() = 'admin');

-- MEDICINES
drop policy if exists "medicines_staff_select" on public.medicines;
create policy "medicines_staff_select" on public.medicines for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "medicines_admin_reception_write" on public.medicines;
create policy "medicines_admin_reception_write" on public.medicines for all to authenticated
  using (public.current_staff_role() in ('admin', 'reception'))
  with check (public.current_staff_role() in ('admin', 'reception'));

-- INVOICES
drop policy if exists "invoices_staff_select" on public.invoices;
create policy "invoices_staff_select" on public.invoices for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor', 'reception'));
drop policy if exists "invoices_admin_reception_insert" on public.invoices;
create policy "invoices_admin_reception_insert" on public.invoices for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'reception'));
drop policy if exists "invoices_admin_reception_update" on public.invoices;
create policy "invoices_admin_reception_update" on public.invoices for update to authenticated
  using (public.current_staff_role() in ('admin', 'reception'))
  with check (public.current_staff_role() in ('admin', 'reception'));
drop policy if exists "invoices_admin_delete" on public.invoices;
create policy "invoices_admin_delete" on public.invoices for delete to authenticated
  using (public.current_staff_role() = 'admin');
