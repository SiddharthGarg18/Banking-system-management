const router = require('express').Router();
const c = require('../controllers/authController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

router.post('/login', validate({
  username: { required: true, maxLength: 50 },
  password: { required: true, maxLength: 100 },
  role: { oneOf: ['ADMIN', 'CUSTOMER'] },
}), c.login);
router.post('/logout', authenticate, c.logout);
router.get('/me', authenticate, c.me);

module.exports = router;
