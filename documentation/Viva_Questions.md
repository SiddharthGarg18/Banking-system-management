# BankEase – 30 DBMS Viva Questions with Answers

**1. What is a primary key? Which primary keys does BankEase use?**
A primary key uniquely identifies each row and cannot be NULL or duplicate. Examples: `customer_id`, `account_id`, `transaction_id`, `branch_id`, `employee_id`, `user_id`.

**2. What is a foreign key? Give two examples.**
A column that refers to the primary key of another table to keep data consistent. `accounts.customer_id → customers.customer_id` and `accounts.branch_id → branches.branch_id`. MySQL refuses an account for a customer that does not exist.

**3. Primary key vs unique key?**
Both are unique. A table has only one primary key and it cannot be NULL; a table can have many unique keys (email, phone, account_number, ifsc_code) and they may allow NULL.

**4. Which constraints did you use?**
PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK (`balance >= 0`, `amount > 0`, phone 10 digits, IFSC format) and DEFAULT (`balance = 0`, `account_status = 'ACTIVE'`, `registration_date = CURRENT_DATE`).

**5. Why `CHECK (balance >= 0)`?**
To make a negative balance impossible at the database level, even if the application has a bug. A trigger repeats this rule as a second safety net.

**6. What is normalization? Which normal form is your database in?**
Organising tables to remove redundancy and update anomalies. BankEase is in 3NF (and BCNF): customer, branch and account details are stored in separate tables and linked by keys.

**7. Explain 1NF, 2NF and 3NF with the bank example.**
1NF: atomic values – one phone number per column, one account per row. 2NF: no partial dependency – single-column keys. 3NF: no transitive dependency – branch name is stored in BRANCHES, not repeated in ACCOUNTS.

**8. Is there any redundancy in your design?**
Yes, deliberate: `accounts.balance` and `transactions.balance_after` are derived from transactions. They are updated together in one SQL transaction for speed and consistent statements.

**9. How is the many-to-many relationship handled?**
Customer–Branch is many-to-many. The ACCOUNTS table is the bridge table with `customer_id` and `branch_id`, which turns it into two one-to-many relationships.

**10. Where do you have a one-to-one relationship?**
CUSTOMERS–USERS. `users.customer_id` is a foreign key that is also UNIQUE, so one customer has at most one login.

**11. Where did you use a self join?**
EMPLOYEES: `manager_id` refers to `employee_id` of the same table. `employees e LEFT JOIN employees m ON m.employee_id = e.manager_id` lists every employee with the manager's name.

**12. INNER JOIN vs LEFT JOIN – example?**
INNER JOIN returns only matching rows (customers who have accounts). LEFT JOIN returns all rows of the left table, with NULLs where there is no match (all customers, including Harpreet who has no account).

**13. How did you find accounts with no transactions?**
`accounts LEFT JOIN transactions ... WHERE t.transaction_id IS NULL`. The same can be written with `NOT EXISTS`.

**14. WHERE vs HAVING?**
WHERE filters rows before grouping; HAVING filters groups after GROUP BY. Example: `GROUP BY customer_id HAVING COUNT(*) > 1` finds customers with several accounts.

**15. What is a subquery? Example from the project.**
A query inside another query. `WHERE balance = (SELECT MAX(balance) FROM accounts)` finds the account with the highest balance.

**16. EXISTS vs IN?**
`IN` compares a value with a list returned by a subquery. `EXISTS` only checks whether the subquery returns any row (and stops early). `NOT EXISTS` is used for "customers who never made a transaction".

**17. What is a transaction in SQL?**
A group of statements treated as one unit of work. In a transfer, debit, credit and two ledger rows must all succeed or none should.

**18. Explain ACID with a fund transfer.**
Atomicity: debit and credit happen together or not at all. Consistency: balance never negative, total money unchanged. Isolation: locking with `FOR UPDATE` stops two users changing the same balance together. Durability: after COMMIT the data survives a crash.

**19. What do COMMIT and ROLLBACK do?**
COMMIT makes all changes of the transaction permanent. ROLLBACK cancels them. In `sp_transfer`, COMMIT runs after both updates and inserts succeed; an exit handler runs ROLLBACK on any error (e.g. "Insufficient balance").

**20. What is SAVEPOINT?**
A marker inside a transaction. `ROLLBACK TO savepoint_name` undoes only the work after that point (shown in queries.sql Part 9).

**21. How do you prevent negative balances?**
Three layers: the application validates the amount; the stored procedure checks `balance >= amount` before debiting; the database has `CHECK (balance >= 0)` plus a trigger.

**22. How do you prevent duplicate transaction records?**
`reference_number` is UNIQUE. A duplicate insert fails and the whole transaction rolls back. Row locks also stop two requests from processing the same balance at once.

**23. What does `SELECT ... FOR UPDATE` do?**
It locks the selected row(s) until COMMIT/ROLLBACK, so another transaction must wait. This prevents lost updates.

**24. What is a deadlock and how did you reduce the risk?**
Two transactions each wait for a lock the other holds. In `sp_transfer` both account rows are locked in one statement (`WHERE account_id IN (...) FOR UPDATE`), so they are locked in a fixed order.

**25. What is a stored procedure? Why use it?**
Named SQL code saved in the database. Benefits: logic in one place, fewer round trips, better security (the app needs only CALL permission), consistent transaction handling. Ours: `sp_deposit`, `sp_withdraw`, `sp_transfer`, `sp_account_statement`.

**26. What is a trigger? Which triggers did you create?**
Code that MySQL runs automatically before/after INSERT, UPDATE or DELETE. Ours: customer must be 18+; balance cannot be negative / closed account cannot reopen / account closes only with zero balance; transactions cannot be updated or deleted; ADMIN/CUSTOMER user rule.

**27. Why can transactions not be deleted or edited?**
A bank ledger is an audit trail. Corrections are made with new entries, never by changing history. Triggers `trg_transactions_no_update/no_delete` enforce this.

**28. What is a view? Which views did you create?**
A saved SELECT that behaves like a virtual table. `vw_account_summary` (customer + account + branch) and `vw_branch_summary` (accounts and balance per branch). Views simplify queries and can hide sensitive columns.

**29. What is an index? Why did you add one on transactions?**
A sorted structure that speeds up searches (like a book index). `idx_tx_account_date (account_id, transaction_date)` makes statements and history queries fast. Cost: extra space and slightly slower writes.

**30. How is security handled?**
Passwords are stored only as salted scrypt hashes. Login returns a JWT; role-based middleware allows ADMIN or CUSTOMER routes. All SQL uses `?` parameters, preventing SQL injection. Password hashes never appear in API responses. Customers can read only their own accounts and transactions.
