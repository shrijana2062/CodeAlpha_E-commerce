const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET } = require('../middlewares/authMiddleware');

const authController = {
  register: async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide all fields' });
      }

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Email already registered' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const userId = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'user' // Default role
      });

      res.status(201).json({
        success: true,
        message: 'Registration successful! Please log in.',
        userId
      });
    } catch (err) {
      console.error('Registration error:', err);
      res.status(500).json({ success: false, message: 'Server error during registration' });
    }
  },

  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide email and password' });
      }

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      // Compare password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      // Create JWT
      const token = jwt.sign(
        { id: user.id, name: user.name, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ success: false, message: 'Server error during login' });
    }
  },

  getProfile: async (req, res) => {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      res.json({ success: true, user });
    } catch (err) {
      console.error('Profile fetch error:', err);
      res.status(500).json({ success: false, message: 'Server error fetching profile' });
    }
  },

  getAllUsers: async (req, res) => {
    try {
      const users = await User.findAll();
      res.json({ success: true, users });
    } catch (err) {
      console.error('Error fetching all users:', err);
      res.status(500).json({ success: false, message: 'Server error fetching customer list' });
    }
  },

  updateUserRole: async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || (role !== 'user' && role !== 'admin')) {
        return res.status(400).json({ success: false, message: 'Invalid role type. Must be "user" or "admin"' });
      }

      // Check if admin is trying to demote themselves
      if (req.user.id === parseInt(id)) {
        return res.status(400).json({ success: false, message: 'You cannot change your own administrative status.' });
      }

      const updated = await User.updateRole(id, role);
      if (updated === 0) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      res.json({ success: true, message: `User role successfully updated to "${role}"` });
    } catch (err) {
      console.error('Error updating user role:', err);
      res.status(500).json({ success: false, message: 'Server error updating user details' });
    }
  },

  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;

      if (req.user.id === parseInt(id)) {
        return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
      }

      const deleted = await User.delete(id);
      if (deleted === 0) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      res.json({ success: true, message: 'Customer account successfully removed' });
    } catch (err) {
      console.error('Error deleting user:', err);
      res.status(500).json({ success: false, message: 'Server error removing customer account' });
    }
  }
};

module.exports = authController;
