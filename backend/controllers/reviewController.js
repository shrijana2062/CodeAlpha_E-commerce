const Review = require('../models/Review');

const reviewController = {
  create: async (req, res) => {
    try {
      const { product_id, rating, comment } = req.body;
      const userId = req.user.id;

      if (!product_id || !rating) {
        return res.status(400).json({ success: false, message: 'Product ID and Rating (1-5) are required' });
      }

      const ratingVal = parseInt(rating);
      if (ratingVal < 1 || ratingVal > 5) {
        return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5 stars' });
      }

      const reviewId = await Review.create({
        productId: product_id,
        userId,
        rating: ratingVal,
        comment: comment || ''
      });

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully!',
        reviewId
      });
    } catch (err) {
      console.error('Error creating review:', err);
      res.status(500).json({ success: false, message: 'Server error saving review' });
    }
  },

  getProductReviews: async (req, res) => {
    try {
      const { productId } = req.params;
      const reviews = await Review.findByProductId(productId);
      const ratingStats = await Review.getAverageRating(productId);

      res.json({
        success: true,
        reviews,
        ratingStats
      });
    } catch (err) {
      console.error('Error fetching reviews:', err);
      res.status(500).json({ success: false, message: 'Server error loading reviews' });
    }
  },

  getAllReviews: async (req, res) => {
    try {
      const reviews = await Review.findAll();
      res.json({ success: true, reviews });
    } catch (err) {
      console.error('Error fetching all reviews:', err);
      res.status(500).json({ success: false, message: 'Server error loading reviews overview' });
    }
  },

  deleteReview: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await Review.delete(id);
      
      if (deleted === 0) {
        return res.status(404).json({ success: false, message: 'Review not found' });
      }

      res.json({ success: true, message: 'Review deleted (moderated) successfully' });
    } catch (err) {
      console.error('Error deleting review:', err);
      res.status(500).json({ success: false, message: 'Server error deleting review' });
    }
  }
};

module.exports = reviewController;
