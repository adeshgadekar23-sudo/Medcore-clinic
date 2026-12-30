-- ============================================================
-- MedCore Clinic — Phase 2: Made-Up Sample Data (Run 3rd in Supabase)
-- ============================================================

insert into public.doctors (name, speciality, fee, schedule) values
  ('Dr. Rohan Deshmukh',  'General Medicine', 500.00, 'Mon-Sat • 09:30 AM - 02:00 PM'),
  ('Dr. Snehal Joshi',    'Cardiology',       900.00, 'Mon-Fri • 10:00 AM - 04:00 PM'),
  ('Dr. Vikram Kulkarni', 'Orthopedics',      750.00, 'Mon-Sat • 11:00 AM - 05:00 PM'),
  ('Dr. Meera Patwardhan','Pediatrics',       600.00, 'Mon-Sat • 09:00 AM - 01:30 PM'),
  ('Dr. Siddharth Naik',  'Dermatology',      650.00, 'Tue-Sat • 02:00 PM - 07:00 PM');

insert into public.patients (name, phone, dob, gender) values
  ('Aarav Sawant',     '+91 90000 00101', '1994-03-14', 'Male'),
  ('Ananya Gokhale',   '+91 90000 00102', '1988-07-22', 'Female'),
  ('Prathamesh Shinde','+91 90000 00103', '1979-11-05', 'Male'),
  ('Kavita Bhosale',   '+91 90000 00104', '1991-01-19', 'Female'),
  ('Rutuja Pawar',     '+91 90000 00105', '2001-09-08', 'Female'),
  ('Omkar Jadhav',     '+91 90000 00106', '1985-05-30', 'Male'),
  ('Devika More',      '+91 90000 00107', '2016-04-12', 'Female'),
  ('Saurabh Chavan',   '+91 90000 00108', '1972-12-03', 'Male'),
  ('Neha Kadam',       '+91 90000 00109', '1996-08-25', 'Female'),
  ('Nikhil Mane',      '+91 90000 00110', '1990-02-17', 'Male');

insert into public.appointments (patient_id, doctor_id, visit_date, visit_time, token, status) values
  ((select id from public.patients where name = 'Aarav Sawant' limit 1),      (select id from public.doctors where name = 'Dr. Rohan Deshmukh' limit 1), (now() at time zone 'Asia/Kolkata')::date, '09:45 AM', 1, 'done'),
  ((select id from public.patients where name = 'Ananya Gokhale' limit 1),    (select id from public.doctors where name = 'Dr. Rohan Deshmukh' limit 1), (now() at time zone 'Asia/Kolkata')::date, '10:15 AM', 2, 'consulting'),
  ((select id from public.patients where name = 'Prathamesh Shinde' limit 1), (select id from public.doctors where name = 'Dr. Rohan Deshmukh' limit 1), (now() at time zone 'Asia/Kolkata')::date, '10:45 AM', 3, 'waiting'),
  ((select id from public.patients where name = 'Kavita Bhosale' limit 1),    (select id from public.doctors where name = 'Dr. Snehal Joshi' limit 1),   (now() at time zone 'Asia/Kolkata')::date, '10:30 AM', 1, 'done'),
  ((select id from public.patients where name = 'Saurabh Chavan' limit 1),    (select id from public.doctors where name = 'Dr. Snehal Joshi' limit 1),   (now() at time zone 'Asia/Kolkata')::date, '11:15 AM', 2, 'waiting'),
  ((select id from public.patients where name = 'Devika More' limit 1),       (select id from public.doctors where name = 'Dr. Meera Patwardhan' limit 1),(now() at time zone 'Asia/Kolkata')::date, '11:00 AM', 1, 'waiting'),
  ((select id from public.patients where name = 'Omkar Jadhav' limit 1),      (select id from public.doctors where name = 'Dr. Vikram Kulkarni' limit 1),((now() at time zone 'Asia/Kolkata')::date + interval '1 day')::date, '11:30 AM', 1, 'waiting'),
  ((select id from public.patients where name = 'Rutuja Pawar' limit 1),      (select id from public.doctors where name = 'Dr. Siddharth Naik' limit 1), ((now() at time zone 'Asia/Kolkata')::date + interval '2 days')::date, '03:00 PM', 1, 'waiting');

insert into public.visits (appointment_id, diagnosis, notes, prescription)
select a.id, 'Seasonal Viral Fever', 'Mild fever for 2 days, hydration advised.', '1) Tab Paracetamol 650mg — 1 tab SOS after meals\n2) ORS Sachet — 1L daily'
from public.appointments a join public.patients p on p.id = a.patient_id where p.name = 'Aarav Sawant' limit 1;

insert into public.visits (appointment_id, diagnosis, notes, prescription)
select a.id, 'Borderline Hypertension Review', 'BP 138/86 mmHg. Low-sodium diet advised.', '1) Tab Amlodipine 5mg — 1 tab once daily morning'
from public.appointments a join public.patients p on p.id = a.patient_id where p.name = 'Kavita Bhosale' limit 1;

insert into public.medicines (name, stock, expiry) values
  ('Paracetamol 650mg (Strip of 15)', 120, ((now() at time zone 'Asia/Kolkata')::date + interval '240 days')::date),
  ('Amoxicillin 500mg Capsules',       42, ((now() at time zone 'Asia/Kolkata')::date + interval '180 days')::date),
  ('Cetirizine 10mg Tablets',           8, ((now() at time zone 'Asia/Kolkata')::date + interval '150 days')::date),
  ('Pantoprazole 40mg Tablets',        65, ((now() at time zone 'Asia/Kolkata')::date + interval '20 days')::date),
  ('Amlodipine 5mg Tablets',           10, ((now() at time zone 'Asia/Kolkata')::date + interval '300 days')::date),
  ('Metformin 500mg SR',               85, ((now() at time zone 'Asia/Kolkata')::date + interval '210 days')::date),
  ('Azithromycin 500mg (Strip of 3)',   6, ((now() at time zone 'Asia/Kolkata')::date + interval '14 days')::date),
  ('ORS Electrolyte Powder Sachet',   150, ((now() at time zone 'Asia/Kolkata')::date + interval '320 days')::date),
  ('Vitamin D3 60000 IU',              28, ((now() at time zone 'Asia/Kolkata')::date + interval '95 days')::date),
  ('Ibuprofen 400mg Tablets',           4, ((now() at time zone 'Asia/Kolkata')::date + interval '10 days')::date);

insert into public.invoices (appointment_id, amount, paid)
select a.id, d.fee, true from public.appointments a join public.doctors d on d.id = a.doctor_id where a.status = 'done';

insert into public.invoices (appointment_id, amount, paid)
select a.id, d.fee, false from public.appointments a join public.doctors d on d.id = a.doctor_id where a.status in ('consulting', 'waiting') limit 3;

select 'doctors' as table_name, count(*) as rows from public.doctors
union all select 'patients', count(*) from public.patients
union all select 'appointments', count(*) from public.appointments
union all select 'visits', count(*) from public.visits
union all select 'medicines', count(*) from public.medicines
union all select 'invoices', count(*) from public.invoices;
