const router = require('express').Router();
const crud = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const branch = crud({
  table: 'branches', pk: 'branch_id', label: 'Branch',
  fields: ['branch_name', 'branch_address', 'ifsc_code'],
  listSql: 'SELECT branch_id, branch_name, branch_address, ifsc_code FROM branches ORDER BY branch_id',
});

const rules = {
  branch_name: { required: true, label: 'Branch name', maxLength: 100 },
  branch_address: { required: true, label: 'Branch address', maxLength: 255 },
  ifsc_code: { required: true, label: 'IFSC code', pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/, message: 'IFSC must look like BEAS0000101 (4 capital letters, 0, 6 letters/digits)' },
};

router.use(authenticate);
router.get('/', branch.list);                       // any logged-in user (needed by forms)
router.post('/', authorize('ADMIN'), validate(rules), branch.create);
router.put('/:id', authorize('ADMIN'), validate(rules), branch.update);
router.delete('/:id', authorize('ADMIN'), branch.remove);

module.exports = router;
