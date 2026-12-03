import { useEffect, useState } from 'react';
import { Users, Landmark, ArrowDownToLine, ArrowUpFromLine, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, inr, fmtDateTime } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, DataTable, PageHeader, Spinner, StatCard, isCredit } from '../components/UI.jsx';

const PIE_COLORS = ['#4f46e5', '#8b5cf6', '#0ea5e9', '#f59e0b'];

const txColumns = [
  { key: 'transaction_date', label: 'Date', render: (r) => fmtDateTime(r.transaction_date) },
  { key: 'customer_name', label: 'Customer' },
  { key: 'account_number', label: 'Account' },
  { key: 'transaction_type', label: 'Type', render: (r) => <Badge value={r.transaction_type} /> },
  { key: 'amount', label: 'Amount', render: (r) => <span className={isCredit(r.transaction_type) ? 'text-emerald-600' : 'text-rose-600'}>{isCredit(r.transaction_type) ? '+' : '-'}{inr(r.amount)}</span> },
];

function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => { api('/dashboard/stats').then(setData).catch((e) => toast.error(e.message)); }, []); // eslint-disable-line

  if (!data) return <Spinner />;
  const t = data.totals;

  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle="Live overview of the bank" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Users} label="Total Customers" value={t.total_customers} />
        <StatCard icon={Landmark} label="Bank Accounts" value={t.total_accounts} color="sky" />
        <StatCard icon={ArrowDownToLine} label="Total Deposits" value={inr(t.total_deposits)} color="emerald" />
        <StatCard icon={ArrowUpFromLine} label="Total Withdrawals" value={inr(t.total_withdrawals)} color="rose" />
        <StatCard icon={Wallet} label="Total Balance Held" value={inr(t.total_balance)} color="amber" />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Deposits vs Withdrawals (monthly)</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v) => inr(v)} />
                <Legend />
                <Bar dataKey="deposits" name="Deposits" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="withdrawals" name="Withdrawals" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Account Statistics</h2>
          <div className="h-52">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.accountsByType} dataKey="total" nameKey="account_type" innerRadius={45} outerRadius={80} label>
                  {data.accountsByType.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.accountsByStatus.map((s) => <span key={s.account_status} className="flex items-center gap-1 text-xs"><Badge value={s.account_status} /> {s.total}</span>)}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <h2 className="mb-3 font-semibold">Recent Transactions</h2>
          <DataTable columns={txColumns} rows={data.recent} />
        </div>
        <div>
          <h2 className="mb-3 font-semibold">Branch Summary</h2>
          <DataTable columns={[
            { key: 'branch_name', label: 'Branch' },
            { key: 'accounts', label: 'Accounts' },
            { key: 'balance', label: 'Balance', render: (r) => inr(r.balance) },
          ]} rows={data.branchSummary.map((b) => ({ ...b, id: b.branch_name }))} />
        </div>
      </div>
    </>
  );
}

function CustomerDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [accounts, setAccounts] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    Promise.all([api('/accounts'), api('/transactions')])
      .then(([a, t]) => { setAccounts(a); setRecent(t.slice(0, 6)); })
      .catch((e) => toast.error(e.message));
  }, []); // eslint-disable-line

  if (!accounts) return <Spinner />;
  const total = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} subtitle="Your accounts at a glance" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Wallet} label="Total Balance" value={inr(total)} color="emerald" />
        {accounts.map((a) => (
          <div key={a.account_id} className="card p-5">
            <div className="mb-2 flex items-center justify-between"><Badge value={a.account_type} /><Badge value={a.account_status} /></div>
            <p className="font-mono text-sm text-slate-500">{a.account_number}</p>
            <p className="text-2xl font-bold">{inr(a.balance)}</p>
            <p className="text-xs text-slate-500">{a.branch_name}</p>
          </div>
        ))}
      </div>
      <h2 className="mb-3 font-semibold">Recent Transactions</h2>
      <DataTable columns={txColumns.filter((c) => c.key !== 'customer_name')} rows={recent} />
    </>
  );
}

export default function Dashboard() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminDashboard /> : <CustomerDashboard />;
}
