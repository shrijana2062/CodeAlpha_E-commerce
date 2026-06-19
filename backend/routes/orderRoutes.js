const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { verifyToken, adminOnly } = require('../middlewares/authMiddleware');

router.post('/create', verifyToken, orderController.create);
router.get('/', verifyToken, orderController.getUserOrders);

// Admin-only endpoints for reviewing and managing order status
router.get('/all', verifyToken, adminOnly, orderController.getAllOrders);
router.put('/:id/status', verifyToken, adminOnly, orderController.updateStatus);

module.exports = router;
