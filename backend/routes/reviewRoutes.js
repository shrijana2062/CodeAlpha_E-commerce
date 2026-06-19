const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { verifyToken, adminOnly } = require('../middlewares/authMiddleware');

// Customer review paths
router.post('/', verifyToken, reviewController.create);
router.get('/product/:productId', reviewController.getProductReviews);

// Admin moderation paths
router.get('/all', verifyToken, adminOnly, reviewController.getAllReviews);
router.delete('/:id', verifyToken, adminOnly, reviewController.deleteReview);

module.exports = router;
