import { Loader2 } from 'lucide-react';

export const Spinner = () => (
  <div className="flex justify-center py-12 text-indigo-600"><Loader2 className="animate-spin" size={28} /></div>
);

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, color = 'indigo' }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600', emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600', amber: 'bg-amber-50 text-amber-600', sky: 'bg-sky-50 text-sky-600',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`rounded-xl p-3 ${colors[color]}`}><Icon size={22} /></div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="truncate text-xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

// Generic data table. columns = [{ key, label, render?(row) }]
export function DataTable({ columns, rows, empty = 'No records found' }) {
  return (
    <div className="card overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200">
        <thead><tr>{columns.map((c) => <th key={c.key} className="th">{c.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 && <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">{empty}</td></tr>}
          {rows.map((row, i) => (
            <tr key={row.id ?? row.transaction_id ?? row.account_id ?? row.customer_id ?? row.branch_id ?? row.employee_id ?? i} className="hover:bg-slate-50">
              {columns.map((c) => <td key={c.key} className="td">{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const BADGES = {
  ACTIVE: 'bg-emerald-100 text-emerald-700', INACTIVE: 'bg-slate-200 text-slate-700',
  FROZEN: 'bg-sky-100 text-sky-700', CLOSED: 'bg-red-100 text-red-700',
  DEPOSIT: 'bg-emerald-100 text-emerald-700', TRANSFER_IN: 'bg-emerald-100 text-emerald-700',
  WITHDRAWAL: 'bg-rose-100 text-rose-700', TRANSFER_OUT: 'bg-amber-100 text-amber-700',
  SAVINGS: 'bg-indigo-100 text-indigo-700', CURRENT: 'bg-violet-100 text-violet-700',
};
export const Badge = ({ value }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGES[value] || 'bg-slate-100 text-slate-700'}`}>{String(value).replace('_', ' ')}</span>
);

export const isCredit = (type) => type === 'DEPOSIT' || type === 'TRANSFER_IN';
