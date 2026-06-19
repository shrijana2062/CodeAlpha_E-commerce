# भृकुटी मार्केट (Bhrikuti Market) - Next-Gen E-Commerce Store (MVCR)

Welcome to **भृकुटी मार्केट (Bhrikuti Market)**, a highly visual, responsive e-commerce web application designed with deep space dark aesthetics, glassy UI panels, and micro-animations. The system is built using the **MVCR (Model-View-Controller-Routes)** pattern with a complete separation of frontend and backend concerns.

---

## 📂 Project Structure

```
simple-ecommerce-store/
│
├── frontend/                     # Frontend client folder
│   ├── css/
│   │   └── style.css             # Unified styling, grids, dark theme, and keyframes
│   │
│   ├── js/
│   │   ├── auth.js               # State validation, navbar updater, and toast alerts
│   │   ├── product.js            # Product grid renderer, searches, and detail queries
│   │   ├── cart.js               # Cart table rendering, quantity editors, and orders
│   │   └── admin.js              # Stats widgets, product CRUD modal, and order dropdowns
│   │
│   ├── pages/
│   │   ├── index.html            # Shop homepage & search filter
│   │   ├── product-details.html  # Single product details
│   │   ├── cart.html             # Cart view & checkout processing
│   │   ├── login.html            # User authentication gate
│   │   ├── register.html         # User creation form
│   │   └── admin.html            # Admin dashboard / Customer history page
│   │
│   └── assets/
│       └── images/               # Product image resources (headphones, laptop, watch, phone)
│
├── backend/                      # Backend node server folder
│   ├── app.js                    # Express setup, static hosts, and API routing
│   ├── package.json              # Dependency manifests (express, cors, sqlite3, jwt)
│   │
│   ├── config/
│   │   └── db.js                 # SQLite database creation, schemas, and seeding
│   │
│   ├── models/                   # Model Layer (SQL transaction logic)
│   │   ├── User.js               # User query promises
│   │   ├── Product.js            # Product catalogue CRUD queries
│   │   └── Order.js              # Transaction order creation & stock decrements
│   │
│   ├── controllers/              # Controller Layer (Express endpoints logic)
│   │   ├── authController.js     # Signup validations, logins, and profile fetches
│   │   ├── productController.js  # Catalogues listing and admin actions
│   │   ├── cartController.js     # Cart live price / stock validator
│   │   └── orderController.js    # Checkout processing & status fulfillments
│   │
│   ├── routes/                   # Routing Layer (URL mapping)
│   │   ├── authRoutes.js         # User routes
│   │   ├── productRoutes.js      # Product routes
│   │   ├── cartRoutes.js         # Cart validation routes
│   │   └── orderRoutes.js        # Checkout and admin logs routes
│   │
│   └── middlewares/
│       └── authMiddleware.js     # JWT validations & administrator role verification
│
└── README.md                     # Documentation file
```

---

## 🧠 Architecture Overview (MVCR)

- **Model (M):** Written using pure JS Promises returning rows from SQL query execution on `SQLite3` (e.g. [User.js](file:///d:/E-shop/backend/models/User.js)). Saves data inside a database file `backend/data/ecommerce.db` on your disk.
- **View (V):** Located under `frontend/pages/` using static HTML structures rendering components. Communicates with APIs using JavaScript's native Fetch API.
- **Controller (C):** Express action endpoints handling user requests, performing validation, and responding with JSON packets (e.g. [productController.js](file:///d:/E-shop/backend/controllers/productController.js)).
- **Routes (R):** Explicit routers forwarding HTTP requests to specific controller methods (e.g. [productRoutes.js](file:///d:/E-shop/backend/routes/productRoutes.js)).

---

## 🔑 Demo Seed Accounts

Upon database creation, two default testing accounts are automatically seeded:

### 👤 Customer Account
- **Email:** `user@eshop.com`
- **Password:** `user123`
- **Role:** `user` (Allows purchasing and viewing personal order tracking history in the Account Dashboard).

### 🛡️ Administrator Account
- **Email:** `admin@eshop.com`
- **Password:** `admin123`
- **Role:** `admin` (Unlocks the Admin Sidebar: Stats overview, Product CRUD addition/deletion, and overall Order status modification).

---

## ⚡ Getting Started & Running Locally

### 1. Prerequisities
- Ensure [Node.js](https://nodejs.org/) (v16+) is installed on your computer.

### 2. Startup Commands
Open your terminal in the `backend` folder and follow these commands:

```bash
# Navigate to the backend directory
cd backend

# (Optional - Done during setup) Install required packages
npm install

# Launch the server
npm start
```

### 3. Open in Browser
Once the server starts, it will serve all static files. Visit the application at:
🌐 **[http://localhost:5000](http://localhost:5000)**

---

## 🛡️ Key Features Completed
1. **Product Browsing:** Live search filters and quick detail view overlays.
2. **Interactive Cart:** Real-time quantity modifiers, local storage replication, and tax calculators.
3. **Double Verification:** Checks product stocks and verifies product price states before allowing checkouts.
4. **Secure Sessions:** Encrypts user secrets using bcrypt, passes JSON Web Tokens in HTTP authorization headers.
5. **Admin Operations:** Complete dashboard detailing product listings and fulfillment statuses.
