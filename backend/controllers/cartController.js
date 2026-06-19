const Product = require('../models/Product');

const cartController = {
  validateCart: async (req, res) => {
    try {
      const { items } = req.body;
      if (!items || !Array.isArray(items)) {
        return res.status(400).json({ success: false, message: 'Invalid cart items format' });
      }

      const validatedItems = [];
      let subtotal = 0;

      for (const item of items) {
        const product = await Product.findById(item.product_id);
        if (!product) {
          return res.status(404).json({ success: false, message: `Product ID ${item.product_id} not found` });
        }

        const isAvailable = product.stock >= item.quantity;
        const lineTotal = product.price * item.quantity;
        subtotal += lineTotal;

        validatedItems.push({
          product_id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: item.quantity,
          stock: product.stock,
          isAvailable,
          lineTotal
        });
      }

      res.json({
        success: true,
        items: validatedItems,
        subtotal: parseFloat(subtotal.toFixed(2)),
        tax: parseFloat((subtotal * 0.08).toFixed(2)), // 8% sales tax mock
        total: parseFloat((subtotal * 1.08).toFixed(2))
      });
    } catch (err) {
      console.error('Cart validation error:', err);
      res.status(500).json({ success: false, message: 'Server error validating cart' });
    }
  }
};

module.exports = cartController;
