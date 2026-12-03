const router = require('express').Router();
const c = require('../controllers/customerController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const rules = {
  full_name: { required: true, label: 'Full name', pattern: /^[A-Za-z .'-]{2,100}$/, message: 'Full name must contain letters only (2-100 characters)' },
  email: { required: true, label: 'Email', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
  phone: { required: true, label: 'Phone', pattern: /^[0-9]{10}$/, message: 'Phone must be exactly 10 digits' },
  address: { required: true, label: 'Address', maxLength: 255 },
  date_of_birth: { required: true, label: 'Date of birth', pattern: /^\d{4}-\d{2}-\d{2}$/, message: 'Date of birth must be YYYY-MM-DD' },
};

router.use(authenticate);
router.get('/', authorize('ADMIN'), c.list);
router.get('/:id', c.getOne); // admin or the customer himself (checked in controller)
router.post('/', authorize('ADMIN'), validate({
  ...rules,
  username: { pattern: /^[A-Za-z0-9_.]{4,50}$/, message: 'Username must be 4-50 letters, digits, _ or .' },
  password: { pattern: /^.{8,100}$/, message: 'Password must be at least 8 characters' },
}), c.create);
router.put('/:id', authorize('ADMIN'), validate(rules), c.update);
router.delete('/:id', authorize('ADMIN'), c.remove);

module.exports = router;
