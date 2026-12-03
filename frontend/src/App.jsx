import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/UI.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Accounts from './pages/Accounts.jsx';
import Operations from './pages/Operations.jsx';
import Transactions from './pages/Transactions.jsx';
import Statements from './pages/Statements.jsx';
import { Customers, Branches, Employees } from './pages/ResourcePages.jsx';

// Protected route: must be logged in (and have the right role, if one is given)
function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/customers" element={<Protected role="ADMIN"><Customers /></Protected>} />
        <Route path="/accounts" element={<Accounts />} />
        <Route path="/operations" element={<Operations />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/statements" element={<Statements />} />
        <Route path="/branches" element={<Protected role="ADMIN"><Branches /></Protected>} />
        <Route path="/employees" element={<Protected role="ADMIN"><Employees /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
