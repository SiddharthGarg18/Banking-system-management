const router = require('express').Router();
const c = require('../controllers/transactionController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, c.list); // admin = all, customer = own (filtered in controller)

module.exports = router;
