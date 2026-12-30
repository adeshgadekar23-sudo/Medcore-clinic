-- ============================================================
-- MedCore Clinic — Phase 2: PostgreSQL Schema (Run 1st in Supabase)
-- ============================================================

create table if not exists public.staff (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin', 'doctor', 'reception')),
  created_at timestamptz default now()
);

create table if not exists public.patients (
  id bigint generated always as identity primary key,
  name text not null,
  phone text,
  dob date,
  gender text,
  created_at timestamptz default now()
);

create table if not exists public.doctors (
  id bigint generated always as identity primary key,
  name text not null,
  speciality text,
  fee numeric(10,2) not null default 0 check (fee >= 0),
  schedule text default 'Mon-Sat • 10:00 AM - 6:00 PM'
);

create table if not exists public.appointments (
  id bigint generated always as identity primary key,
  patient_id bigint not null references public.patients(id) on delete cascade,
  doctor_id bigint not null references public.doctors(id) on delete restrict,
  visit_date date not null default (now() at time zone 'Asia/Kolkata')::date,
  visit_time text default '10:00 AM',
  token int not null check (token > 0),
  status text not null default 'waiting'
    check (status in ('waiting', 'consulting', 'done', 'cancelled')),
  created_at timestamptz default now(),
  unique (doctor_id, visit_date, token)
);

create table if not exists public.visits (
  id bigint generated always as identity primary key,
  appointment_id bigint not null unique references public.appointments(id) on delete cascade,
  diagnosis text,
  notes text,
  prescription text,
  created_at timestamptz default now()
);

create table if not exists public.medicines (
  id bigint generated always as identity primary key,
  name text not null,
  stock int not null default 0 check (stock >= 0),
  expiry date
);

create table if not exists public.invoices (
  id bigint generated always as identity primary key,
  appointment_id bigint not null references public.appointments(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  paid boolean not null default false,
  created_at timestamptz default now()
);

create index if not exists idx_appointments_date_status on public.appointments (visit_date, status);
create index if not exists idx_appointments_patient on public.appointments (patient_id);
create index if not exists idx_invoices_appointment on public.invoices (appointment_id);
create index if not exists idx_medicines_expiry on public.medicines (expiry);

create or replace function public.get_next_token(p_doctor_id bigint, p_visit_date date)
returns int language sql stable as $$
  select coalesce(max(token), 0) + 1
  from public.appointments
  where doctor_id = p_doctor_id and visit_date = p_visit_date;
$$;
