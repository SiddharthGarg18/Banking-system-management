-- =====================================================================
-- BankEase - Bank Management System
-- File   : schema.sql  (run this FIRST)
-- Purpose: Creates database bank_management_db and all 6 tables with
--          PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK, DEFAULT.
-- Needs  : MySQL 8.0.16 or newer (CHECK constraints are enforced).
-- Design : Normalised up to 3NF (see documentation/ER_Diagram.md).
-- =====================================================================

DROP DATABASE IF EXISTS bank_management_db;
CREATE DATABASE bank_management_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bank_management_db;

-- ---------------------------------------------------------------------
-- 1. BRANCHES : one row per physical bank branch
-- ---------------------------------------------------------------------
CREATE TABLE branches (
  branch_id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  branch_name    VARCHAR(100) NOT NULL UNIQUE,
  branch_address VARCHAR(255) NOT NULL,
  ifsc_code      CHAR(11)     NOT NULL UNIQUE,
  -- IFSC format: 4 letters, the digit 0, then 6 letters/digits
  CONSTRAINT chk_branch_ifsc CHECK (ifsc_code REGEXP '^[A-Z]{4}0[A-Z0-9]{6}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. EMPLOYEES : staff working at a branch
--    manager_id is a SELF-REFERENCING foreign key (employee -> manager)
-- ---------------------------------------------------------------------
CREATE TABLE employees (
  employee_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_name VARCHAR(100) NOT NULL,
  branch_id     INT UNSIGNED NOT NULL,
  designation   VARCHAR(60)  NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  manager_id    INT UNSIGNED NULL,
  CONSTRAINT fk_emp_branch  FOREIGN KEY (branch_id)  REFERENCES branches(branch_id),
  CONSTRAINT fk_emp_manager FOREIGN KEY (manager_id) REFERENCES employees(employee_id)
                            ON DELETE SET NULL,
  CONSTRAINT chk_emp_email  CHECK (email LIKE '%_@_%._%')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. CUSTOMERS : bank customers (personal details only)
-- ---------------------------------------------------------------------
CREATE TABLE customers (
  customer_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name         VARCHAR(100) NOT NULL,
  email             VARCHAR(120) NOT NULL UNIQUE,
  phone             CHAR(10)     NOT NULL UNIQUE,
  address           VARCHAR(255) NOT NULL,
  date_of_birth     DATE         NOT NULL,
  registration_date DATE         NOT NULL DEFAULT (CURRENT_DATE),
  CONSTRAINT chk_cust_phone CHECK (phone REGEXP '^[0-9]{10}$'),
  CONSTRAINT chk_cust_email CHECK (email LIKE '%_@_%._%')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. ACCOUNTS : a customer can hold many accounts, each at one branch.
--    This table is the associative (bridge) table that turns the
--    many-to-many Customer <-> Branch relationship into two 1:N links.
-- ---------------------------------------------------------------------
CREATE TABLE accounts (
  account_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id    INT UNSIGNED NOT NULL,
  branch_id      INT UNSIGNED NOT NULL,
  account_number CHAR(12)     NOT NULL UNIQUE,
  account_type   ENUM('SAVINGS','CURRENT') NOT NULL,
  balance        DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  account_status ENUM('ACTIVE','INACTIVE','FROZEN','CLOSED') NOT NULL DEFAULT 'ACTIVE',
  opening_date   DATE NOT NULL DEFAULT (CURRENT_DATE),
  CONSTRAINT fk_acc_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
  CONSTRAINT fk_acc_branch   FOREIGN KEY (branch_id)   REFERENCES branches(branch_id),
  CONSTRAINT chk_acc_balance CHECK (balance >= 0),            -- no negative balance
  CONSTRAINT chk_acc_number  CHECK (account_number REGEXP '^[0-9]{12}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. TRANSACTIONS : every money movement. Rows are never edited/deleted
--    (enforced by triggers). A transfer creates TWO rows:
--    TRANSFER_OUT on the sender and TRANSFER_IN on the receiver.
--    balance_after stores the balance right after the transaction,
--    which makes statements simple and auditable.
-- ---------------------------------------------------------------------
CREATE TABLE transactions (
  transaction_id    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id        INT UNSIGNED NOT NULL,
  transaction_type  ENUM('DEPOSIT','WITHDRAWAL','TRANSFER_IN','TRANSFER_OUT') NOT NULL,
  amount            DECIMAL(15,2) NOT NULL,
  balance_after     DECIMAL(15,2) NOT NULL,
  transaction_date  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  description       VARCHAR(255) NULL,
  reference_number  VARCHAR(30)  NOT NULL UNIQUE,              -- stops duplicate records
  related_account_id INT UNSIGNED NULL,                        -- other side of a transfer
  CONSTRAINT fk_tx_account FOREIGN KEY (account_id)         REFERENCES accounts(account_id),
  CONSTRAINT fk_tx_related FOREIGN KEY (related_account_id) REFERENCES accounts(account_id),
  CONSTRAINT chk_tx_amount CHECK (amount > 0),
  CONSTRAINT chk_tx_balance CHECK (balance_after >= 0)
) ENGINE=InnoDB;

CREATE INDEX idx_tx_account_date ON transactions (account_id, transaction_date);

-- ---------------------------------------------------------------------
-- 6. USERS : login accounts. ADMIN users have no customer_id;
--    CUSTOMER users link 1-to-1 to a customer (UNIQUE customer_id).
--    The ADMIN/CUSTOMER <-> customer_id rule is enforced in triggers.sql
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('ADMIN','CUSTOMER') NOT NULL DEFAULT 'CUSTOMER',
  customer_id   INT UNSIGNED NULL UNIQUE,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
) ENGINE=InnoDB;
