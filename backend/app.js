const express = require('express');
const cors = require('cors');
const path = require('path');

// Initialize database
require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Redirect base path to the main page
app.get('/', (req, res) => {
  res.redirect('/pages/index.html');
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
