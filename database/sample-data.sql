USE medcore_clinic;

-- Demo users (replace password_hash with bcrypt hashes in production)
INSERT IGNORE INTO users (full_name, email, password_hash, role) VALUES
  ('Adesh Gadekar',      'admin@medcore.clinic',     'CHANGE_WITH_BCRYPT_HASH', 'admin'),
  ('Dr. Rohan Deshmukh', 'doctor@medcore.clinic',    'CHANGE_WITH_BCRYPT_HASH', 'doctor'),
  ('Priya Deshpande',    'reception@medcore.clinic', 'CHANGE_WITH_BCRYPT_HASH', 'reception');

INSERT INTO doctors (name, speciality, fee, schedule) VALUES
  ('Dr. Rohan Deshmukh',   'General Medicine', 500.00, 'Mon-Sat • 09:30 AM - 02:00 PM'),
  ('Dr. Snehal Joshi',     'Cardiology',       900.00, 'Mon-Fri • 10:00 AM - 04:00 PM'),
  ('Dr. Vikram Kulkarni',  'Orthopedics',      750.00, 'Mon-Sat • 11:00 AM - 05:00 PM'),
  ('Dr. Meera Patwardhan', 'Pediatrics',       600.00, 'Mon-Sat • 09:00 AM - 01:30 PM'),
  ('Dr. Siddharth Naik',   'Dermatology',      650.00, 'Tue-Sat • 02:00 PM - 07:00 PM');

INSERT INTO patients (name, phone, dob, gender) VALUES
  ('Aarav Sawant',      '+91 90000 00101', '1994-03-14', 'Male'),
  ('Ananya Gokhale',    '+91 90000 00102', '1988-07-22', 'Female'),
  ('Prathamesh Shinde', '+91 90000 00103', '1979-11-05', 'Male'),
  ('Kavita Bhosale',    '+91 90000 00104', '1991-01-19', 'Female'),
  ('Rutuja Pawar',      '+91 90000 00105', '2001-09-08', 'Female');

INSERT INTO appointments (patient_id, doctor_id, visit_date, visit_time, token, status) VALUES
  (1, 1, CURDATE(), '09:45 AM', 1, 'done'),
  (2, 1, CURDATE(), '10:15 AM', 2, 'consulting'),
  (3, 1, CURDATE(), '10:45 AM', 3, 'waiting'),
  (4, 2, CURDATE(), '10:30 AM', 1, 'done');

INSERT INTO medicines (name, stock, expiry) VALUES
  ('Paracetamol 650mg (Strip of 15)', 120, DATE_ADD(CURDATE(), INTERVAL 240 DAY)),
  ('Cetirizine 10mg Tablets',           8, DATE_ADD(CURDATE(), INTERVAL 150 DAY)),
  ('Pantoprazole 40mg Tablets',        65, DATE_ADD(CURDATE(), INTERVAL 20 DAY)),
  ('Ibuprofen 400mg Tablets',           4, DATE_ADD(CURDATE(), INTERVAL 10 DAY));

INSERT INTO bills (appointment_id, amount, paid) VALUES
  (1, 500.00, TRUE),
  (4, 900.00, TRUE),
  (2, 500.00, FALSE),
  (3, 500.00, FALSE);
