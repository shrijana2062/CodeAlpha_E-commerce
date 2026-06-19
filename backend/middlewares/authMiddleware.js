const jwt = require('jsonwebtoken');

const JWT_SECRET = 'eshop_jwt_secret_key_2026';

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ success: false, message: 'Access Denied: No Token Provided' });
  }

  const token = authHeader.split(' ')[1]; // Extract token from "Bearer <token>"
  if (!token) {
    return res.status(401).json({ success: false, message: 'Access Denied: Invalid Token Format' });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified; // Contains id, email, role, name
    next();
  } catch (err) {
    res.status(400).json({ success: false, message: 'Invalid or Expired Token' });
  }
};

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Forbidden: Admin access only' });
  }
  next();
};

module.exports = { verifyToken, adminOnly, JWT_SECRET };
