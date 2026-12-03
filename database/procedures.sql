-- =====================================================================
-- BankEase - procedures.sql  (run AFTER schema.sql and sample_data.sql)
-- Stored procedures that implement the banking operations as proper
-- SQL TRANSACTIONS (ACID):
--   sp_deposit, sp_withdraw, sp_transfer, sp_account_statement
--
-- Common pattern in every money procedure:
--   1. Validate input BEFORE touching data.
--   2. START TRANSACTION.
--   3. Lock the account row(s) with SELECT ... FOR UPDATE so two users
--      cannot change the same balance at the same time (Isolation).
--   4. Check status / balance, then UPDATE balance + INSERT transaction row.
--   5. COMMIT  -> both changes become permanent together (Atomicity).
--   6. If ANY error happens the EXIT HANDLER runs ROLLBACK and re-raises
--      the error, so nothing is half-saved.
-- Errors use SIGNAL SQLSTATE '45000' with a readable message.
-- In MySQL Workbench these scripts work as-is (DELIMITER is handled).
-- =====================================================================
USE bank_management_db;

DROP PROCEDURE IF EXISTS sp_deposit;
DROP PROCEDURE IF EXISTS sp_withdraw;
DROP PROCEDURE IF EXISTS sp_transfer;
DROP PROCEDURE IF EXISTS sp_account_statement;

DELIMITER $$

-- ---------------------------------------------------------------------
-- DEPOSIT: add money to one account
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_deposit(
  IN p_account_number CHAR(12),
  IN p_amount         DECIMAL(15,2),
  IN p_description    VARCHAR(255)
)
BEGIN
  DECLARE v_id      INT UNSIGNED DEFAULT NULL;
  DECLARE v_status  VARCHAR(10);
  DECLARE v_balance DECIMAL(15,2);
  DECLARE v_new     DECIMAL(15,2);
  DECLARE v_ref     VARCHAR(30);

  -- Any SQL error: undo everything, then pass the error to the caller
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Deposit amount must be greater than zero';
  END IF;

  START TRANSACTION;

  SELECT account_id, account_status, balance
    INTO v_id, v_status, v_balance
    FROM accounts WHERE account_number = p_account_number FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Account not found';
  END IF;
  IF v_status <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Account is not ACTIVE; deposit not allowed';
  END IF;

  SET v_new = v_balance + p_amount;
  SET v_ref = CONCAT('DEP', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), LPAD(FLOOR(RAND() * 10000), 4, '0'));

  UPDATE accounts SET balance = v_new WHERE account_id = v_id;

  INSERT INTO transactions
    (account_id, transaction_type, amount, balance_after, description, reference_number)
  VALUES
    (v_id, 'DEPOSIT', p_amount, v_new, IFNULL(NULLIF(p_description, ''), 'Cash deposit'), v_ref);

  COMMIT;

  SELECT v_ref AS reference_number, v_new AS balance_after;
END$$

-- ---------------------------------------------------------------------
-- WITHDRAW: take money out, only if enough balance is available
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_withdraw(
  IN p_account_number CHAR(12),
  IN p_amount         DECIMAL(15,2),
  IN p_description    VARCHAR(255)
)
BEGIN
  DECLARE v_id      INT UNSIGNED DEFAULT NULL;
  DECLARE v_status  VARCHAR(10);
  DECLARE v_balance DECIMAL(15,2);
  DECLARE v_new     DECIMAL(15,2);
  DECLARE v_ref     VARCHAR(30);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Withdrawal amount must be greater than zero';
  END IF;

  START TRANSACTION;

  SELECT account_id, account_status, balance
    INTO v_id, v_status, v_balance
    FROM accounts WHERE account_number = p_account_number FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Account not found';
  END IF;
  IF v_status <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Account is not ACTIVE; withdrawal not allowed';
  END IF;
  IF v_balance < p_amount THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient balance';
  END IF;

  SET v_new = v_balance - p_amount;
  SET v_ref = CONCAT('WDR', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), LPAD(FLOOR(RAND() * 10000), 4, '0'));

  UPDATE accounts SET balance = v_new WHERE account_id = v_id;

  INSERT INTO transactions
    (account_id, transaction_type, amount, balance_after, description, reference_number)
  VALUES
    (v_id, 'WITHDRAWAL', p_amount, v_new, IFNULL(NULLIF(p_description, ''), 'Cash withdrawal'), v_ref);

  COMMIT;

  SELECT v_ref AS reference_number, v_new AS balance_after;
END$$

-- ---------------------------------------------------------------------
-- TRANSFER: move money from one account to another.
-- Both balance updates and both transaction rows are ONE transaction:
-- either all four changes are saved, or none (Atomicity).
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_transfer(
  IN p_from_account CHAR(12),
  IN p_to_account   CHAR(12),
  IN p_amount       DECIMAL(15,2),
  IN p_description  VARCHAR(255)
)
BEGIN
  DECLARE v_from_id   INT UNSIGNED DEFAULT NULL;
  DECLARE v_to_id     INT UNSIGNED DEFAULT NULL;
  DECLARE v_from_bal  DECIMAL(15,2);
  DECLARE v_to_bal    DECIMAL(15,2);
  DECLARE v_from_stat VARCHAR(10);
  DECLARE v_to_stat   VARCHAR(10);
  DECLARE v_locked    INT;
  DECLARE v_base      VARCHAR(30);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transfer amount must be greater than zero';
  END IF;
  IF p_from_account = p_to_account THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sender and receiver accounts must be different';
  END IF;

  SELECT account_id INTO v_from_id FROM accounts WHERE account_number = p_from_account;
  SELECT account_id INTO v_to_id   FROM accounts WHERE account_number = p_to_account;
  IF v_from_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sender account not found';
  END IF;
  IF v_to_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Receiver account not found';
  END IF;

  START TRANSACTION;

  -- Lock BOTH rows in one statement (InnoDB scans the primary key in
  -- ascending order), so two opposite transfers cannot deadlock.
  SELECT COUNT(*) INTO v_locked
    FROM accounts WHERE account_id IN (v_from_id, v_to_id) FOR UPDATE;

  SELECT balance, account_status INTO v_from_bal, v_from_stat
    FROM accounts WHERE account_id = v_from_id FOR UPDATE;
  SELECT balance, account_status INTO v_to_bal, v_to_stat
    FROM accounts WHERE account_id = v_to_id FOR UPDATE;

  IF v_from_stat <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sender account is not ACTIVE';
  END IF;
  IF v_to_stat <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Receiver account is not ACTIVE';
  END IF;
  IF v_from_bal < p_amount THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient balance in sender account';
  END IF;

  SET v_base = CONCAT('TRF', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), LPAD(FLOOR(RAND() * 10000), 4, '0'));

  UPDATE accounts SET balance = balance - p_amount WHERE account_id = v_from_id;  -- debit
  UPDATE accounts SET balance = balance + p_amount WHERE account_id = v_to_id;    -- credit

  INSERT INTO transactions
    (account_id, transaction_type, amount, balance_after, description, reference_number, related_account_id)
  VALUES
    (v_from_id, 'TRANSFER_OUT', p_amount, v_from_bal - p_amount,
     IFNULL(NULLIF(p_description, ''), CONCAT('Transfer to ', p_to_account)),
     CONCAT(v_base, '-D'), v_to_id),
    (v_to_id, 'TRANSFER_IN', p_amount, v_to_bal + p_amount,
     IFNULL(NULLIF(p_description, ''), CONCAT('Transfer from ', p_from_account)),
     CONCAT(v_base, '-C'), v_from_id);

  COMMIT;

  SELECT v_base AS reference_number, v_from_bal - p_amount AS balance_after;
END$$

-- ---------------------------------------------------------------------
-- STATEMENT: all transactions of an account between two dates
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_account_statement(
  IN p_account_number CHAR(12),
  IN p_from DATE,
  IN p_to   DATE
)
BEGIN
  SELECT t.transaction_date, t.reference_number, t.transaction_type,
         t.description, t.amount, t.balance_after
    FROM transactions t
    JOIN accounts a ON a.account_id = t.account_id
   WHERE a.account_number = p_account_number
     AND DATE(t.transaction_date) BETWEEN p_from AND p_to
   ORDER BY t.transaction_date, t.transaction_id;
END$$

DELIMITER ;
