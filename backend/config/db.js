const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbDir = path.join(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'ecommerce.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    // 1. Users Table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user'
      )
    `);

    // 2. Products Table (Includes Category column)
    db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        description TEXT,
        image TEXT,
        stock INTEGER DEFAULT 10,
        category TEXT DEFAULT 'Electronics'
      )
    `);

    // 3. Orders Table
    db.run(`
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        total REAL NOT NULL,
        status TEXT DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    // 4. Order Items Table
    db.run(`
      CREATE TABLE IF NOT EXISTS order_items (
        order_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        FOREIGN KEY(order_id) REFERENCES orders(id),
        FOREIGN KEY(product_id) REFERENCES products(id)
      )
    `);

    // 5. Reviews Table (NEW)
    db.run(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(product_id) REFERENCES products(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    // Seed default users if empty
    db.get("SELECT COUNT(*) as count FROM users", [], (err, row) => {
      if (err) return console.error(err);
      if (row.count === 0) {
        const adminHash = bcrypt.hashSync('admin123', 10);
        const userHash = bcrypt.hashSync('user123', 10);

        db.run("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", 
          ['Admin User', 'admin@eshop.com', adminHash, 'admin']
        );
        db.run("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", 
          ['John Doe', 'user@eshop.com', userHash, 'user']
        );
        console.log('Seeded initial users.');
      }
    });

    // Seed default products if empty
    db.get("SELECT COUNT(*) as count FROM products", [], (err, row) => {
      if (err) return console.error(err);
      if (row.count === 0) {
        const defaultProducts = [
          {
            name: 'Zenith Wireless Headphones',
            price: 199.99,
            description: 'Experience pure acoustic bliss with premium active noise-cancelling wireless headphones. 40-hour battery life, high-res audio drivers, and plush memory foam earcups.',
            image: '/assets/images/headphones.png',
            stock: 25,
            category: 'Audio'
          },
          {
            name: 'AeroBook Pro 14"',
            price: 1299.99,
            description: 'Ultra-thin sleek aluminum body, powered by the latest chip. 16GB unified memory, 512GB SSD, and a breathtaking 120Hz Retina-grade display.',
            image: '/assets/images/laptop.png',
            stock: 12,
            category: 'Laptops'
          },
          {
            name: 'Chronos Smartwatch S3',
            price: 299.99,
            description: 'Track your fitness, notifications, and vital signs in real-time. Features an always-on OLED sapphire crystal display, ECG monitor, and 50m water resistance.',
            image: '/assets/images/watch.png',
            stock: 30,
            category: 'Wearables'
          },
          {
            name: 'Apex Phone 15 Pro',
            price: 999.99,
            description: 'The ultimate smartphone featuring a titanium frame, triple-lens pro camera system with 5x optical zoom, and raw processing power for intensive workloads.',
            image: '/assets/images/phone.png',
            stock: 15,
            category: 'Phones'
          }
        ];

        const stmt = db.prepare("INSERT INTO products (name, price, description, image, stock, category) VALUES (?, ?, ?, ?, ?, ?)");
        defaultProducts.forEach(p => {
          stmt.run(p.name, p.price, p.description, p.image, p.stock, p.category);
        });
        stmt.finalize();
        console.log('Seeded initial products with categories.');

        // Seed initial reviews after products are created
        db.get("SELECT COUNT(*) as count FROM reviews", [], (revErr, revRow) => {
          if (revErr) return console.error(revErr);
          if (revRow.count === 0) {
            // Let's seed reviews for Zenith Headphones (product id 1) and Chronos Smartwatch (product id 3)
            // John Doe (user id 2) will write them
            db.run("INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)",
              [1, 2, 5, 'Absolutely amazing noise cancellation, battery lasts forever! Highly recommended.']
            );
            db.run("INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)",
              [3, 2, 4, 'Excellent health tracking and widgets. The strap could be slightly more elastic, but otherwise perfect.']
            );
            console.log('Seeded initial product reviews.');
          }
        });
      }
    });
  });
}

module.exports = db;
