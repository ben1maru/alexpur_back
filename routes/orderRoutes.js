const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/orderController');
const { authenticateToken } = require('../middleware/authMiddleware');
router.post('/', OrderController.createOrder);

router.get('/', authenticateToken, OrderController.getAllOrders);
router.patch('/:id/status', authenticateToken, OrderController.updateOrderStatus);
module.exports = router;