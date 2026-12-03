# BankEase – Bank Management System (MCA DBMS Project)

A full-stack banking application: **React + Tailwind** frontend, **Node.js + Express** REST API, **MySQL** database with constraints, stored procedures, triggers and SQL-transaction-based banking operations.

```
bank-management-system/
├── frontend/        React (Vite) + Tailwind CSS + Lucide icons + Recharts
├── backend/         Express API  (routes → middleware → controllers → MySQL)
├── database/
│   ├── schema.sql        tables + constraints          (run 1st)
│   ├── sample_data.sql   branches, customers, accounts, transactions, users  (run 2nd)
│   ├── procedures.sql    sp_deposit, sp_withdraw, sp_transfer, sp_account_statement  (run 3rd)
│   ├── triggers.sql      business-rule triggers        (run 4th)
│   └── queries.sql       all DBMS practical queries (run separately, query by query)
├── documentation/   ER diagram (PNG/SVG/Mermaid), project report (.md/.docx), 30 viva Q&A
└── README.md
```

## 1. Prerequisites (Windows and Mac)

| Tool | Windows | Mac |
|---|---|---|
| Node.js 18+ (LTS) | Download from nodejs.org and install | `brew install node` or installer from nodejs.org |
| MySQL 8.0.16+ and MySQL Workbench | MySQL Installer from dev.mysql.com (choose Server + Workbench) | `brew install mysql` + Workbench from dev.mysql.com, or the DMG installer |
| Git, VS Code | git-scm.com, code.visualstudio.com | `brew install git`, VS Code |

Check versions in a terminal (PowerShell on Windows, Terminal on Mac): `node -v`, `npm -v`, `mysql --version`.
Remember the MySQL **root password** you set during installation. (Mac with Homebrew: start MySQL with `brew services start mysql`.)

## 2. Create the database (MySQL Workbench)

1. Open Workbench → connect to your local MySQL server.
2. `File → Open SQL Script…` and run these files **in this order**, each with the ⚡ *Execute* button (select all, then run):
   1. `database/schema.sql`
   2. `database/sample_data.sql`
   3. `database/procedures.sql`
   4. `database/triggers.sql`
3. Refresh the Schemas panel: `bank_management_db` should show 6 tables. Quick check:
   `SELECT COUNT(*) FROM bank_management_db.transactions;` → 34 rows.

> `schema.sql` drops and recreates `bank_management_db`, so re-running it resets everything (then re-run the other three files).

## 3. Run the backend

```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
# open .env and set DB_PASSWORD (your MySQL root password) and JWT_SECRET (any long random text)
npm start                   # or: npm run dev   (auto-restart on changes)
```
You should see `BankEase API running on http://localhost:5000` and `MySQL connected`.
Health check: open http://localhost:5000/api/health.

## 4. Run the frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The Vite dev server forwards `/api` calls to the backend on port 5000.

## 5. Demo logins

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `Admin@123` |
| Customer | `aarav` | `Customer@123` (has 2 accounts) |
| Customer | `priya`, `rohan` | `Customer@123` |

Use the **Admin Login / Customer Login** tabs on the login page. You can create more customer logins from *Customers → Add Customer* (fill the optional username/password).

## 6. Features

* **Admin:** dashboard (totals, charts, recent transactions, branch summary), customers (add / view / edit / delete / search by name or ID), accounts (create savings/current, filter, change status), deposit, withdraw, transfer, all transactions, statements, branches and employees CRUD.
* **Customer:** own dashboard, accounts and balances, own transactions, own statements (printable / save as PDF), transfer from own account.
* Form validation, confirmation dialogs, success/error toasts, responsive layout, data tables, search and filters.

## 7. API overview (all under `/api`, JWT `Authorization: Bearer <token>`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Customers (admin) | `GET /customers?search=`, `GET /customers/:id`, `POST`, `PUT /:id`, `DELETE /:id` |
| Accounts | `GET /accounts?q=&type=&status=&branch_id=`, `GET /accounts/:id`, `POST` (admin), `PATCH /accounts/:id/status` (admin), `GET /accounts/:id/statement?from=&to=` |
| Branches | `GET /branches`, `POST/PUT/DELETE` (admin) |
| Employees (admin) | `GET/POST/PUT/DELETE /employees` |
| Transactions | `GET /transactions?type=&account=&from=&to=&q=` |
| Banking | `POST /banking/deposit`, `/banking/withdraw` (admin), `POST /banking/transfer` |
| Dashboard | `GET /dashboard/stats` (admin) |

## 8. How the banking logic works (viva summary)

Deposits, withdrawals and transfers are MySQL **stored procedures** (`procedures.sql`). Each one: validates input → `START TRANSACTION` → locks the account row(s) with `SELECT … FOR UPDATE` → checks status and balance → updates balance(s) → inserts ledger row(s) → `COMMIT`. Any error triggers an `EXIT HANDLER` that runs `ROLLBACK`. A transfer writes two ledger rows (`TRANSFER_OUT`, `TRANSFER_IN`) with references ending `-D` / `-C`. Negative balances are blocked by the `CHECK (balance >= 0)` constraint, the procedures and a trigger; duplicate transactions are blocked by the UNIQUE `reference_number`.

Security: passwords stored as salted **scrypt** hashes (Node's built-in `crypto`), JWT login, role-based middleware, parameterized queries (`?`), no password hashes in API responses, logout blacklists the token.

## 9. Team contribution

| Member 1 – Database & Backend | Member 2 – Frontend & Documentation |
|---|---|
| Database design, ER diagram, normalization | React frontend, dashboard UI, charts |
| `schema.sql`, `queries.sql`, procedures, triggers | Customer, account and banking-operation pages |
| Express APIs, authentication, MySQL integration | API integration, form validation, notifications |
| Testing of SQL and API | Project report, screenshots, presentation |

**Both members** must be able to explain the ER diagram, normalization, ACID/transaction logic in `sp_transfer`, and the 18 banking queries.

## 10. Suggested viva demo flow (5 minutes)

1. Show ER diagram → explain the 1:N, 1:1 and M:N (via ACCOUNTS) relationships and 3NF.
2. Workbench: show `schema.sql` constraints, then run 3–4 queries from `queries.sql` (joins, GROUP BY/HAVING, NOT EXISTS).
3. App: login as admin → dashboard → create customer → create account → deposit → transfer.
4. Show an error: withdraw more than the balance → "Insufficient balance"; explain ROLLBACK.
5. In Workbench: `SELECT * FROM transactions ORDER BY transaction_id DESC LIMIT 5;` to show the ledger rows and `balance_after`.
6. Try `DELETE FROM transactions WHERE transaction_id = 1;` → trigger error.
7. Login as customer `aarav` → only own data is visible.

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| `Access denied for user 'root'` | Wrong `DB_PASSWORD` in `backend/.env` |
| `Unknown database bank_management_db` | Run `schema.sql` first |
| `CHECK` constraint syntax error | MySQL older than 8.0.16 – upgrade MySQL |
| Login says "Invalid username, password or login type" | Run `sample_data.sql` again; use the correct tab (Admin/Customer) |
| `ER_SP_DOES_NOT_EXIST … sp_deposit` | Run `procedures.sql` |
| Port 5000 busy (Mac AirPlay uses 5000 on some systems) | Change `PORT` in `.env` and the proxy target in `frontend/vite.config.js` |
| Frontend shows network errors | Make sure the backend is running and prints "MySQL connected" |

## 12. Cloud hosting (single-URL production deployment)

The backend serves the built React app (`frontend/dist`) and `/api/*` from a single Node.js server, and supports `DATABASE_URL` / `MYSQL_URL` plus automatic database bootstrap (`AUTO_INIT_DB=true`):

1. **MySQL 8 Database** (must support stored procedures & triggers, e.g. **Railway MySQL**, **Clever Cloud DEV MySQL**, or **Aiven MySQL**):
   - Copy the `DATABASE_URL` (or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
2. **Web Service** (**Railway**, **Render**, or any **Docker** host using `Dockerfile`):
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `DATABASE_URL=<your MySQL connection string>`
     - `DB_SSL=true` (when required by cloud MySQL, e.g. Aiven / Clever Cloud)
     - `AUTO_INIT_DB=true` (creates tables, sample data, stored procedures, and triggers if `users` table does not exist yet)
     - `JWT_SECRET=<long random secret>`
3. Open your live hosted URL and sign in with the demo accounts (`admin` / `Admin@123` or `aarav` / `Customer@123`).
