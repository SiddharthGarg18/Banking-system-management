import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api, fmtDateTime, inr } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, DataTable, PageHeader, Spinner, isCredit } from '../components/UI.jsx';

export default function Transactions() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ q: '', type: '', from: '', to: '' });

  const load = useCallback(async () => {
    try { setRows(await api('/transactions', { params: f })); } catch (e) { toast.error(e.message); setRows([]); }
  }, [f]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const columns = [
    { key: 'transaction_date', label: 'Date', render: (r) => fmtDateTime(r.transaction_date) },
    { key: 'reference_number', label: 'Reference', render: (r) => <span className="font-mono text-xs">{r.reference_number}</span> },
    { key: 'account_number', label: 'Account', render: (r) => <span className="font-mono">{r.account_number}</span> },
    ...(isAdmin ? [{ key: 'customer_name', label: 'Customer' }] : []),
    { key: 'transaction_type', label: 'Type', render: (r) => <Badge value={r.transaction_type} /> },
    { key: 'amount', label: 'Amount', render: (r) => <b className={isCredit(r.transaction_type) ? 'text-emerald-600' : 'text-rose-600'}>{isCredit(r.transaction_type) ? '+' : '-'}{inr(r.amount)}</b> },
    { key: 'balance_after', label: 'Balance After', render: (r) => inr(r.balance_after) },
    { key: 'related_account_number', label: 'Other Account', render: (r) => r.related_account_number || '—' },
    { key: 'description', label: 'Description' },
  ];

  return (
    <>
      <PageHeader title="Transaction History" subtitle={isAdmin ? 'All transactions in the bank' : 'Transactions on your accounts'} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input className="input pl-9" placeholder="Reference, account or name" value={f.q} onChange={set('q')} />
        </div>
        <select className="input" value={f.type} onChange={set('type')}>
          <option value="">All types</option><option>DEPOSIT</option><option>WITHDRAWAL</option><option>TRANSFER_IN</option><option>TRANSFER_OUT</option>
        </select>
        <input className="input" type="date" value={f.from} onChange={set('from')} title="From date" />
        <input className="input" type="date" value={f.to} onChange={set('to')} title="To date" />
      </div>
      {rows === null ? <Spinner /> : <DataTable columns={columns} rows={rows} />}
    </>
  );
}
