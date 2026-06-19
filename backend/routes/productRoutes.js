const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { verifyToken, adminOnly } = require('../middlewares/authMiddleware');

router.get('/', productController.getAll);
router.get('/:id', productController.getById);

// Admin-only endpoints for managing products
router.post('/', verifyToken, adminOnly, productController.create);
router.put('/:id', verifyToken, adminOnly, productController.update);
router.delete('/:id', verifyToken, adminOnly, productController.delete);

module.exports = router;
