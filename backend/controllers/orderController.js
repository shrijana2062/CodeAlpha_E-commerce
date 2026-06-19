const Order = require('../models/Order');

const orderController = {
  create: async (req, res) => {
    try {
      const { items, total } = req.body;
      const userId = req.user.id;

      if (!items || items.length === 0) {
        return res.status(400).json({ success: false, message: 'Your cart is empty' });
      }

      if (total === undefined || total <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid order total' });
      }

      const orderId = await Order.create(userId, parseFloat(total), items);
      res.status(201).json({
        success: true,
        message: 'Order placed successfully!',
        orderId
      });
    } catch (err) {
      console.error('Order creation error:', err);
      res.status(500).json({ success: false, message: err.message || 'Server error placing order' });
    }
  },

  getUserOrders: async (req, res) => {
    try {
      const userId = req.user.id;
      const orders = await Order.findByUserId(userId);
      res.json({ success: true, orders });
    } catch (err) {
      console.error('Error fetching user orders:', err);
      res.status(500).json({ success: false, message: 'Server error fetching your orders' });
    }
  },

  getAllOrders: async (req, res) => {
    try {
      const orders = await Order.findAll();
      res.json({ success: true, orders });
    } catch (err) {
      console.error('Error fetching all orders:', err);
      res.status(500).json({ success: false, message: 'Server error fetching store orders' });
    }
  },

  updateStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({ success: false, message: 'Status is required' });
      }

      const updated = await Order.updateStatus(id, status);
      if (updated === 0) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }

      res.json({ success: true, message: `Order status updated to "${status}" successfully` });
    } catch (err) {
      console.error('Error updating order status:', err);
      res.status(500).json({ success: false, message: 'Server error updating order status' });
    }
  }
};

module.exports = orderController;
