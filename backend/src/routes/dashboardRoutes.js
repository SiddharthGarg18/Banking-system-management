const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/stats', authenticate, authorize('ADMIN'), c.stats);

module.exports = router;
