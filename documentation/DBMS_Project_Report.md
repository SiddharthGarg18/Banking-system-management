---
title: "BankEase – Bank Management System"
subtitle: "Project Report – Database Management Systems (MCA)"
---

# Title Page

**Project Title:** BankEase – Bank Management System
**Subject:** Database Management Systems (DBMS) Practical
**Course:** Master of Computer Applications (MCA)
**Submitted by:** Member 1: ____________________ (Roll No. ______)  |  Member 2: ____________________ (Roll No. ______)
**Guide / Faculty:** ____________________
**Institute / University:** ____________________
**Academic Year:** 2026–27


# 1. Abstract

BankEase is a web-based bank management system built on a relational MySQL database. It lets bank staff manage customers, branches, employees and accounts, and perform deposits, withdrawals and fund transfers. Customers can log in to see their own accounts, balances, transaction history and statements. The database (`bank_management_db`) has six normalized tables (3NF) with primary keys, foreign keys, unique, not-null, check and default constraints. Money movement is implemented as SQL transactions inside stored procedures using COMMIT and ROLLBACK, so the ledger always stays consistent. A React front end talks to a Node.js/Express REST API, which reads and writes real MySQL data.

# 2. Introduction

Banks handle large volumes of sensitive data where accuracy matters more than anything else. A Database Management System gives structured storage, integrity rules, concurrent access and recovery. This project applies core DBMS concepts – ER modelling, normalization, SQL, joins, views, indexes, procedures, triggers and transaction control (ACID) – to a realistic banking scenario.

# 3. Problem Statement

Manual or spreadsheet-based record keeping in small banks causes duplicate customer records, calculation mistakes, lost or half-completed transfers, no audit trail and no role-based protection of data. A reliable, database-driven system is needed that enforces rules automatically, keeps every transaction recorded, and gives each user only the access they need.

# 4. Objectives

1. Design a normalized relational database (up to 3NF) for banking.
2. Maintain customers, accounts, branches and employees with full CRUD operations.
3. Implement deposit, withdrawal and fund transfer as ACID-compliant SQL transactions.
4. Prevent negative balances and duplicate transactions using constraints, triggers and locking.
5. Provide role-based access (Admin / Customer) with secure password storage.
6. Generate transaction history and account statements.
7. Demonstrate all major SQL concepts through a complete query set.

# 5. Scope

**In scope:** customer, account, branch and employee management; deposits, withdrawals, transfers; statements; dashboard analytics; admin and customer logins.
**Out of scope (future work):** loans and cards, interest calculation, real payment gateways, e-mail/SMS alerts, mobile app, multi-currency.

# 6. Software and Hardware Requirements

| Software | Version |
|---|---|
| Operating System | Windows 10/11 or macOS |
| Database | MySQL 8.0.16+ with MySQL Workbench |
| Backend | Node.js 18+ (LTS), Express.js 4 |
| Frontend | React 18, Vite, Tailwind CSS 3, Lucide React, Recharts |
| Tools | VS Code, Git and GitHub, a modern browser |

| Hardware | Minimum |
|---|---|
| Processor | Dual-core 2 GHz |
| RAM | 4 GB (8 GB recommended) |
| Disk | 1 GB free |

# 7. System Architecture

```
 +----------------------+   HTTP / JSON (JWT)   +---------------------------+   SQL (mysql2, ? params)   +------------------+
 |  React frontend      | --------------------> |  Express REST API         | -------------------------> |  MySQL           |
 |  (Vite, Tailwind)    | <-------------------- |  routes > middleware >    | <------------------------- |  bank_management |
 |  localhost:5173      |                       |  controllers  :5000       |    stored procedures,      |  _db             |
 +----------------------+                       +---------------------------+    triggers, constraints   +------------------+
```

* **Presentation layer:** React pages (login, dashboard, customers, accounts, banking operations, transactions, statements, branches, employees).
* **Application layer:** Express routes → authentication/authorization and validation middleware → controllers → central error handler.
* **Data layer:** MySQL tables, constraints, triggers and stored procedures. Business-critical rules live in the database, so they hold for every client.

# 8. ER Diagram

See `ER_Diagram.png` (inserted below) and `ER_Diagram.md` for relationship explanations.

![BankEase ER Diagram](ER_Diagram.png)

# 9. Relational Schema

```
BRANCHES(branch_id PK, branch_name UK, branch_address, ifsc_code UK)
EMPLOYEES(employee_id PK, employee_name, branch_id FK, designation, email UK, manager_id FK)
CUSTOMERS(customer_id PK, full_name, email UK, phone UK, address, date_of_birth, registration_date)
ACCOUNTS(account_id PK, customer_id FK, branch_id FK, account_number UK, account_type, balance,
         account_status, opening_date)
TRANSACTIONS(transaction_id PK, account_id FK, transaction_type, amount, balance_after,
         transaction_date, description, reference_number UK, related_account_id FK)
USERS(user_id PK, username UK, password_hash, role, customer_id FK UK)
```

# 10. Data Dictionary

**BRANCHES**

| Column | Type | Constraints | Description |
|---|---|---|---|
| branch_id | INT UNSIGNED | PK, AUTO_INCREMENT | Branch identifier |
| branch_name | VARCHAR(100) | NOT NULL, UNIQUE | Branch name |
| branch_address | VARCHAR(255) | NOT NULL | Address |
| ifsc_code | CHAR(11) | NOT NULL, UNIQUE, CHECK format | IFSC code |

**EMPLOYEES**

| Column | Type | Constraints | Description |
|---|---|---|---|
| employee_id | INT UNSIGNED | PK | Employee identifier |
| employee_name | VARCHAR(100) | NOT NULL | Name |
| branch_id | INT UNSIGNED | FK → branches, NOT NULL | Working branch |
| designation | VARCHAR(60) | NOT NULL | Job title |
| email | VARCHAR(120) | NOT NULL, UNIQUE, CHECK | Work e-mail |
| manager_id | INT UNSIGNED | FK → employees (self), NULL | Reporting manager |

**CUSTOMERS**

| Column | Type | Constraints | Description |
|---|---|---|---|
| customer_id | INT UNSIGNED | PK | Customer identifier |
| full_name | VARCHAR(100) | NOT NULL | Full name |
| email | VARCHAR(120) | NOT NULL, UNIQUE, CHECK | E-mail |
| phone | CHAR(10) | NOT NULL, UNIQUE, CHECK 10 digits | Mobile number |
| address | VARCHAR(255) | NOT NULL | Address |
| date_of_birth | DATE | NOT NULL (trigger: 18+) | Date of birth |
| registration_date | DATE | NOT NULL, DEFAULT current date | Registration date |

**ACCOUNTS**

| Column | Type | Constraints | Description |
|---|---|---|---|
| account_id | INT UNSIGNED | PK | Account identifier |
| customer_id | INT UNSIGNED | FK → customers, NOT NULL | Owner |
| branch_id | INT UNSIGNED | FK → branches, NOT NULL | Home branch |
| account_number | CHAR(12) | NOT NULL, UNIQUE, CHECK 12 digits | Account number |
| account_type | ENUM | NOT NULL: SAVINGS, CURRENT | Type |
| balance | DECIMAL(15,2) | NOT NULL, DEFAULT 0, CHECK ≥ 0 | Current balance (₹) |
| account_status | ENUM | DEFAULT ACTIVE: ACTIVE, INACTIVE, FROZEN, CLOSED | Status |
| opening_date | DATE | DEFAULT current date | Opening date |

**TRANSACTIONS**

| Column | Type | Constraints | Description |
|---|---|---|---|
| transaction_id | BIGINT UNSIGNED | PK | Transaction identifier |
| account_id | INT UNSIGNED | FK → accounts, NOT NULL | Account affected |
| transaction_type | ENUM | DEPOSIT, WITHDRAWAL, TRANSFER_IN, TRANSFER_OUT | Type |
| amount | DECIMAL(15,2) | NOT NULL, CHECK > 0 | Amount |
| balance_after | DECIMAL(15,2) | NOT NULL, CHECK ≥ 0 | Balance after this entry |
| transaction_date | DATETIME | DEFAULT CURRENT_TIMESTAMP | Date and time |
| description | VARCHAR(255) | NULL | Narration |
| reference_number | VARCHAR(30) | NOT NULL, UNIQUE | Unique reference |
| related_account_id | INT UNSIGNED | FK → accounts, NULL | Other account in a transfer |

**USERS**

| Column | Type | Constraints | Description |
|---|---|---|---|
| user_id | INT UNSIGNED | PK | User identifier |
| username | VARCHAR(50) | NOT NULL, UNIQUE | Login name |
| password_hash | VARCHAR(255) | NOT NULL | Salted scrypt hash |
| role | ENUM | ADMIN, CUSTOMER | Access role |
| customer_id | INT UNSIGNED | FK → customers, UNIQUE, NULL | Linked customer (CUSTOMER role) |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | Created on |

# 11. Normalization

* **1NF:** all columns are atomic; repeating data (many accounts per customer) is stored as rows of ACCOUNTS.
* **2NF:** every table uses a single-column primary key, so no partial dependencies exist.
* **3NF:** no transitive dependencies – branch details are stored once in BRANCHES and customer details once in CUSTOMERS; other tables keep only the foreign key.
* **Controlled redundancy:** `accounts.balance` and `transactions.balance_after` are derived values kept for performance and always updated inside the same SQL transaction.

# 12. Transaction Logic (ACID)

All three money operations are stored procedures in `procedures.sql`.

| Step | Deposit | Withdrawal | Fund transfer |
|---|---|---|---|
| 1 | Validate amount > 0 | Validate amount > 0 | Validate amount > 0 and accounts differ |
| 2 | START TRANSACTION, lock account row (`FOR UPDATE`) | same | START TRANSACTION, lock both rows |
| 3 | Check account is ACTIVE | ACTIVE and balance ≥ amount | Both ACTIVE, sender balance ≥ amount |
| 4 | balance += amount | balance −= amount | sender −= amount, receiver += amount |
| 5 | Insert DEPOSIT row | Insert WITHDRAWAL row | Insert TRANSFER_OUT and TRANSFER_IN rows |
| 6 | COMMIT | COMMIT | COMMIT |
| Error | EXIT HANDLER → ROLLBACK → error returned to the API | same | same |

Atomicity comes from START TRANSACTION/COMMIT/ROLLBACK, consistency from constraints and checks, isolation from row locks, and durability from InnoDB's redo log.

# 13. SQL Queries with Explanations

The complete, commented script is `database/queries.sql`. It covers: CREATE/ALTER/DROP, INSERT/UPDATE/DELETE, SELECT with WHERE, ORDER BY, DISTINCT, LIMIT; COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING; INNER, LEFT, RIGHT and SELF joins; subqueries, nested queries, EXISTS, IN, BETWEEN, CASE; views, indexes, stored procedures, triggers and transactions. Selected examples:

**Customers who never made a transaction**

```sql
SELECT c.customer_id, c.full_name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM accounts a JOIN transactions t ON t.account_id = a.account_id
                  WHERE a.customer_id = c.customer_id);
```
*Explanation:* for each customer the subquery looks for any transaction on any of his accounts; `NOT EXISTS` keeps customers where nothing is found.

**Branch-wise total balance**

```sql
SELECT b.branch_name, COALESCE(SUM(a.balance), 0) AS total_balance
FROM branches b LEFT JOIN accounts a ON a.branch_id = b.branch_id
GROUP BY b.branch_id, b.branch_name;
```
*Explanation:* LEFT JOIN keeps branches without accounts; GROUP BY adds balances per branch.

**Customers with multiple accounts**

```sql
SELECT c.full_name, COUNT(*) AS number_of_accounts
FROM customers c JOIN accounts a ON a.customer_id = c.customer_id
GROUP BY c.customer_id, c.full_name HAVING COUNT(*) > 1;
```
*Explanation:* rows are grouped per customer and HAVING keeps only groups with more than one account.

# 14. Screenshots

*(Insert screenshots after running the project; one per page.)*

| No. | Screen | Placeholder |
|---|---|---|
| 1 | Login page (Admin / Customer) | [Screenshot 1] |
| 2 | Admin dashboard with charts | [Screenshot 2] |
| 3 | Customer management | [Screenshot 3] |
| 4 | Account management | [Screenshot 4] |
| 5 | Deposit / Withdraw / Transfer | [Screenshot 5] |
| 6 | Transaction history | [Screenshot 6] |
| 7 | Account statement | [Screenshot 7] |
| 8 | Customer dashboard | [Screenshot 8] |
| 9 | MySQL Workbench – tables and ER (Database → Reverse Engineer) | [Screenshot 9] |

# 15. Testing and Test Cases

| ID | Test case | Input | Expected result |
|---|---|---|---|
| T1 | Admin login | admin / Admin@123 | Dashboard opens |
| T2 | Wrong password | admin / wrong | Error message, no login |
| T3 | Customer logs in on Admin tab | aarav / Customer@123 (Admin Login) | Rejected |
| T4 | Add customer | Valid details | Customer saved, appears in list |
| T5 | Duplicate e-mail | Existing e-mail | "Duplicate value" error |
| T6 | Invalid phone | 12345 | Validation error |
| T7 | Under-age customer | DOB less than 18 years ago | Error (validation / trigger) |
| T8 | Delete customer with accounts | Customer 1 | Blocked with message |
| T9 | Create account with initial deposit | Savings, ₹5,000 | Account number generated; opening deposit in ledger |
| T10 | Deposit | Valid account, ₹1,000 | Balance +1,000, DEPOSIT row, reference shown |
| T11 | Deposit negative amount | −500 | Rejected |
| T12 | Withdraw within balance | ₹500 | Balance −500 |
| T13 | Withdraw above balance | More than balance | "Insufficient balance", balance unchanged |
| T14 | Transfer | A → B, ₹1,000 | A −1,000, B +1,000, two ledger rows |
| T15 | Transfer to same account | A → A | Rejected |
| T16 | Transfer with insufficient funds | Large amount | Rolled back, both balances unchanged |
| T17 | Deposit into INACTIVE account | Account 100100000004 | "Account is not ACTIVE" |
| T18 | Close account with balance | Status → CLOSED | Blocked by trigger |
| T19 | Delete a transaction (SQL) | `DELETE FROM transactions ...` | Blocked by trigger |
| T20 | Customer views other's account | Change URL/ID in API | 403 Forbidden |
| T21 | Statement | Account, date range | Opening balance, rows, totals, closing balance |
| T22 | Logout then reuse token | Old token | 401 Unauthorized |
| T23 | API without token | GET /api/accounts | 401 Unauthorized |
| T24 | SQL injection attempt | `' OR 1=1 --` as username | Login fails (parameterized query) |

# 16. Conclusion

BankEase shows how a relational database, enforced with constraints, triggers, stored procedures and transactions, can run core banking operations reliably. Moving the critical rules into MySQL means that no client – web, script or future mobile app – can create a negative balance or a half-finished transfer.

# 17. Future Scope

* Loans, fixed/recurring deposits, interest calculation and scheduled jobs (MySQL events).
* Debit/credit card management, e-mail/SMS/OTP notifications and two-factor authentication.
* Transaction limits, fraud detection rules and an audit-log table.
* Role hierarchy (manager, cashier), pagination for very large tables, PDF export on the server.
* Cloud deployment with HTTPS, database replication and automated backups.

# 18. References

1. Silberschatz, Korth, Sudarshan – *Database System Concepts*, McGraw-Hill.
2. Elmasri, Navathe – *Fundamentals of Database Systems*, Pearson.
3. MySQL 8.0 Reference Manual – https://dev.mysql.com/doc/refman/8.0/en/
4. Express.js documentation – https://expressjs.com
5. React documentation – https://react.dev
6. Tailwind CSS documentation – https://tailwindcss.com/docs
7. Node.js `crypto.scrypt` documentation – https://nodejs.org/api/crypto.html
