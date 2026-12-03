// Reusable CRUD page: search + table + add/edit modal + details modal + delete confirmation.
// Used for Customers, Branches and Employees (each passes its own config).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog, Modal } from './Modal.jsx';
import { DataTable, PageHeader, Spinner } from './UI.jsx';

const pretty = (k) => k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function ResourcePage({ title, subtitle, endpoint, idKey, singular, columns, fields, serverSearch, searchPlaceholder, validateForm }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);       // { mode: 'add' | 'edit', row? }
  const [details, setDetails] = useState(null);   // row shown in the details modal
  const [toDelete, setToDelete] = useState(null); // row waiting for delete confirmation
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState({});     // dropdown data for select fields

  // Only server-side search re-queries the API on every keystroke; other pages filter in the browser
  const serverQuery = serverSearch ? search : '';
  const load = useCallback(async () => {
    try { setRows(await api(endpoint, { params: serverSearch ? { search: serverQuery } : undefined })); }
    catch (e) { toast.error(e.message); setRows([]); }
  }, [endpoint, serverSearch, serverQuery]); // eslint-disable-line

  useEffect(() => { const t = setTimeout(load, serverSearch ? 300 : 0); return () => clearTimeout(t); }, [load, serverSearch]);

  // Load dropdown options (e.g. list of branches) once
  useEffect(() => {
    fields.filter((f) => f.optionsFrom).forEach(async (f) => {
      try {
        const list = await api(f.optionsFrom.endpoint);
        setOptions((o) => ({ ...o, [f.name]: list.map((x) => ({ value: x[f.optionsFrom.value], label: x[f.optionsFrom.label] })) }));
      } catch { /* ignore */ }
    });
  }, []); // eslint-disable-line

  const visibleRows = useMemo(() => {
    if (!rows) return [];
    if (serverSearch || !search.trim()) return rows;
    return rows.filter((r) => Object.values(r).join(' ').toLowerCase().includes(search.toLowerCase()));
  }, [rows, search, serverSearch]);

  const openAdd = () => {
    setForm(Object.fromEntries(fields.map((f) => [f.name, ''])));
    setErrors({});
    setModal({ mode: 'add' });
  };
  const openEdit = (row) => {
    setForm(Object.fromEntries(fields.filter((f) => !f.createOnly).map((f) => [f.name, f.type === 'date' ? String(row[f.name] || '').slice(0, 10) : row[f.name] ?? ''])));
    setErrors({});
    setModal({ mode: 'edit', row });
  };

  const validate = () => {
    const e = {};
    fields.forEach((f) => {
      if (modal.mode === 'edit' && f.createOnly) return;
      const v = String(form[f.name] ?? '').trim();
      if (!v && f.required) e[f.name] = `${f.label} is required`;
      else if (v && f.pattern && !f.pattern.test(v)) e[f.name] = f.patternMessage || `${f.label} is invalid`;
    });
    if (validateForm) Object.assign(e, validateForm(form, modal.mode));
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const payload = { ...form };
      const isEdit = modal.mode === 'edit';
      const res = await api(isEdit ? `${endpoint}/${modal.row[idKey]}` : endpoint, { method: isEdit ? 'PUT' : 'POST', body: payload });
      toast.success(res.message);
      setModal(null);
      load();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await api(`${endpoint}/${toDelete[idKey]}`, { method: 'DELETE' });
      toast.success(res.message);
      setToDelete(null);
      load();
    } catch (e) { toast.error(e.message); setToDelete(null); } finally { setBusy(false); }
  };

  const tableColumns = [
    ...columns,
    { key: '_actions', label: 'Actions', render: (r) => (
      <div className="flex gap-1">
        <button title="View" className="rounded p-1.5 text-slate-500 hover:bg-slate-100" onClick={() => setDetails(r)}><Eye size={16} /></button>
        <button title="Edit" className="rounded p-1.5 text-indigo-600 hover:bg-indigo-50" onClick={() => openEdit(r)}><Pencil size={16} /></button>
        <button title="Delete" className="rounded p-1.5 text-red-600 hover:bg-red-50" onClick={() => setToDelete(r)}><Trash2 size={16} /></button>
      </div>) },
  ];

  const renderField = (f) => {
    if (modal.mode === 'edit' && f.createOnly) return null;
    const common = { className: 'input', value: form[f.name] ?? '', onChange: (e) => setForm({ ...form, [f.name]: e.target.value }), placeholder: f.placeholder };
    return (
      <div key={f.name} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
        <label className="label">{f.label}{f.required && <span className="text-red-500"> *</span>}</label>
        {f.type === 'textarea' ? <textarea rows={2} {...common} />
          : f.optionsFrom ? (
            <select {...common}>
              <option value="">{f.required ? 'Select…' : '— None —'}</option>
              {(options[f.name] || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>)
          : <input type={f.type || 'text'} {...common} />}
        {errors[f.name] && <p className="mt-1 text-xs text-red-600">{errors[f.name]}</p>}
      </div>
    );
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input className="input pl-9" placeholder={searchPlaceholder || 'Search…'} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={openAdd}><Plus size={16} /> Add {singular}</button>
      </PageHeader>

      {rows === null ? <Spinner /> : <DataTable columns={tableColumns} rows={visibleRows} />}

      {modal && (
        <Modal wide title={`${modal.mode === 'add' ? 'Add' : 'Edit'} ${singular}`} onClose={() => setModal(null)}>
          <form onSubmit={save} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">{fields.map(renderField)}</div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {details && (
        <Modal title={`${singular} details`} onClose={() => setDetails(null)}>
          <dl className="divide-y divide-slate-100 text-sm">
            {Object.entries(details).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{pretty(k)}</dt><dd className="text-right font-medium">{v === null || v === '' ? '—' : String(v)}</dd></div>
            ))}
          </dl>
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog danger title={`Delete ${singular}?`} confirmText="Delete" busy={busy}
          message={`Are you sure you want to delete this ${singular.toLowerCase()}? This action cannot be undone.`}
          onConfirm={remove} onCancel={() => setToDelete(null)} />
      )}
    </>
  );
}
