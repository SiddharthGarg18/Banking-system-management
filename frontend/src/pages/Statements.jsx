import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { api, fmtDate, fmtDateTime, inr } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader, Spinner, isCredit } from '../components/UI.jsx';

export default function Statements() {
  const toast = useToast();
  const [accounts, setAccounts] = useState(null);
  const [form, setForm] = useState({ account_id: '', from: '', to: '' });
  const [stmt, setStmt] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('/accounts').then(setAccounts).catch((e) => toast.error(e.message)); }, []); // eslint-disable-line

  const generate = async (e) => {
    e.preventDefault();
    if (!form.account_id) return toast.error('Select an account');
    if (form.from && form.to && form.from > form.to) return toast.error('From date must be before To date');
    setBusy(true);
    try { setStmt(await api(`/accounts/${form.account_id}/statement`, { params: { from: form.from, to: form.to } })); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  if (!accounts) return <Spinner />;

  return (
    <>
      <div className="print:hidden">
        <PageHeader title="Account Statements" subtitle="Generate and print a statement for any date range" />
        <form onSubmit={generate} className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <select className="input" value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
            <option value="">Select account…</option>
            {accounts.map((a) => <option key={a.account_id} value={a.account_id}>{a.account_number} – {a.customer_name}</option>)}
          </select>
          <input className="input" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} title="From date" />
          <input className="input" type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} title="To date" />
          <button className="btn-primary" disabled={busy}>{busy ? 'Generating…' : 'Generate statement'}</button>
        </form>
      </div>

      {stmt && (
        <div className="card p-6">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold text-indigo-700">BankEase – Account Statement</h2>
              <p className="text-sm text-slate-500">Period: {stmt.from || 'Beginning'} to {stmt.to || 'Today'}</p>
            </div>
            <button className="btn-secondary print:hidden" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
          </div>
          <div className="mb-4 grid gap-2 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <p><span className="text-slate-500">Customer:</span> <b>{stmt.account.customer_name}</b></p>
            <p><span className="text-slate-500">Account No:</span> <b className="font-mono">{stmt.account.account_number}</b></p>
            <p><span className="text-slate-500">Type:</span> {stmt.account.account_type}</p>
            <p><span className="text-slate-500">Branch:</span> {stmt.account.branch_name} ({stmt.account.ifsc_code})</p>
            <p><span className="text-slate-500">Opened:</span> {fmtDate(stmt.account.opening_date)}</p>
            <p><span className="text-slate-500">Current balance:</span> <b>{inr(stmt.account.balance)}</b></p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead><tr><th className="th">Date</th><th className="th">Reference</th><th className="th">Description</th><th className="th text-right">Credit</th><th className="th text-right">Debit</th><th className="th text-right">Balance</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50 font-medium"><td className="td" colSpan={5}>Opening balance</td><td className="td text-right">{inr(stmt.opening_balance)}</td></tr>
                {stmt.transactions.length === 0 && <tr><td className="td text-center text-slate-500" colSpan={6}>No transactions in this period</td></tr>}
                {stmt.transactions.map((t) => (
                  <tr key={t.transaction_id}>
                    <td className="td">{fmtDateTime(t.transaction_date)}</td>
                    <td className="td font-mono text-xs">{t.reference_number}</td>
                    <td className="td">{t.description}</td>
                    <td className="td text-right text-emerald-600">{isCredit(t.transaction_type) ? inr(t.amount) : ''}</td>
                    <td className="td text-right text-rose-600">{!isCredit(t.transaction_type) ? inr(t.amount) : ''}</td>
                    <td className="td text-right">{inr(t.balance_after)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td className="td" colSpan={3}>Totals / Closing balance</td>
                  <td className="td text-right text-emerald-600">{inr(stmt.total_credits)}</td>
                  <td className="td text-right text-rose-600">{inr(stmt.total_debits)}</td>
                  <td className="td text-right">{inr(stmt.closing_balance)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
