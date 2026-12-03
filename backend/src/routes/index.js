const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/customers', require('./customerRoutes'));
router.use('/accounts', require('./accountRoutes'));
router.use('/branches', require('./branchRoutes'));
router.use('/employees', require('./employeeRoutes'));
router.use('/transactions', require('./transactionRoutes'));
router.use('/banking', require('./bankingRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));

module.exports = router;
