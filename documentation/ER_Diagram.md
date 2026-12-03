# BankEase – ER Diagram, Relationships and Normalization

![ER Diagram](ER_Diagram.png)

Files: `ER_Diagram.png` (picture for the report), `ER_Diagram.svg` (editable vector), `ER_Diagram.mmd` (Mermaid source – paste it into https://mermaid.live to get an alternative auto-drawn version).

## 1. Entities and keys

| Entity | Primary key | Foreign keys | Unique keys |
|---|---|---|---|
| BRANCHES | branch_id | – | branch_name, ifsc_code |
| EMPLOYEES | employee_id | branch_id → BRANCHES, manager_id → EMPLOYEES | email |
| CUSTOMERS | customer_id | – | email, phone |
| ACCOUNTS | account_id | customer_id → CUSTOMERS, branch_id → BRANCHES | account_number |
| TRANSACTIONS | transaction_id | account_id → ACCOUNTS, related_account_id → ACCOUNTS | reference_number |
| USERS | user_id | customer_id → CUSTOMERS | username, customer_id |

## 2. Relationships (simple language for viva)

| Relationship | Type | Meaning |
|---|---|---|
| BRANCHES – EMPLOYEES | One-to-many | A branch has many employees; an employee works at exactly one branch. |
| BRANCHES – ACCOUNTS | One-to-many | A branch holds many accounts; an account belongs to one branch. |
| CUSTOMERS – ACCOUNTS | One-to-many | A customer can own many accounts (savings + current); an account has one owner. |
| ACCOUNTS – TRANSACTIONS | One-to-many | An account has many transactions; every transaction belongs to one account. |
| CUSTOMERS – USERS | One-to-one (optional) | A customer may have one login; a login belongs to one customer. `UNIQUE(customer_id)` makes it 1:1. Admin users have no customer. |
| EMPLOYEES – EMPLOYEES | One-to-many (self) | An employee reports to one manager (`manager_id`); a manager has many employees. |
| CUSTOMERS – BRANCHES | **Many-to-many** | A customer can bank at many branches; a branch serves many customers. It is resolved by the **ACCOUNTS** table, which holds both foreign keys (an *associative / bridge* entity). |
| ACCOUNTS – ACCOUNTS (through TRANSACTIONS) | Many-to-many | Money moves between accounts. Each transfer stores two rows; `related_account_id` points to the other account. |

## 3. Normalization (up to 3NF)

**1NF – atomic values, no repeating groups.** Every column holds one value (phone is one number, not a list). Several accounts of a customer are separate rows in ACCOUNTS, not columns like `account1, account2`.

**2NF – no partial dependency.** Every table has a single-column primary key (`customer_id`, `account_id` …), so a non-key column can never depend on "part" of a key.

**3NF – no transitive dependency.** Non-key columns depend only on the key:
* Branch name/address/IFSC are stored once in BRANCHES; ACCOUNTS stores only `branch_id` (otherwise `account → branch_id → branch_name` would be a transitive dependency).
* Customer name/phone/address are stored once in CUSTOMERS; ACCOUNTS stores only `customer_id`.
* Employees store `branch_id`, not branch name.

**Controlled redundancy (explain this if asked):** `transactions.balance_after` and `accounts.balance` are derived values (a balance could be computed with SUM over transactions). They are kept on purpose for speed and easy statements, and they are always changed together inside one SQL transaction so they can never disagree.

**BCNF:** every determinant (left side of a dependency) is a candidate key in all six tables, so the design also satisfies BCNF.

## 4. Relational schema

```
BRANCHES(branch_id PK, branch_name UK, branch_address, ifsc_code UK)
EMPLOYEES(employee_id PK, employee_name, branch_id FK, designation, email UK, manager_id FK→EMPLOYEES)
CUSTOMERS(customer_id PK, full_name, email UK, phone UK, address, date_of_birth, registration_date)
ACCOUNTS(account_id PK, customer_id FK, branch_id FK, account_number UK, account_type, balance, account_status, opening_date)
TRANSACTIONS(transaction_id PK, account_id FK, transaction_type, amount, balance_after, transaction_date,
             description, reference_number UK, related_account_id FK→ACCOUNTS)
USERS(user_id PK, username UK, password_hash, role, customer_id FK UK)
```
