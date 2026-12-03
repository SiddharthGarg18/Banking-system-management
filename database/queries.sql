-- =====================================================================
-- BankEase - queries.sql : DBMS practical queries with explanations
-- Run AFTER schema.sql, sample_data.sql, procedures.sql, triggers.sql.
-- Tip: run one query at a time in MySQL Workbench (Ctrl/Cmd + Enter).
-- Queries that change data are wrapped in START TRANSACTION ... ROLLBACK,
-- so the sample data stays unchanged.
-- =====================================================================
USE bank_management_db;

-- #####################################################################
-- PART 1 : BASIC SQL
-- #####################################################################

-- CREATE DATABASE: (already done in schema.sql) shown here for reference
-- CREATE DATABASE IF NOT EXISTS bank_management_db;

-- CREATE TABLE: a small demo table, then ALTER and DROP it
CREATE TABLE IF NOT EXISTS demo_notes (
  note_id    INT AUTO_INCREMENT PRIMARY KEY,
  account_id INT UNSIGNED NOT NULL,
  note_text  VARCHAR(200) NOT NULL,
  created_on DATE DEFAULT (CURRENT_DATE),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id)
);
ALTER TABLE demo_notes ADD COLUMN is_important BOOLEAN DEFAULT FALSE;
DROP TABLE demo_notes;

-- INSERT: add a new customer, then undo with ROLLBACK
START TRANSACTION;
INSERT INTO customers (full_name, email, phone, address, date_of_birth)
VALUES ('Test Customer', 'test.customer@example.com', '9000000001', '1 Test Street, Patiala', '1995-05-05');
SELECT * FROM customers WHERE email = 'test.customer@example.com';
ROLLBACK;

-- UPDATE: change a customer's phone number (undone with ROLLBACK)
START TRANSACTION;
UPDATE customers SET phone = '9999999999' WHERE customer_id = 1;
SELECT customer_id, full_name, phone FROM customers WHERE customer_id = 1;
ROLLBACK;

-- DELETE: remove a customer who has no account (customer 9), then undo
START TRANSACTION;
DELETE FROM customers WHERE customer_id = 9;
SELECT COUNT(*) AS customers_left FROM customers;
ROLLBACK;

-- SELECT with WHERE: customers living in Patiala
SELECT customer_id, full_name, address FROM customers WHERE address LIKE '%Patiala%';

-- ORDER BY: customers sorted by registration date, newest first
SELECT customer_id, full_name, registration_date FROM customers ORDER BY registration_date DESC;

-- DISTINCT: the different account types that exist
SELECT DISTINCT account_type FROM accounts;

-- LIMIT: the 3 richest accounts
SELECT account_number, balance FROM accounts ORDER BY balance DESC LIMIT 3;

-- #####################################################################
-- PART 2 : AGGREGATE FUNCTIONS, GROUP BY, HAVING
-- #####################################################################

-- COUNT, SUM, AVG, MIN, MAX on balances of ACTIVE accounts
SELECT COUNT(*) AS accounts, SUM(balance) AS total_balance, AVG(balance) AS average_balance,
       MIN(balance) AS lowest_balance, MAX(balance) AS highest_balance
FROM accounts WHERE account_status = 'ACTIVE';

-- GROUP BY: number of accounts and total balance per account type
SELECT account_type, COUNT(*) AS accounts, SUM(balance) AS total_balance
FROM accounts GROUP BY account_type;

-- HAVING: filter groups - branches whose total balance is above 3,00,000
SELECT branch_id, SUM(balance) AS total_balance
FROM accounts GROUP BY branch_id HAVING SUM(balance) > 300000;

-- #####################################################################
-- PART 3 : JOINS
-- #####################################################################

-- INNER JOIN: only customers that HAVE accounts (matching rows on both sides)
SELECT c.full_name, a.account_number, a.account_type
FROM customers c INNER JOIN accounts a ON a.customer_id = c.customer_id;

-- LEFT JOIN: ALL customers, even those without an account (account columns = NULL)
SELECT c.customer_id, c.full_name, a.account_number
FROM customers c LEFT JOIN accounts a ON a.customer_id = c.customer_id
ORDER BY c.customer_id;

-- RIGHT JOIN: ALL branches, even a branch with no accounts
SELECT a.account_number, b.branch_name
FROM accounts a RIGHT JOIN branches b ON b.branch_id = a.branch_id;

-- SELF JOIN: each employee with his/her manager (same table used twice)
SELECT e.employee_name AS employee, e.designation, m.employee_name AS manager
FROM employees e LEFT JOIN employees m ON m.employee_id = e.manager_id;

-- #####################################################################
-- PART 4 : ADVANCED SQL
-- #####################################################################

-- SUBQUERY: accounts holding more than the average balance
SELECT account_number, balance FROM accounts
WHERE balance > (SELECT AVG(balance) FROM accounts);

-- NESTED QUERY (subquery inside a subquery): customers of the branch that
-- holds the largest total balance
SELECT full_name FROM customers
WHERE customer_id IN (
  SELECT customer_id FROM accounts WHERE branch_id = (
    SELECT branch_id FROM accounts GROUP BY branch_id ORDER BY SUM(balance) DESC LIMIT 1));

-- EXISTS: customers who own at least one CURRENT account
SELECT c.full_name FROM customers c
WHERE EXISTS (SELECT 1 FROM accounts a WHERE a.customer_id = c.customer_id AND a.account_type = 'CURRENT');

-- IN: accounts belonging to customers 1, 2 or 3
SELECT account_number, customer_id FROM accounts WHERE customer_id IN (1, 2, 3);

-- BETWEEN: transactions made in November 2026
SELECT reference_number, amount, transaction_date FROM transactions
WHERE transaction_date BETWEEN '2026-11-01 00:00:00' AND '2026-11-30 23:59:59';

-- CASE: label each account by balance size
SELECT account_number, balance,
  CASE WHEN balance >= 300000 THEN 'Premium'
       WHEN balance >= 50000  THEN 'Regular'
       WHEN balance > 0       THEN 'Basic'
       ELSE 'Empty' END AS balance_category
FROM accounts;

-- #####################################################################
-- PART 5 : VIEWS
-- A view is a saved SELECT that behaves like a table.
-- #####################################################################

-- View 1: customer + account + branch details in one place
CREATE OR REPLACE VIEW vw_account_summary AS
SELECT a.account_id, a.account_number, a.account_type, a.balance, a.account_status,
       c.customer_id, c.full_name, b.branch_name, b.ifsc_code
FROM accounts a
JOIN customers c ON c.customer_id = a.customer_id
JOIN branches  b ON b.branch_id   = a.branch_id;

-- View 2: branch-wise financial summary (used for reports)
CREATE OR REPLACE VIEW vw_branch_summary AS
SELECT b.branch_id, b.branch_name,
       COUNT(a.account_id) AS total_accounts,
       COALESCE(SUM(a.balance), 0) AS total_balance
FROM branches b LEFT JOIN accounts a ON a.branch_id = b.branch_id
GROUP BY b.branch_id, b.branch_name;

SELECT * FROM vw_account_summary;
SELECT * FROM vw_branch_summary;

-- #####################################################################
-- PART 6 : INDEXES (speed up searching; run each CREATE INDEX once)
-- #####################################################################
CREATE INDEX idx_customers_name ON customers (full_name);
CREATE INDEX idx_tx_type        ON transactions (transaction_type);
-- EXPLAIN shows MySQL really uses the index instead of reading the whole table
EXPLAIN SELECT * FROM customers WHERE full_name = 'Priya Singh';
SHOW INDEX FROM transactions;

-- #####################################################################
-- PART 7 : STORED PROCEDURES (defined in procedures.sql) - how to call them
-- Each call is wrapped so we can undo it afterwards.
-- #####################################################################
-- Deposit Rs 5,000 into account 100100000001
CALL sp_deposit('100100000001', 5000.00, 'Demo deposit');
-- Withdraw Rs 2,000
CALL sp_withdraw('100100000001', 2000.00, 'Demo withdrawal');
-- Transfer Rs 1,000 from 100100000001 to 100200000001
CALL sp_transfer('100100000001', '100200000001', 1000.00, 'Demo transfer');
-- Error case: insufficient balance (the procedure rolls back and raises an error)
-- CALL sp_withdraw('100100000001', 99999999.00, 'Too much');
-- Statement of an account for a date range
CALL sp_account_statement('100100000001', '2026-01-01', '2026-12-31');
-- NOTE: transactions are append-only (trigger), so the 3 demo calls above
-- stay in the ledger. Re-run sample_data.sql to restore the original data.

-- #####################################################################
-- PART 8 : TRIGGERS (defined in triggers.sql) - demonstrations
-- #####################################################################
-- Trigger: customer must be 18+  -> fails with an error message
-- INSERT INTO customers (full_name, email, phone, address, date_of_birth)
-- VALUES ('Minor Customer', 'minor@example.com', '9000000002', 'Patiala', '2015-01-01');

-- Trigger: transactions cannot be deleted -> fails with an error message
-- DELETE FROM transactions WHERE transaction_id = 1;

-- Trigger: account with balance cannot be closed -> fails with an error message
-- UPDATE accounts SET account_status = 'CLOSED' WHERE account_number = '100100000001';

-- #####################################################################
-- PART 9 : TRANSACTION CONTROL (COMMIT / ROLLBACK / SAVEPOINT)
-- Manual transfer of Rs 500 to show the ACID idea step by step.
-- #####################################################################
START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE account_number = '100100000002';
SAVEPOINT after_debit;
UPDATE accounts SET balance = balance + 500 WHERE account_number = '100200000001';
SELECT account_number, balance FROM accounts WHERE account_number IN ('100100000002', '100200000001');
-- Something went wrong? ROLLBACK undoes everything (or ROLLBACK TO after_debit undoes only the credit)
ROLLBACK;
-- Happy path would be:  COMMIT;
SELECT account_number, balance FROM accounts WHERE account_number IN ('100100000002', '100200000001');  -- unchanged

-- #####################################################################
-- PART 10 : BANKING-SPECIFIC QUERIES (the 18 required queries)
-- #####################################################################

-- Q1. Display all customers.
SELECT * FROM customers;

-- Q2. Display customer details with their account numbers.
--     LEFT JOIN keeps customers that have no account yet.
SELECT c.customer_id, c.full_name, c.email, c.phone, a.account_number, a.account_type
FROM customers c LEFT JOIN accounts a ON a.customer_id = c.customer_id
ORDER BY c.customer_id;

-- Q3. Find customers with savings accounts.
SELECT DISTINCT c.customer_id, c.full_name
FROM customers c JOIN accounts a ON a.customer_id = c.customer_id
WHERE a.account_type = 'SAVINGS';

-- Q4. Display accounts with balances above Rs 50,000.
SELECT account_number, account_type, balance FROM accounts
WHERE balance > 50000 ORDER BY balance DESC;

-- Q5. Calculate total deposits in the bank.
--     (SUM of all DEPOSIT transactions. Transfers are not counted as deposits.)
SELECT SUM(amount) AS total_deposits FROM transactions WHERE transaction_type = 'DEPOSIT';

-- Q6. Find the customer with the highest account balance.
--     The subquery finds the maximum balance, the outer query finds its owner.
SELECT c.full_name, a.account_number, a.balance
FROM accounts a JOIN customers c ON c.customer_id = a.customer_id
WHERE a.balance = (SELECT MAX(balance) FROM accounts);

-- Q7. Display branch-wise account counts.
SELECT b.branch_name, COUNT(a.account_id) AS total_accounts
FROM branches b LEFT JOIN accounts a ON a.branch_id = b.branch_id
GROUP BY b.branch_id, b.branch_name;

-- Q8. Calculate total balance for each branch.
SELECT b.branch_name, COALESCE(SUM(a.balance), 0) AS total_balance
FROM branches b LEFT JOIN accounts a ON a.branch_id = b.branch_id
GROUP BY b.branch_id, b.branch_name;

-- Q9. Display all transactions of a particular customer (customer_id = 1).
SELECT t.transaction_date, a.account_number, t.transaction_type, t.amount, t.balance_after, t.description
FROM transactions t
JOIN accounts a ON a.account_id = t.account_id
WHERE a.customer_id = 1
ORDER BY t.transaction_date;

-- Q10. Find customers who have never made a transaction.
--      NOT EXISTS = "there is no transaction on any of his accounts".
SELECT c.customer_id, c.full_name FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM accounts a JOIN transactions t ON t.account_id = a.account_id
  WHERE a.customer_id = c.customer_id);

-- Q11. Display the latest 10 transactions.
SELECT transaction_id, transaction_date, account_id, transaction_type, amount
FROM transactions ORDER BY transaction_date DESC, transaction_id DESC LIMIT 10;

-- Q12. Find accounts with no transactions.
--      LEFT JOIN + "IS NULL" keeps only accounts without a matching transaction row.
SELECT a.account_number, a.account_status
FROM accounts a LEFT JOIN transactions t ON t.account_id = a.account_id
WHERE t.transaction_id IS NULL;

-- Q13. Calculate total deposits and withdrawals (one row, using CASE).
SELECT SUM(CASE WHEN transaction_type = 'DEPOSIT'    THEN amount ELSE 0 END) AS total_deposits,
       SUM(CASE WHEN transaction_type = 'WITHDRAWAL' THEN amount ELSE 0 END) AS total_withdrawals
FROM transactions;

-- Q14. Generate an account statement (account 100100000001, all dates).
--      balance_after gives the running balance after each entry.
SELECT t.transaction_date, t.reference_number, t.description,
       CASE WHEN t.transaction_type IN ('DEPOSIT', 'TRANSFER_IN')  THEN t.amount END AS credit,
       CASE WHEN t.transaction_type IN ('WITHDRAWAL', 'TRANSFER_OUT') THEN t.amount END AS debit,
       t.balance_after
FROM transactions t JOIN accounts a ON a.account_id = t.account_id
WHERE a.account_number = '100100000001'
ORDER BY t.transaction_date, t.transaction_id;

-- Q15. Find customers having multiple accounts.
SELECT c.full_name, COUNT(*) AS number_of_accounts
FROM customers c JOIN accounts a ON a.customer_id = c.customer_id
GROUP BY c.customer_id, c.full_name HAVING COUNT(*) > 1;

-- Q16. Display customers who have transferred money (sent a transfer).
SELECT DISTINCT c.customer_id, c.full_name
FROM customers c
JOIN accounts a ON a.customer_id = c.customer_id
JOIN transactions t ON t.account_id = a.account_id
WHERE t.transaction_type = 'TRANSFER_OUT';

-- Q17. Find the highest-value transaction.
SELECT t.transaction_id, a.account_number, t.transaction_type, t.amount, t.transaction_date
FROM transactions t JOIN accounts a ON a.account_id = t.account_id
WHERE t.amount = (SELECT MAX(amount) FROM transactions);

-- Q18. Generate a branch-wise financial summary.
--      Balance is taken with a subquery so it is not multiplied by the
--      number of transactions that the JOINs produce.
SELECT b.branch_name,
       COUNT(DISTINCT a.account_id)  AS total_accounts,
       COUNT(DISTINCT a.customer_id) AS total_customers,
       (SELECT COALESCE(SUM(a2.balance), 0) FROM accounts a2 WHERE a2.branch_id = b.branch_id) AS total_balance,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'DEPOSIT'    THEN t.amount END), 0) AS total_deposits,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'WITHDRAWAL' THEN t.amount END), 0) AS total_withdrawals
FROM branches b
LEFT JOIN accounts a     ON a.branch_id = b.branch_id
LEFT JOIN transactions t ON t.account_id = a.account_id
GROUP BY b.branch_id, b.branch_name;
