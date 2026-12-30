-- 1. In Supabase -> Authentication -> Sign In / Providers: turn OFF public sign-ups.
-- 2. In Authentication -> Users -> Add user: create admin, doctor, and reception accounts (Auto Confirm ON).
-- 3. Paste their real User UIDs below, uncomment, and run in Supabase SQL Editor.

-- insert into public.staff (id, full_name, role) values
--   ('00000000-0000-0000-0000-000000000001', 'Adesh Gadekar (Admin)',    'admin'),
--   ('00000000-0000-0000-0000-000000000002', 'Dr. Rohan Deshmukh',       'doctor'),
--   ('00000000-0000-0000-0000-000000000003', 'Priya Deshpande (Front)',  'reception');
