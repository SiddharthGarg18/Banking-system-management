-- =====================================================================
-- BankEase - triggers.sql  (run LAST, after sample_data.sql)
-- Triggers are business rules that MySQL enforces automatically.
-- =====================================================================
USE bank_management_db;

DROP TRIGGER IF EXISTS trg_customers_age_insert;
DROP TRIGGER IF EXISTS trg_customers_age_update;
DROP TRIGGER IF EXISTS trg_accounts_before_update;
DROP TRIGGER IF EXISTS trg_transactions_no_update;
DROP TRIGGER IF EXISTS trg_transactions_no_delete;
DROP TRIGGER IF EXISTS trg_users_role_insert;
DROP TRIGGER IF EXISTS trg_users_role_update;

DELIMITER $$

-- Rule 1: customers must be at least 18 years old
CREATE TRIGGER trg_customers_age_insert BEFORE INSERT ON customers
FOR EACH ROW
BEGIN
  IF TIMESTAMPDIFF(YEAR, NEW.date_of_birth, CURDATE()) < 18 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Customer must be at least 18 years old';
  END IF;
END$$

CREATE TRIGGER trg_customers_age_update BEFORE UPDATE ON customers
FOR EACH ROW
BEGIN
  IF TIMESTAMPDIFF(YEAR, NEW.date_of_birth, CURDATE()) < 18 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Customer must be at least 18 years old';
  END IF;
END$$

-- Rule 2: account safety checks
--   * balance can never become negative
--   * a CLOSED account cannot be re-opened
--   * an account can be closed only when its balance is zero
CREATE TRIGGER trg_accounts_before_update BEFORE UPDATE ON accounts
FOR EACH ROW
BEGIN
  IF NEW.balance < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Balance cannot be negative';
  END IF;
  IF OLD.account_status = 'CLOSED' AND NEW.account_status <> 'CLOSED' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A closed account cannot be re-opened';
  END IF;
  IF NEW.account_status = 'CLOSED' AND OLD.account_status <> 'CLOSED' AND NEW.balance > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Withdraw the remaining balance before closing the account';
  END IF;
END$$

-- Rule 3: the transaction ledger is append-only (audit protection)
CREATE TRIGGER trg_transactions_no_update BEFORE UPDATE ON transactions
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transactions cannot be modified';
END$$

CREATE TRIGGER trg_transactions_no_delete BEFORE DELETE ON transactions
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transactions cannot be deleted';
END$$

-- Rule 4: ADMIN users have no customer_id, CUSTOMER users must have one
CREATE TRIGGER trg_users_role_insert BEFORE INSERT ON users
FOR EACH ROW
BEGIN
  IF (NEW.role = 'ADMIN' AND NEW.customer_id IS NOT NULL)
     OR (NEW.role = 'CUSTOMER' AND NEW.customer_id IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ADMIN must not have a customer_id; CUSTOMER must have one';
  END IF;
END$$

CREATE TRIGGER trg_users_role_update BEFORE UPDATE ON users
FOR EACH ROW
BEGIN
  IF (NEW.role = 'ADMIN' AND NEW.customer_id IS NOT NULL)
     OR (NEW.role = 'CUSTOMER' AND NEW.customer_id IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ADMIN must not have a customer_id; CUSTOMER must have one';
  END IF;
END$$

DELIMITER ;
