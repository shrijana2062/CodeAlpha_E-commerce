const Product = require('../models/Product');

const productController = {
  getAll: async (req, res) => {
    try {
      const search = req.query.q || '';
      const category = req.query.category || '';
      const products = await Product.findAll(search, category);
      res.json({ success: true, products });
    } catch (err) {
      console.error('Error fetching products:', err);
      res.status(500).json({ success: false, message: 'Server error fetching products' });
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      res.json({ success: true, product });
    } catch (err) {
      console.error('Error fetching product by ID:', err);
      res.status(500).json({ success: false, message: 'Server error fetching product details' });
    }
  },

  create: async (req, res) => {
    try {
      const { name, price, description, image, stock, category } = req.body;

      if (!name || price === undefined) {
        return res.status(400).json({ success: false, message: 'Name and price are required' });
      }

      const productId = await Product.create({
        name,
        price: parseFloat(price),
        description,
        image: image || '/assets/images/headphones.png', // Fallback
        stock: stock !== undefined ? parseInt(stock) : 10,
        category: category || 'Electronics'
      });

      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        productId
      });
    } catch (err) {
      console.error('Error creating product:', err);
      res.status(500).json({ success: false, message: 'Server error creating product' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, price, description, image, stock, category } = req.body;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      await Product.update(id, {
        name: name || product.name,
        price: price !== undefined ? parseFloat(price) : product.price,
        description: description !== undefined ? description : product.description,
        image: image || product.image,
        stock: stock !== undefined ? parseInt(stock) : product.stock,
        category: category || product.category
      });

      res.json({ success: true, message: 'Product updated successfully' });
    } catch (err) {
      console.error('Error updating product:', err);
      res.status(500).json({ success: false, message: 'Server error updating product' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      await Product.delete(id);
      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (err) {
      console.error('Error deleting product:', err);
      res.status(500).json({ success: false, message: 'Server error deleting product' });
    }
  }
};

module.exports = productController;
