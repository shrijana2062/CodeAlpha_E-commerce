const db = require('../config/db');

const Order = {
  create: (userId, total, items) => {
    return new Promise((resolve, reject) => {
      // Begin transaction
      db.serialize(() => {
        db.run('BEGIN TRANSACTION');

        db.run(
          "INSERT INTO orders (user_id, total, status, created_at) VALUES (?, ?, 'Pending', datetime('now', 'localtime'))",
          [userId, total],
          function (err) {
            if (err) {
              db.run('ROLLBACK');
              return reject(err);
            }

            const orderId = this.lastID;

            // Prepare statements for bulk insert and stock reduction
            const itemStmt = db.prepare("INSERT INTO order_items (order_id, product_id, quantity) VALUES (?, ?, ?)");
            const stockStmt = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");

            let hasError = false;
            let itemsProcessed = 0;

            if (!items || items.length === 0) {
              db.run('ROLLBACK');
              return reject(new Error('Order must contain at least one item.'));
            }

            items.forEach((item) => {
              if (hasError) return;

              // Check if stock is sufficient
              db.get("SELECT stock, name FROM products WHERE id = ?", [item.product_id], (checkErr, prod) => {
                if (checkErr || !prod || prod.stock < item.quantity) {
                  hasError = true;
                  db.run('ROLLBACK');
                  return reject(checkErr || new Error(`Insufficient stock for product: ${prod ? prod.name : 'Unknown'}`));
                }

                // Insert order item
                itemStmt.run(orderId, item.product_id, item.quantity, (stmtErr) => {
                  if (stmtErr) {
                    hasError = true;
                    db.run('ROLLBACK');
                    return reject(stmtErr);
                  }

                  // Update stock
                  stockStmt.run(item.quantity, item.product_id, item.quantity, (stockErr) => {
                    if (stockErr) {
                      hasError = true;
                      db.run('ROLLBACK');
                      return reject(stockErr);
                    }

                    itemsProcessed++;
                    if (itemsProcessed === items.length && !hasError) {
                      itemStmt.finalize();
                      stockStmt.finalize();
                      db.run('COMMIT', (commitErr) => {
                        if (commitErr) {
                          db.run('ROLLBACK');
                          reject(commitErr);
                        } else {
                          resolve(orderId);
                        }
                      });
                    }
                  });
                });
              });
            });
          }
        );
      });
    });
  },

  findByUserId: (userId) => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          o.id as order_id, o.total, o.status, o.created_at,
          oi.product_id, oi.quantity,
          p.name as product_name, p.price as product_price, p.image as product_image
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        WHERE o.user_id = ?
        ORDER BY o.id DESC
      `;
      db.all(sql, [userId], (err, rows) => {
        if (err) return reject(err);
        resolve(aggregateOrders(rows));
      });
    });
  },

  findAll: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          o.id as order_id, o.total, o.status, o.created_at,
          u.name as user_name, u.email as user_email,
          oi.product_id, oi.quantity,
          p.name as product_name, p.price as product_price, p.image as product_image
        FROM orders o
        JOIN users u ON o.user_id = u.id
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        ORDER BY o.id DESC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) return reject(err);
        resolve(aggregateOrders(rows, true));
      });
    });
  },

  updateStatus: (orderId, status) => {
    return new Promise((resolve, reject) => {
      db.run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }
};

// Helper function to nest order items into their respective orders
function aggregateOrders(rows, includeUser = false) {
  const ordersMap = {};
  rows.forEach((row) => {
    if (!ordersMap[row.order_id]) {
      ordersMap[row.order_id] = {
        id: row.order_id,
        total: row.total,
        status: row.status,
        created_at: row.created_at,
        items: []
      };
      if (includeUser) {
        ordersMap[row.order_id].user = {
          name: row.user_name,
          email: row.user_email
        };
      }
    }
    ordersMap[row.order_id].items.push({
      product_id: row.product_id,
      name: row.product_name,
      price: row.product_price,
      image: row.product_image,
      quantity: row.quantity
    });
  });
  return Object.values(ordersMap);
}

module.exports = Order;
