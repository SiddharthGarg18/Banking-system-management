import ResourcePage from '../components/ResourcePage.jsx';
import { fmtDate } from '../api.js';

const emailRule = { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternMessage: 'Enter a valid email address' };

// ------------------------------- CUSTOMERS ---------------------------------
export function Customers() {
  return (
    <ResourcePage
      title="Customer Management" subtitle="Add, view, update and delete customers" singular="Customer"
      endpoint="/customers" idKey="customer_id" serverSearch searchPlaceholder="Search by name or customer ID"
      columns={[
        { key: 'customer_id', label: 'ID' },
        { key: 'full_name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'date_of_birth', label: 'Date of Birth', render: (r) => fmtDate(r.date_of_birth) },
        { key: 'account_count', label: 'Accounts' },
        { key: 'registration_date', label: 'Registered', render: (r) => fmtDate(r.registration_date) },
      ]}
      fields={[
        { name: 'full_name', label: 'Full name', required: true, pattern: /^[A-Za-z .'-]{2,100}$/, patternMessage: 'Letters only (2-100 characters)' },
        { name: 'email', label: 'Email', type: 'email', required: true, ...emailRule },
        { name: 'phone', label: 'Phone', required: true, pattern: /^[0-9]{10}$/, patternMessage: 'Phone must be exactly 10 digits' },
        { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true },
        { name: 'address', label: 'Address', type: 'textarea', required: true },
        { name: 'username', label: 'Login username (optional)', createOnly: true, pattern: /^[A-Za-z0-9_.]{4,50}$/, patternMessage: '4-50 letters, digits, _ or .' },
        { name: 'password', label: 'Login password (optional)', type: 'password', createOnly: true, pattern: /^.{8,100}$/, patternMessage: 'At least 8 characters' },
      ]}
      validateForm={(f, mode) => {
        const e = {};
        if (f.date_of_birth) {
          const age = (Date.now() - new Date(f.date_of_birth)) / (365.25 * 24 * 3600 * 1000);
          if (age < 18) e.date_of_birth = 'Customer must be at least 18 years old';
        }
        if (mode === 'add' && !!f.username !== !!f.password) e.password = 'Enter both username and password, or leave both empty';
        return e;
      }}
    />
  );
}

// -------------------------------- BRANCHES ---------------------------------
export function Branches() {
  return (
    <ResourcePage
      title="Branch Management" subtitle="Manage bank branches" singular="Branch"
      endpoint="/branches" idKey="branch_id" searchPlaceholder="Search branches"
      columns={[
        { key: 'branch_id', label: 'ID' },
        { key: 'branch_name', label: 'Branch Name' },
        { key: 'branch_address', label: 'Address' },
        { key: 'ifsc_code', label: 'IFSC Code' },
      ]}
      fields={[
        { name: 'branch_name', label: 'Branch name', required: true },
        { name: 'ifsc_code', label: 'IFSC code', required: true, placeholder: 'BEAS0000105', pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/, patternMessage: 'Format: 4 capital letters, 0, then 6 letters/digits' },
        { name: 'branch_address', label: 'Branch address', type: 'textarea', required: true },
      ]}
    />
  );
}

// -------------------------------- EMPLOYEES --------------------------------
export function Employees() {
  return (
    <ResourcePage
      title="Employee Management" subtitle="Manage bank staff" singular="Employee"
      endpoint="/employees" idKey="employee_id" searchPlaceholder="Search employees"
      columns={[
        { key: 'employee_id', label: 'ID' },
        { key: 'employee_name', label: 'Name' },
        { key: 'designation', label: 'Designation' },
        { key: 'branch_name', label: 'Branch' },
        { key: 'email', label: 'Email' },
        { key: 'manager_name', label: 'Manager', render: (r) => r.manager_name || '—' },
      ]}
      fields={[
        { name: 'employee_name', label: 'Employee name', required: true },
        { name: 'designation', label: 'Designation', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true, ...emailRule },
        { name: 'branch_id', label: 'Branch', required: true, optionsFrom: { endpoint: '/branches', value: 'branch_id', label: 'branch_name' } },
        { name: 'manager_id', label: 'Manager', optionsFrom: { endpoint: '/employees', value: 'employee_id', label: 'employee_name' } },
      ]}
    />
  );
}
