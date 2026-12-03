import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { api, inr } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import { PageHeader, Spinner } from '../components/UI.jsx';

const TABS = [
  { id: 'deposit', label: 'Deposit', icon: ArrowDownToLine, adminOnly: true },
  { id: 'withdraw', label: 'Withdraw', icon: ArrowUpFromLine, adminOnly: true },
  { id: 'transfer', label: 'Fund Transfer', icon: ArrowLeftRight },
];

export default function Operations() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const tabs = TABS.filter((t) => isAdmin || !t.adminOnly);
  const [tab, setTab] = useState(tabs[0].id);
  const [accounts, setAccounts] = useState(null);
  const [form, setForm] = useState({ account: '', to: '', amount: '', description: '' });
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const loadAccounts = () => api('/accounts', { params: { status: 'ACTIVE' } }).then(setAccounts).catch((e) => toast.error(e.message));
  useEffect(() => { loadAccounts(); }, []); // eslint-disable-line

  const switchTab = (id) => { setTab(id); setError(''); setResult(null); setForm({ account: '', to: '', amount: '', description: '' }); };
  const selected = accounts?.find((a) => a.account_number === form.account);

  // Client-side validation (the server and database validate again)
  const validate = () => {
    const amount = Number(form.amount);
    if (!form.account) return 'Select an account';
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than zero';
    if (Math.round(amount * 100) / 100 !== amount) return 'Amount can have at most 2 decimal places';
    if (tab === 'withdraw' && selected && amount > selected.balance) return 'Insufficient balance in this account';
    if (tab === 'transfer') {
      if (!/^[0-9]{12}$/.test(form.to)) return 'Receiver account number must be 12 digits';
      if (form.to === form.account) return 'Sender and receiver accounts must be different';
      if (selected && amount > selected.balance) return 'Insufficient balance in sender account';
    }
    return '';
  };

  const ask = (e) => {
    e.preventDefault();
    const msg = validate();
    setError(msg);
    if (!msg) setConfirm(true);
  };

  const submit = async () => {
    setBusy(true);
    try {
      const body = tab === 'transfer'
        ? { from_account: form.account, to_account: form.to, amount: Number(form.amount), description: form.description }
        : { account_number: form.account, amount: Number(form.amount), description: form.description };
      const res = await api(`/banking/${tab}`, { method: 'POST', body });
      toast.success(res.message);
      setResult(res);
      setForm({ ...form, amount: '', description: '', to: '' });
      loadAccounts();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); setConfirm(false); }
  };

  const summary = `${tab === 'transfer' ? `Transfer ${inr(form.amount)} from ${form.account} to ${form.to}` : `${tab === 'deposit' ? 'Deposit' : 'Withdraw'} ${inr(form.amount)} ${tab === 'deposit' ? 'into' : 'from'} account ${form.account}`}?`;

  return (
    <>
      <PageHeader title="Banking Operations" subtitle="Every operation runs as a safe SQL transaction (COMMIT / ROLLBACK)" />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => switchTab(id)} className={tab === id ? 'btn-primary' : 'btn-secondary'}><Icon size={16} /> {label}</button>
        ))}
      </div>

      {accounts === null ? <Spinner /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={ask} className="card space-y-4 p-6" noValidate>
            <div>
              <label className="label">{tab === 'transfer' ? 'From account *' : 'Account *'}</label>
              <select className="input" value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })}>
                <option value="">Select account…</option>
                {accounts.map((a) => <option key={a.account_id} value={a.account_number}>{a.account_number} – {a.customer_name} ({inr(a.balance)})</option>)}
              </select>
              {selected && <p className="mt-1 text-xs text-slate-500">Available balance: <b>{inr(selected.balance)}</b></p>}
            </div>
            {tab === 'transfer' && (
              <div>
                <label className="label">To account number *</label>
                <input className="input font-mono" maxLength={12} inputMode="numeric" placeholder="12-digit account number" list="acct-list"
                  value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value.replace(/\D/g, '') })} />
                {isAdmin && <datalist id="acct-list">{accounts.map((a) => <option key={a.account_id} value={a.account_number}>{a.customer_name}</option>)}</datalist>}
              </div>
            )}
            <div>
              <label className="label">Amount (₹) *</label>
              <input className="input" type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <label className="label">Description</label>
              <input className="input" maxLength={255} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button className="btn-primary w-full">{tabs.find((t) => t.id === tab).label}</button>
          </form>

          <div className="card p-6">
            <h2 className="mb-2 font-semibold">How it works</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li>The amount is validated, then the account row is locked.</li>
              <li>The balance is changed and a ledger row is written.</li>
              <li>Everything is saved together with COMMIT, or fully undone with ROLLBACK if anything fails.</li>
              <li>Balances can never become negative.</li>
            </ul>
            {result && (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <p className="mb-1 flex items-center gap-2 font-semibold"><CheckCircle2 size={18} /> {result.message}</p>
                <p>Reference: <span className="font-mono">{result.reference_number}</span></p>
                <p>New balance: <b>{inr(result.balance_after)}</b></p>
              </div>
            )}
          </div>
        </div>
      )}

      {confirm && <ConfirmDialog title="Please confirm" message={summary} confirmText="Confirm" busy={busy} onConfirm={submit} onCancel={() => setConfirm(false)} />}
    </>
  );
}
