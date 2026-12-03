import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { api, fmtDate, inr } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog, Modal } from '../components/Modal.jsx';
import { Badge, DataTable, PageHeader, Spinner } from '../components/UI.jsx';

const STATUSES = ['ACTIVE', 'INACTIVE', 'FROZEN', 'CLOSED'];

export default function Accounts() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [filters, setFilters] = useState({ q: '', type: '', status: '', branch_id: '' });
  const [branches, setBranches] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ customer_id: '', branch_id: '', account_type: 'SAVINGS', initial_deposit: '' });
  const [formError, setFormError] = useState('');
  const [statusChange, setStatusChange] = useState(null); // { account, status }
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setRows(await api('/accounts', { params: filters })); } catch (e) { toast.error(e.message); setRows([]); }
  }, [filters]); // eslint-disable-line

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => {
    api('/branches').then(setBranches).catch(() => {});
    if (isAdmin) api('/customers').then(setCustomers).catch(() => {});
  }, [isAdmin]);

  const create = async (e) => {
    e.preventDefault();
    const dep = form.initial_deposit === '' ? 0 : Number(form.initial_deposit);
    if (!form.customer_id) return setFormError('Select a customer');
    if (!form.branch_id) return setFormError('Select a branch');
    if (!Number.isFinite(dep) || dep < 0) return setFormError('Initial deposit must be zero or more');
    setBusy(true);
    try {
      const res = await api('/accounts', { method: 'POST', body: { ...form, initial_deposit: dep } });
      toast.success(`Account created: ${res.account_number}`);
      setShowCreate(false);
      load();
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  };

  const confirmStatus = async () => {
    setBusy(true);
    try {
      const res = await api(`/accounts/${statusChange.account.account_id}/status`, { method: 'PATCH', body: { status: statusChange.status } });
      toast.success(res.message);
      load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); setStatusChange(null); }
  };

  const columns = [
    { key: 'account_number', label: 'Account No.', render: (r) => <span className="font-mono">{r.account_number}</span> },
    { key: 'customer_name', label: 'Customer' },
    { key: 'account_type', label: 'Type', render: (r) => <Badge value={r.account_type} /> },
    { key: 'branch_name', label: 'Branch' },
    { key: 'balance', label: 'Balance', render: (r) => <span className="font-semibold">{inr(r.balance)}</span> },
    { key: 'opening_date', label: 'Opened', render: (r) => fmtDate(r.opening_date) },
    { key: 'account_status', label: 'Status', render: (r) => isAdmin ? (
      <select className="rounded-md border border-slate-300 px-2 py-1 text-xs" value={r.account_status}
        disabled={r.account_status === 'CLOSED'} onChange={(e) => setStatusChange({ account: r, status: e.target.value })}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>) : <Badge value={r.account_status} /> },
  ];

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <>
      <PageHeader title={isAdmin ? 'Account Management' : 'My Accounts'} subtitle="Savings and current accounts with live balances">
        {isAdmin && <button className="btn-primary" onClick={() => { setForm({ customer_id: '', branch_id: '', account_type: 'SAVINGS', initial_deposit: '' }); setFormError(''); setShowCreate(true); }}><Plus size={16} /> Create Account</button>}
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input className="input pl-9" placeholder="Account no. or customer" value={filters.q} onChange={set('q')} />
        </div>
        <select className="input" value={filters.type} onChange={set('type')}><option value="">All types</option><option>SAVINGS</option><option>CURRENT</option></select>
        <select className="input" value={filters.status} onChange={set('status')}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={filters.branch_id} onChange={set('branch_id')}><option value="">All branches</option>{branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}</select>
      </div>

      {rows === null ? <Spinner /> : <DataTable columns={columns} rows={rows} />}

      {showCreate && (
        <Modal title="Create Bank Account" onClose={() => setShowCreate(false)}>
          <form onSubmit={create} className="space-y-4" noValidate>
            <div><label className="label">Customer *</label>
              <select className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Select customer…</option>
                {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>#{c.customer_id} – {c.full_name}</option>)}
              </select></div>
            <div><label className="label">Branch *</label>
              <select className="input" value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
                <option value="">Select branch…</option>
                {branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}
              </select></div>
            <div><label className="label">Account type *</label>
              <select className="input" value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })}><option>SAVINGS</option><option>CURRENT</option></select></div>
            <div><label className="label">Initial deposit (₹)</label>
              <input className="input" type="number" min="0" step="0.01" value={form.initial_deposit} onChange={(e) => setForm({ ...form, initial_deposit: e.target.value })} /></div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
            </div>
          </form>
        </Modal>
      )}

      {statusChange && (
        <ConfirmDialog title="Change account status?" busy={busy} confirmText="Yes, change"
          danger={statusChange.status === 'CLOSED' || statusChange.status === 'FROZEN'}
          message={`Change status of account ${statusChange.account.account_number} from ${statusChange.account.account_status} to ${statusChange.status}?`}
          onConfirm={confirmStatus} onCancel={() => setStatusChange(null)} />
      )}
    </>
  );
}
