// Admin panel and customer order dashboard controller

let currentEditingProductId = null;

// Route Guard
function checkDashboardAuth() {
  if (!isLoggedIn()) {
    showToast('Access Denied. Please log in first.', 'error');
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

// Initial Loading
document.addEventListener('DOMContentLoaded', () => {
  if (!checkDashboardAuth()) return;

  const user = getUser();
  const titleEl = document.getElementById('dashboard-title');
  if (titleEl) {
    titleEl.textContent = user.role === 'admin' ? 'Admin Dashboard' : 'My Account';
  }

  setupDashboardLayout(user.role);
});

// Setup Layout based on role
function setupDashboardLayout(role) {
  const sidebar = document.getElementById('admin-sidebar');
  
  if (role === 'admin') {
    // Show full administrator menus
    sidebar.style.display = 'flex';
    switchTab('overview'); // Default tab
    
    // Add event listeners to sidebar menu items
    const menuItems = document.querySelectorAll('.admin-menu-item');
    menuItems.forEach(item => {
      item.addEventListener('click', () => {
        // Remove active class from all
        menuItems.forEach(mi => mi.classList.remove('active'));
        item.classList.add('active');
        switchTab(item.dataset.tab);
      });
    });

    // Add Product button triggers modal
    const addProductBtn = document.getElementById('btn-add-product');
    if (addProductBtn) {
      addProductBtn.addEventListener('click', () => openProductModal());
    }

    // Product form submission handler
    const productForm = document.getElementById('product-form');
    if (productForm) {
      productForm.addEventListener('submit', handleProductFormSubmit);
    }
  } else {
    // Customer view - Hide sidebar & show customer orders list
    if (sidebar) sidebar.style.display = 'none';
    
    // Render only the User Orders view
    const adminLayout = document.querySelector('.admin-layout');
    if (adminLayout) {
      adminLayout.style.gridTemplateColumns = '1fr'; // Span full screen
    }
    
    const overviewSection = document.getElementById('section-overview');
    const productsSection = document.getElementById('section-products');
    const ordersSection = document.getElementById('section-orders');
    const customersSection = document.getElementById('section-customers');
    const reviewsSection = document.getElementById('section-reviews');
    
    if (overviewSection) overviewSection.remove();
    if (productsSection) productsSection.remove();
    if (customersSection) customersSection.remove();
    if (reviewsSection) reviewsSection.remove();
    
    if (ordersSection) {
      ordersSection.className = 'admin-section active';
      // Change subtitle
      const subtitle = ordersSection.querySelector('h2');
      if (subtitle) subtitle.textContent = 'My Purchase History';
      loadUserOrders();
    }
  }
}

// Switch tabs for Administrator view
function switchTab(tabId) {
  const sections = document.querySelectorAll('.admin-section');
  sections.forEach(sec => sec.classList.remove('active'));

  const activeSection = document.getElementById(`section-${tabId}`);
  if (activeSection) {
    activeSection.classList.add('active');
  }

  if (tabId === 'overview') {
    loadOverviewStats();
  } else if (tabId === 'products') {
    loadAdminProducts();
  } else if (tabId === 'orders') {
    loadAdminOrders();
  } else if (tabId === 'customers') {
    loadAdminCustomers();
  } else if (tabId === 'reviews') {
    loadAdminReviews();
  }
}

/* ==========================================================================
   CUSTOMER ORDER HISTORIES
   ========================================================================== */
async function loadUserOrders() {
  const tableBody = document.getElementById('orders-table-body');
  if (!tableBody) return;

  try {
    tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Fetching orders...</td></tr>';
    
    const response = await fetch(`${API_URL}/orders`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      renderUserOrdersTable(data.orders);
    } else {
      tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--error);">${data.message}</td></tr>`;
    }
  } catch (err) {
    console.error('Error fetching user orders:', err);
    tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--error);">Failed to fetch order history.</td></tr>';
  }
}

function renderUserOrdersTable(orders) {
  const tableBody = document.getElementById('orders-table-body');
  if (orders.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">You have not placed any orders yet.</td></tr>';
    return;
  }

  tableBody.innerHTML = orders.map(order => {
    const formattedDate = new Date(order.created_at).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const statusBadge = getStatusBadge(order.status);
    const itemsHtml = order.items.map(item => `
      <li>${item.name} <span style="color: var(--text-muted);">x${item.quantity}</span> ($${(item.price * item.quantity).toFixed(2)})</li>
    `).join('');

    return `
      <tr>
        <td>#${order.id}</td>
        <td>${formattedDate}</td>
        <td>
          <ul class="order-nested-items">
            ${itemsHtml}
          </ul>
        </td>
        <td style="font-weight: 700; color: var(--accent-color);">$${order.total.toFixed(2)}</td>
        <td>${statusBadge}</td>
      </tr>
    `;
  }).join('');
}


/* ==========================================================================
   ADMIN METRICS OVERVIEW
   ========================================================================== */
async function loadOverviewStats() {
  try {
    const prodResponse = await fetch(`${API_URL}/products`);
    const prodData = await prodResponse.json();

    const orderResponse = await fetch(`${API_URL}/orders/all`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const orderData = await orderResponse.json();

    if (prodData.success && orderData.success) {
      const activeProducts = prodData.products.length;
      const totalOrdersCount = orderData.orders.length;
      
      const salesTotal = orderData.orders
        .filter(o => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.total, 0);

      document.getElementById('stat-sales').textContent = `$${salesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      document.getElementById('stat-products').textContent = activeProducts;
      document.getElementById('stat-orders').textContent = totalOrdersCount;

      // Render recent activity inside stats overview
      renderRecentActivity(orderData.orders.slice(0, 5));

      // Render fulfillment status progress bar charts (NEW)
      renderFulfillmentAnalytics(orderData.orders);
    }
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
  }
}

function renderRecentActivity(recentOrders) {
  const container = document.getElementById('recent-activity-container');
  if (!container) return;

  if (recentOrders.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:1rem;">No recent order activity.</p>';
    return;
  }

  container.innerHTML = recentOrders.map(order => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:0.8rem 0; border-bottom:1px solid var(--border-color);">
      <div>
        <p style="font-weight:600;">Order #${order.id} by ${order.user.name}</p>
        <p style="font-size:0.8rem; color:var(--text-muted);">${new Date(order.created_at).toLocaleDateString()}</p>
      </div>
      <div style="text-align:right;">
        <p style="font-weight:700; color:var(--accent-color);">$${order.total.toFixed(2)}</p>
        <span style="font-size:0.75rem;">${order.status}</span>
      </div>
    </div>
  `).join('');
}

// Calculate percentages and render CSS bar graphs (NEW)
function renderFulfillmentAnalytics(orders) {
  const container = document.getElementById('fulfillment-chart-container');
  if (!container) return;

  if (orders.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:1rem;">No purchase history found.</p>';
    return;
  }

  const counts = { Pending: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
  orders.forEach(o => {
    if (counts[o.status] !== undefined) {
      counts[o.status]++;
    }
  });

  const total = orders.length;
  const getPercent = (count) => total > 0 ? Math.round((count / total) * 100) : 0;

  const statuses = [
    { name: 'Pending', count: counts.Pending, class: 'pending' },
    { name: 'Shipped', count: counts.Shipped, class: 'shipped' },
    { name: 'Delivered', count: counts.Delivered, class: 'delivered' },
    { name: 'Cancelled', count: counts.Cancelled, class: 'cancelled' }
  ];

  container.innerHTML = statuses.map(st => {
    const pct = getPercent(st.count);
    return `
      <div class="chart-bar-row">
        <div class="chart-bar-header">
          <span style="font-weight:500;">${st.name}</span>
          <span>${st.count} order${st.count !== 1 ? 's' : ''} (${pct}%)</span>
        </div>
        <div class="chart-bar-track">
          <div class="chart-bar-fill fill-${st.class}" style="width: ${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}


/* ==========================================================================
   ADMIN PRODUCTS MANAGEMENT (CRUD)
   ========================================================================== */
async function loadAdminProducts() {
  const listEl = document.getElementById('admin-products-list');
  if (!listEl) return;

  try {
    listEl.innerHTML = '<tr><td colspan="5" style="text-align:center;">Loading products...</td></tr>';
    
    const response = await fetch(`${API_URL}/products`);
    const data = await response.json();

    if (data.success) {
      renderAdminProducts(data.products);
    } else {
      listEl.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--error);">${data.message}</td></tr>`;
    }
  } catch (err) {
    console.error('Error fetching admin products:', err);
    listEl.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--error);">Error loading products.</td></tr>';
  }
}

function renderAdminProducts(products) {
  const listEl = document.getElementById('admin-products-list');
  if (products.length === 0) {
    listEl.innerHTML = '<tr><td colspan="5" style="text-align:center;">No products available. Add some products.</td></tr>';
    return;
  }

  listEl.innerHTML = products.map(product => `
    <tr>
      <td><img src="${product.image}" class="product-row-img" alt="${product.name}" onerror="this.src='/assets/images/headphones.png'"></td>
      <td style="font-weight: 600; color: var(--text-primary);">${product.name} <span style="font-size:0.75rem; color:var(--text-muted); display:block;">Category: ${product.category || 'Uncategorized'}</span></td>
      <td style="color: var(--accent-color); font-weight:600;">$${product.price.toFixed(2)}</td>
      <td>${product.stock} units</td>
      <td>
        <button class="btn btn-secondary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; margin-right: 0.5rem;" onclick="editProduct(${product.id})">Edit</button>
        <button class="btn btn-danger" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;" onclick="deleteProduct(${product.id}, '${product.name}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

// Edit Product triggers detail fetch and fills form modal
async function editProduct(id) {
  try {
    const response = await fetch(`${API_URL}/products/${id}`);
    const data = await response.json();

    if (data.success && data.product) {
      openProductModal(data.product);
    } else {
      showToast('Could not load product details', 'error');
    }
  } catch (err) {
    console.error('Error loading product details:', err);
  }
}

// Open Form modal
function openProductModal(product = null) {
  const modal = document.getElementById('product-modal');
  const modalTitle = document.getElementById('modal-title');
  const form = document.getElementById('product-form');

  if (!modal || !form) return;

  if (product) {
    currentEditingProductId = product.id;
    modalTitle.textContent = 'Edit Product';
    
    // Fill values
    document.getElementById('prod-name').value = product.name;
    document.getElementById('prod-price').value = product.price;
    document.getElementById('prod-stock').value = product.stock;
    document.getElementById('prod-image').value = product.image;
    document.getElementById('prod-category').value = product.category || 'Phones';
    document.getElementById('prod-desc').value = product.description;
  } else {
    currentEditingProductId = null;
    modalTitle.textContent = 'Add New Product';
    form.reset();
    document.getElementById('prod-category').value = 'Phones'; // Default
  }

  modal.classList.add('active');
}

function closeProductModal() {
  const modal = document.getElementById('product-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

// Handle Form Submission for Create / Update
async function handleProductFormSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('prod-name').value;
  const price = document.getElementById('prod-price').value;
  const stock = document.getElementById('prod-stock').value;
  const image = document.getElementById('prod-image').value;
  const category = document.getElementById('prod-category').value;
  const description = document.getElementById('prod-desc').value;

  const payload = {
    name,
    price: parseFloat(price),
    stock: parseInt(stock),
    image,
    category,
    description
  };

  const isEdit = currentEditingProductId !== null;
  const url = isEdit ? `${API_URL}/products/${currentEditingProductId}` : `${API_URL}/products`;
  const method = isEdit ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (data.success) {
      showToast(data.message);
      closeProductModal();
      loadAdminProducts();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    console.error('Error submitting product form:', err);
    showToast('Failed to connect to backend', 'error');
  }
}

// Delete Product
async function deleteProduct(id, name) {
  if (!confirm(`Are you sure you want to delete product "${name}"?`)) return;

  try {
    const response = await fetch(`${API_URL}/products/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      showToast(data.message);
      loadAdminProducts();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    console.error('Error deleting product:', err);
    showToast('Server connection error', 'error');
  }
}


/* ==========================================================================
   ADMIN ORDERS LIST & STATUS CONTROLLER
   ========================================================================== */
async function loadAdminOrders() {
  const listEl = document.getElementById('admin-orders-list');
  if (!listEl) return;

  try {
    listEl.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading customer orders...</td></tr>';
    
    const response = await fetch(`${API_URL}/orders/all`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      renderAdminOrders(data.orders);
    } else {
      listEl.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--error);">${data.message}</td></tr>`;
    }
  } catch (err) {
    console.error('Error fetching admin orders:', err);
    listEl.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--error);">Error retrieving orders.</td></tr>';
  }
}

function renderAdminOrders(orders) {
  const listEl = document.getElementById('admin-orders-list');
  if (orders.length === 0) {
    listEl.innerHTML = '<tr><td colspan="6" style="text-align:center;">No purchases recorded yet.</td></tr>';
    return;
  }

  listEl.innerHTML = orders.map(order => {
    const formattedDate = new Date(order.created_at).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const itemsHtml = order.items.map(item => `
      <li>${item.name} <span style="color: var(--text-muted);">x${item.quantity}</span></li>
    `).join('');

    return `
      <tr>
        <td>#${order.id}</td>
        <td>
          <div style="font-weight:600; color:var(--text-primary);">${order.user.name}</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">${order.user.email}</div>
        </td>
        <td>
          <ul class="order-nested-items">
            ${itemsHtml}
          </ul>
        </td>
        <td style="font-weight:700; color:var(--accent-color);">$${order.total.toFixed(2)}</td>
        <td>${formattedDate}</td>
        <td>
          <select 
            class="form-control" 
            style="padding:0.4rem; border-radius:8px; font-size:0.85rem; width:130px; font-weight:600; background:rgba(255,255,255,0.06);" 
            onchange="updateOrderStatus(${order.id}, this.value)"
          >
            <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

// Modify Order Status endpoint wrapper
async function updateOrderStatus(orderId, status) {
  try {
    const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ status })
    });
    const data = await response.json();

    if (data.success) {
      showToast(data.message);
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    console.error('Error updating order status:', err);
    showToast('Failed to update status on server', 'error');
  }
}


/* ==========================================================================
   ADMIN USER ACCOUNTS MANAGEMENT (NEW)
   ========================================================================== */
async function loadAdminCustomers() {
  const tableEl = document.getElementById('admin-customers-list');
  if (!tableEl) return;

  try {
    tableEl.innerHTML = '<tr><td colspan="5" style="text-align:center;">Loading customer profiles...</td></tr>';
    
    const response = await fetch(`${API_URL}/auth/users`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      renderAdminCustomers(data.users);
    } else {
      tableEl.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--error);">${data.message}</td></tr>`;
    }
  } catch (err) {
    console.error('Error loading users:', err);
    tableEl.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--error);">Failed to load accounts.</td></tr>';
  }
}

function renderAdminCustomers(users) {
  const tableEl = document.getElementById('admin-customers-list');
  if (users.length === 0) {
    tableEl.innerHTML = '<tr><td colspan="5" style="text-align:center;">No users registered in system.</td></tr>';
    return;
  }

  const currentUser = getUser();

  tableEl.innerHTML = users.map(user => {
    const isSelf = currentUser && currentUser.id === user.id;
    const roleActionText = user.role === 'admin' ? 'Demote to User' : 'Promote to Admin';
    const newRoleVal = user.role === 'admin' ? 'user' : 'admin';
    const isSelfDisabled = isSelf ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : '';

    return `
      <tr>
        <td>#${user.id}</td>
        <td style="font-weight:600; color:var(--text-primary);">${user.name} ${isSelf ? '<span style="font-size:0.75rem; color:var(--success); font-weight:normal;">(You)</span>' : ''}</td>
        <td>${user.email}</td>
        <td>
          <span class="badge ${user.role === 'admin' ? 'badge-delivered' : 'badge-pending'}" style="font-size:0.75rem;">
            ${user.role}
          </span>
        </td>
        <td style="text-align: right; padding-right:2rem;">
          <button 
            class="btn btn-secondary" 
            style="padding:0.4rem 0.8rem; font-size:0.8rem; margin-right:0.5rem;" 
            onclick="updateUserRole(${user.id}, '${newRoleVal}')"
            ${isSelfDisabled}
          >
            ${roleActionText}
          </button>
          <button 
            class="btn btn-danger" 
            style="padding:0.4rem 0.8rem; font-size:0.8rem;" 
            onclick="deleteUser(${user.id}, '${user.name}')"
            ${isSelfDisabled}
          >
            Delete
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

async function updateUserRole(userId, newRole) {
  try {
    const response = await fetch(`${API_URL}/auth/users/${userId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ role: newRole })
    });
    const data = await response.json();

    if (data.success) {
      showToast(data.message);
      loadAdminCustomers();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    console.error('Error changing user role:', err);
    showToast('Failed to change role on server', 'error');
  }
}

async function deleteUser(userId, name) {
  if (!confirm(`Are you sure you want to permanently delete user account "${name}"? This action is irreversible.`)) return;

  try {
    const response = await fetch(`${API_URL}/auth/users/${userId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      showToast(data.message);
      loadAdminCustomers();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    console.error('Error deleting user:', err);
    showToast('Server connection error', 'error');
  }
}


/* ==========================================================================
   ADMIN REVIEWS MODERATION (NEW)
   ========================================================================== */
async function loadAdminReviews() {
  const tableEl = document.getElementById('admin-reviews-list');
  if (!tableEl) return;

  try {
    tableEl.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading customer reviews...</td></tr>';
    
    const response = await fetch(`${API_URL}/reviews/all`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      renderAdminReviews(data.reviews);
    } else {
      tableEl.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--error);">${data.message}</td></tr>`;
    }
  } catch (err) {
    console.error('Error loading reviews for admin:', err);
    tableEl.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--error);">Failed to load reviews list.</td></tr>';
  }
}

function renderAdminReviews(reviews) {
  const tableEl = document.getElementById('admin-reviews-list');
  if (reviews.length === 0) {
    tableEl.innerHTML = '<tr><td colspan="6" style="text-align:center;">No reviews submitted yet.</td></tr>';
    return;
  }

  tableEl.innerHTML = reviews.map(rev => {
    const starString = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
    
    return `
      <tr>
        <td>#${rev.id}</td>
        <td style="font-weight:600; color:var(--text-primary);">${rev.product_name}</td>
        <td>
          <div style="font-weight:500;">${rev.user_name}</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">${rev.user_email}</div>
        </td>
        <td style="color:#ffb84d; font-weight:bold;">${starString}</td>
        <td style="font-style:italic;">"${rev.comment || 'No comment'}"</td>
        <td style="text-align: right; padding-right:2rem;">
          <button 
            class="btn btn-danger" 
            style="padding:0.4rem 0.8rem; font-size:0.8rem;" 
            onclick="deleteReview(${rev.id})"
          >
            Delete
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

async function deleteReview(reviewId) {
  if (!confirm('Are you sure you want to delete this customer review?')) return;

  try {
    const response = await fetch(`${API_URL}/reviews/${reviewId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    const data = await response.json();

    if (data.success) {
      showToast(data.message);
      loadAdminReviews();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    console.error('Error deleting review:', err);
    showToast('Failed to delete review on server', 'error');
  }
}


// Shared helper to retrieve HTML badges for user view
function getStatusBadge(status) {
  switch (status) {
    case 'Pending': return '<span class="badge badge-pending">Pending</span>';
    case 'Shipped': return '<span class="badge badge-shipped">Shipped</span>';
    case 'Delivered': return '<span class="badge badge-delivered">Delivered</span>';
    case 'Cancelled': return '<span class="badge badge-cancelled">Cancelled</span>';
    default: return `<span class="badge">${status}</span>`;
  }
}
