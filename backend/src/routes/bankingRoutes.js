const router = require('express').Router();
const c = require('../controllers/bankingController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const acct = /^[0-9]{12}$/;
const amount = { required: true, type: 'number', min: 0.01, max: 10000000, maxDecimals: 2, label: 'Amount' };
const description = { maxLength: 255, label: 'Description' };

router.use(authenticate);
router.post('/deposit', authorize('ADMIN'), validate({
  account_number: { required: true, pattern: acct, message: 'Account number must be 12 digits' }, amount, description }), c.deposit);
router.post('/withdraw', authorize('ADMIN'), validate({
  account_number: { required: true, pattern: acct, message: 'Account number must be 12 digits' }, amount, description }), c.withdraw);
router.post('/transfer', validate({
  from_account: { required: true, pattern: acct, message: 'Sender account number must be 12 digits' },
  to_account: { required: true, pattern: acct, message: 'Receiver account number must be 12 digits' }, amount, description }), c.transfer);

module.exports = router;
