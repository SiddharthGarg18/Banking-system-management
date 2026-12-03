const router = require('express').Router();
const crud = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const employee = crud({
  table: 'employees', pk: 'employee_id', label: 'Employee',
  fields: ['employee_name', 'branch_id', 'designation', 'email', 'manager_id'],
  listSql: `SELECT e.employee_id, e.employee_name, e.branch_id, b.branch_name, e.designation, e.email,
                   e.manager_id, m.employee_name AS manager_name
              FROM employees e
              JOIN branches b ON b.branch_id = e.branch_id
              LEFT JOIN employees m ON m.employee_id = e.manager_id   -- self join
             ORDER BY e.employee_id`,
});

const rules = {
  employee_name: { required: true, label: 'Employee name', maxLength: 100 },
  branch_id: { required: true, type: 'int', min: 1, label: 'Branch' },
  designation: { required: true, label: 'Designation', maxLength: 60 },
  email: { required: true, label: 'Email', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
  manager_id: { type: 'int', min: 1, label: 'Manager' },
};

router.use(authenticate, authorize('ADMIN'));
router.get('/', employee.list);
router.post('/', validate(rules), employee.create);
router.put('/:id', validate(rules), employee.update);
router.delete('/:id', employee.remove);

module.exports = router;
