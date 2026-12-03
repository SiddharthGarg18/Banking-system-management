import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Landmark, ArrowLeftRight, Receipt, FileText, Building2, Briefcase, LogOut, Menu, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'CUSTOMER'] },
  { to: '/customers', label: 'Customers', icon: Users, roles: ['ADMIN'] },
  { to: '/accounts', label: 'Accounts', icon: Landmark, roles: ['ADMIN', 'CUSTOMER'] },
  { to: '/operations', label: 'Banking Operations', icon: ArrowLeftRight, roles: ['ADMIN', 'CUSTOMER'] },
  { to: '/transactions', label: 'Transactions', icon: Receipt, roles: ['ADMIN', 'CUSTOMER'] },
  { to: '/statements', label: 'Statements', icon: FileText, roles: ['ADMIN', 'CUSTOMER'] },
  { to: '/branches', label: 'Branches', icon: Building2, roles: ['ADMIN'] },
  { to: '/employees', label: 'Employees', icon: Briefcase, roles: ['ADMIN'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false); // mobile sidebar

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const links = NAV.filter((n) => n.roles.includes(user.role));

  return (
    <div className="flex min-h-screen">
      {/* Sidebar (hidden when printing a statement) */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-slate-900 text-slate-200 transition-transform print:hidden lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-5 text-lg font-bold text-white">
          <ShieldCheck className="text-indigo-400" /> BankEase
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <nav className="space-y-1 p-3">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 print:hidden">
          <button className="lg:hidden" onClick={() => setOpen(true)}><Menu /></button>
          <div className="ml-auto text-right">
            <p className="text-sm font-semibold leading-tight">{user.name}</p>
            <p className="text-xs text-slate-500">{user.role === 'ADMIN' ? 'Administrator' : 'Customer'}</p>
          </div>
          <button className="btn-secondary" onClick={handleLogout}><LogOut size={16} /> Logout</button>
        </header>
        <main className="flex-1 p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
