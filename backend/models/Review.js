const db = require('../config/db');

const Review = {
  create: ({ productId, userId, rating, comment }) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO reviews (product_id, user_id, rating, comment, created_at) VALUES (?, ?, ?, ?, datetime("now", "localtime"))',
        [productId, userId, rating, comment],
        function (err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });
  },

  findByProductId: (productId) => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT r.id, r.product_id, r.rating, r.comment, r.created_at, u.name as user_name
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.product_id = ?
        ORDER BY r.id DESC
      `;
      db.all(sql, [productId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  getAverageRating: (productId) => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT AVG(rating) as average, COUNT(id) as count
        FROM reviews
        WHERE product_id = ?
      `;
      db.get(sql, [productId], (err, row) => {
        if (err) reject(err);
        else {
          resolve({
            average: row.average ? parseFloat(row.average.toFixed(1)) : 0,
            count: row.count
          });
        }
      });
    });
  },

  findAll: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT r.id, r.rating, r.comment, r.created_at, 
               u.name as user_name, u.email as user_email,
               p.name as product_name
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        JOIN products p ON r.product_id = p.id
        ORDER BY r.id DESC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  delete: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM reviews WHERE id = ?', [id], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }
};

module.exports = Review;
