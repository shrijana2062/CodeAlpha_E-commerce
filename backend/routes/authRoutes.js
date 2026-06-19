const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken, adminOnly } = require('../middlewares/authMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/profile', verifyToken, authController.getProfile);

// Admin-only User management routes
router.get('/users', verifyToken, adminOnly, authController.getAllUsers);
router.put('/users/:id/role', verifyToken, adminOnly, authController.updateUserRole);
router.delete('/users/:id', verifyToken, adminOnly, authController.deleteUser);

module.exports = router;
