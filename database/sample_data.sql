-- =====================================================================
-- BankEase - sample_data.sql  (run AFTER schema.sql)
-- 4 branches, 7 employees, 9 customers, 10 accounts, 34 transactions, 4 users.
-- Balances and balance_after values are consistent with the transaction rows.
-- Demo logins:  admin / Admin@123     aarav, priya, rohan / Customer@123
-- (passwords are stored as salted scrypt hashes, never as plain text)
-- =====================================================================
USE bank_management_db;
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE users; TRUNCATE TABLE transactions; TRUNCATE TABLE accounts;
TRUNCATE TABLE customers; TRUNCATE TABLE employees; TRUNCATE TABLE branches;
SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO branches (branch_name, branch_address, ifsc_code) VALUES
  ('Patiala Main Branch', 'Mall Road, Patiala, Punjab 147001', 'BEAS0000101'),
  ('Chandigarh Sector 17 Branch', 'SCO 12, Sector 17-C, Chandigarh 160017', 'BEAS0000102'),
  ('Delhi Connaught Place Branch', 'Block A, Connaught Place, New Delhi 110001', 'BEAS0000103'),
  ('Mumbai Bandra Branch', '24 Linking Road, Bandra West, Mumbai 400050', 'BEAS0000104');

INSERT INTO employees (employee_name, branch_id, designation, email, manager_id) VALUES
  ('Rajesh Kumar', 1, 'Branch Manager', 'rajesh.kumar@bankease.in', NULL),
  ('Sunita Verma', 1, 'Senior Cashier', 'sunita.verma@bankease.in', 1),
  ('Manpreet Singh', 2, 'Branch Manager', 'manpreet.singh@bankease.in', NULL),
  ('Deepa Nair', 2, 'Loan Officer', 'deepa.nair@bankease.in', 3),
  ('Arjun Reddy', 3, 'Branch Manager', 'arjun.reddy@bankease.in', NULL),
  ('Pooja Joshi', 4, 'Relationship Manager', 'pooja.joshi@bankease.in', NULL),
  ('Imran Sheikh', 3, 'Cashier', 'imran.sheikh@bankease.in', 5);

INSERT INTO customers (full_name, email, phone, address, date_of_birth, registration_date) VALUES
  ('Aarav Sharma', 'aarav.sharma@example.com', '9876501001', '12 Model Town, Patiala, Punjab', '1994-03-15', '2026-01-10'),
  ('Priya Singh', 'priya.singh@example.com', '9876501002', '45 Sector 17, Chandigarh', '1991-07-22', '2026-01-18'),
  ('Rohan Mehta', 'rohan.mehta@example.com', '9876501003', '8 Leela Bhawan, Patiala, Punjab', '1998-11-02', '2026-02-05'),
  ('Neha Kapoor', 'neha.kapoor@example.com', '9876501004', '221 Connaught Place, New Delhi', '1989-05-30', '2026-02-20'),
  ('Vikram Malhotra', 'vikram.malhotra@example.com', '9876501005', '77 Phase 5, Mohali, Punjab', '1985-09-12', '2026-03-12'),
  ('Anjali Gupta', 'anjali.gupta@example.com', '9876501006', '9 Linking Road, Bandra, Mumbai', '1996-01-25', '2026-04-01'),
  ('Karan Verma', 'karan.verma@example.com', '9876501007', '31 Rajpura Road, Patiala, Punjab', '2000-12-08', '2026-05-14'),
  ('Simran Kaur', 'simran.kaur@example.com', '9876501008', '5 Civil Lines, Ludhiana, Punjab', '1993-04-18', '2026-06-03'),
  ('Harpreet Gill', 'harpreet.gill@example.com', '9876501009', '14 Sirhind Road, Patiala, Punjab', '1990-08-09', '2026-11-20');

INSERT INTO accounts (customer_id, branch_id, account_number, account_type, balance, account_status, opening_date) VALUES
  (1, 1, '100100000001', 'SAVINGS', 184000, 'ACTIVE', '2026-01-10'),
  (1, 1, '100100000002', 'CURRENT', 255000, 'ACTIVE', '2026-03-01'),
  (2, 2, '100200000001', 'SAVINGS', 140000, 'ACTIVE', '2026-01-18'),
  (3, 1, '100100000003', 'SAVINGS', 39000, 'ACTIVE', '2026-02-05'),
  (4, 3, '100300000001', 'SAVINGS', 150000, 'ACTIVE', '2026-02-20'),
  (4, 3, '100300000002', 'CURRENT', 335000, 'ACTIVE', '2026-04-10'),
  (5, 2, '100200000002', 'CURRENT', 580000, 'ACTIVE', '2026-03-12'),
  (6, 4, '100400000001', 'SAVINGS', 62000, 'ACTIVE', '2026-04-01'),
  (7, 1, '100100000004', 'SAVINGS', 0, 'INACTIVE', '2026-05-14'),
  (8, 2, '100200000003', 'SAVINGS', 0, 'ACTIVE', '2026-06-03');

INSERT INTO transactions (account_id, transaction_type, amount, balance_after, transaction_date, description, reference_number, related_account_id) VALUES
  (1, 'DEPOSIT', 75000, 75000, '2026-01-10 10:00:00', 'Opening deposit', 'DEP202601101000000001', NULL),
  (3, 'DEPOSIT', 120000, 120000, '2026-01-18 11:30:00', 'Opening deposit', 'DEP202601181130000002', NULL),
  (4, 'DEPOSIT', 30000, 30000, '2026-02-05 12:15:00', 'Opening deposit', 'DEP202602051215000003', NULL),
  (5, 'DEPOSIT', 250000, 250000, '2026-02-20 10:45:00', 'Opening deposit', 'DEP202602201045000004', NULL),
  (2, 'DEPOSIT', 200000, 200000, '2026-03-01 14:00:00', 'Opening deposit', 'DEP202603011400000005', NULL),
  (7, 'DEPOSIT', 500000, 500000, '2026-03-12 09:50:00', 'Opening deposit', 'DEP202603120950000006', NULL),
  (8, 'DEPOSIT', 45000, 45000, '2026-04-01 15:20:00', 'Opening deposit', 'DEP202604011520000007', NULL),
  (6, 'DEPOSIT', 350000, 350000, '2026-04-10 11:05:00', 'Opening deposit', 'DEP202604101105000008', NULL),
  (1, 'DEPOSIT', 15000, 90000, '2026-09-03 10:10:00', 'Salary credit', 'DEP202609031010000009', NULL),
  (3, 'WITHDRAWAL', 20000, 100000, '2026-09-10 16:40:00', 'ATM withdrawal', 'WDR202609101640000010', NULL),
  (2, 'WITHDRAWAL', 50000, 150000, '2026-09-15 11:00:00', 'Vendor payment (cash)', 'WDR202609151100000011', NULL),
  (4, 'DEPOSIT', 12000, 42000, '2026-09-22 13:25:00', 'Cash deposit', 'DEP202609221325000012', NULL),
  (1, 'DEPOSIT', 62000, 152000, '2026-10-01 10:00:00', 'Salary credit', 'DEP202610011000000013', NULL),
  (5, 'WITHDRAWAL', 40000, 210000, '2026-10-05 12:30:00', 'Cheque encashment', 'WDR202610051230000014', NULL),
  (1, 'TRANSFER_OUT', 10000, 142000, '2026-10-08 15:15:00', 'Rent payment', 'TRF202610081515000015-D', 3),
  (3, 'TRANSFER_IN', 10000, 110000, '2026-10-08 15:15:00', 'Rent payment', 'TRF202610081515000015-C', 1),
  (7, 'DEPOSIT', 150000, 650000, '2026-10-12 10:40:00', 'Business receipts', 'DEP202610121040000016', NULL),
  (8, 'WITHDRAWAL', 5000, 40000, '2026-10-18 17:00:00', 'ATM withdrawal', 'WDR202610181700000017', NULL),
  (6, 'TRANSFER_OUT', 25000, 325000, '2026-10-20 09:30:00', 'Supplier settlement', 'TRF202610200930000018-D', 2),
  (2, 'TRANSFER_IN', 25000, 175000, '2026-10-20 09:30:00', 'Supplier settlement', 'TRF202610200930000018-C', 6),
  (3, 'DEPOSIT', 35000, 145000, '2026-10-25 14:10:00', 'Cash deposit', 'DEP202610251410000019', NULL),
  (4, 'WITHDRAWAL', 8000, 34000, '2026-11-02 10:20:00', 'ATM withdrawal', 'WDR202611021020000020', NULL),
  (5, 'TRANSFER_OUT', 60000, 150000, '2026-11-05 11:45:00', 'Investment transfer', 'TRF202611051145000021-D', 7),
  (7, 'TRANSFER_IN', 60000, 710000, '2026-11-05 11:45:00', 'Investment transfer', 'TRF202611051145000021-C', 5),
  (1, 'WITHDRAWAL', 20000, 122000, '2026-11-10 16:00:00', 'ATM withdrawal', 'WDR202611101600000022', NULL),
  (7, 'WITHDRAWAL', 90000, 620000, '2026-11-14 12:00:00', 'Cash withdrawal', 'WDR202611141200000023', NULL),
  (2, 'DEPOSIT', 80000, 255000, '2026-11-18 10:30:00', 'Cash deposit', 'DEP202611181030000024', NULL),
  (3, 'TRANSFER_OUT', 5000, 140000, '2026-11-22 15:35:00', 'Gift transfer', 'TRF202611221535000025-D', 4),
  (4, 'TRANSFER_IN', 5000, 39000, '2026-11-22 15:35:00', 'Gift transfer', 'TRF202611221535000025-C', 3),
  (8, 'DEPOSIT', 22000, 62000, '2026-11-25 09:15:00', 'Salary credit', 'DEP202611250915000026', NULL),
  (6, 'WITHDRAWAL', 30000, 295000, '2026-11-28 13:40:00', 'Cheque encashment', 'WDR202611281340000027', NULL),
  (1, 'DEPOSIT', 62000, 184000, '2026-12-01 11:10:00', 'Salary credit', 'DEP202612011110000028', NULL),
  (7, 'TRANSFER_OUT', 40000, 580000, '2026-12-02 14:20:00', 'Inter-account transfer', 'TRF202612021420000029-D', 6),
  (6, 'TRANSFER_IN', 40000, 335000, '2026-12-02 14:20:00', 'Inter-account transfer', 'TRF202612021420000029-C', 7);

INSERT INTO users (username, password_hash, role, customer_id) VALUES
  ('admin', '5438098821fbc15af601bb0545b6d47f:936668218ede9020ea02364aef51f5b363b3b852959b926525f001a9a8c897246db65e8c789d3d1db00d45f2d71492803e9c025ab3bc31a28c670bac99ae0f06', 'ADMIN', NULL),
  ('aarav', '3bd10b7c3754e642cd722c4c0a8dfc36:ee76a581c23cf5e768c45b6ec3905193de4cd271d0dabe13c38631362840987cf261da00b93ee895c869cc9737d23b6e868154781397881df469705443385266', 'CUSTOMER', 1),
  ('priya', 'af661cb1a7df3d98ccee21e7e2419232:2d9f1166fb806c95d5f7067007caf80b9adb93ff759a291b28d9986ade24ee357872389fb3b31330c33833c7ac8fbd3c94344a812b137e21ee10f65fed531f73', 'CUSTOMER', 2),
  ('rohan', 'febccf0149a798c0b58e61c2e21d7171:02c01e6a9f8e014228a858e112592908f5c3bae5018f2565edacadbc07215339a6544a21c58808060dcd7cc48d526063a9f44a7347dacac0dba192bfc2a36490', 'CUSTOMER', 3);

