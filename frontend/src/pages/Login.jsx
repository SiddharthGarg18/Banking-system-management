import { useState } from 'react';
import { ShieldCheck, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const [role, setRole] = useState('ADMIN'); // Admin login / Customer login
  const [form, setForm] = useState({ username: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) return toast.error('Enter username and password');
    setBusy(true);
    try {
      await login(form.username.trim(), form.password, role);
      toast.success('Welcome to BankEase');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const demo = role === 'ADMIN' ? 'admin / Admin@123' : 'aarav / Customer@123';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white"><ShieldCheck size={30} /></div>
          <h1 className="text-2xl font-bold">BankEase</h1>
          <p className="text-sm text-slate-500">Bank Management System</p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
          {[['ADMIN', 'Admin Login', Shield], ['CUSTOMER', 'Customer Login', User]].map(([r, label, Icon]) => (
            <button key={r} type="button" onClick={() => setRole(r)}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${role === r ? 'bg-white text-indigo-700 shadow' : 'text-slate-500'}`}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Username</label>
            <input className="input" autoFocus value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">Demo login: <span className="font-mono">{demo}</span></p>
      </div>
    </div>
  );
}
