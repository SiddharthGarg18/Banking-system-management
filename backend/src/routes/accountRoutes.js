const router = require('express').Router();
const c = require('../controllers/accountController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', c.list);
router.get('/:id', c.getOne);
router.get('/:id/statement', c.statement);
router.post('/', authorize('ADMIN'), validate({
  customer_id: { required: true, type: 'int', min: 1, label: 'Customer' },
  branch_id: { required: true, type: 'int', min: 1, label: 'Branch' },
  account_type: { required: true, oneOf: ['SAVINGS', 'CURRENT'], label: 'Account type' },
  initial_deposit: { type: 'number', min: 0, max: 10000000, maxDecimals: 2, label: 'Initial deposit' },
}), c.create);
router.patch('/:id/status', authorize('ADMIN'), validate({
  status: { required: true, oneOf: ['ACTIVE', 'INACTIVE', 'FROZEN', 'CLOSED'], label: 'Status' },
}), c.updateStatus);

module.exports = router;
