const db = require('../config/db');

const Product = {
  findAll: (search = '', category = '') => {
    return new Promise((resolve, reject) => {
      let query = 'SELECT * FROM products';
      let params = [];
      let conditions = [];
      
      if (search) {
        conditions.push('(name LIKE ? OR description LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
      }
      
      if (category && category !== 'All') {
        conditions.push('category = ?');
        params.push(category);
      }
      
      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }
      
      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  findById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  create: ({ name, price, description, image, stock = 10, category = 'Electronics' }) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO products (name, price, description, image, stock, category) VALUES (?, ?, ?, ?, ?, ?)',
        [name, price, description, image, stock, category],
        function (err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });
  },

  update: (id, { name, price, description, image, stock, category }) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE products SET name = ?, price = ?, description = ?, image = ?, stock = ?, category = ? WHERE id = ?',
        [name, price, description, image, stock, category, id],
        function (err) {
          if (err) reject(err);
          else resolve(this.changes);
        }
      );
    });
  },

  delete: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM products WHERE id = ?', [id], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }
};

module.exports = Product;
