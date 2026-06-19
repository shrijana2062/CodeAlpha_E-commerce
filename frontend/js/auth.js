// Global configuration
const API_URL = 'http://localhost:5000/api';

// Token and User session management
function getToken() {
  return localStorage.getItem('eshop_token');
}

function getUser() {
  try {
    const user = localStorage.getItem('eshop_user');
    return user && user !== 'undefined' ? JSON.parse(user) : null;
  } catch (err) {
    console.error('Error parsing user session:', err);
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem('eshop_token', token);
  localStorage.setItem('eshop_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('eshop_token');
  localStorage.removeItem('eshop_user');
}

function isLoggedIn() {
  return getToken() !== null;
}

function isAdmin() {
  const user = getUser();
  return user && user.role === 'admin';
}

// Toast notification helper
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = '🔔';
  if (type === 'success') icon = '✅';
  if (type === 'error') icon = '❌';
  if (type === 'info') icon = 'ℹ️';

  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);

  // Auto-remove toast after 3 seconds
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s reverse forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Update UI elements based on authentication
function updateNavbar() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks) return;

  // Remove dynamically created auth items
  const authItems = navLinks.querySelectorAll('.dynamic-auth');
  authItems.forEach(item => item.remove());

  const loggedIn = isLoggedIn();
  const user = getUser();

  if (loggedIn && user) {
    // Add Admin Panel link if role is admin
    if (user.role === 'admin') {
      const adminLi = document.createElement('li');
      adminLi.className = 'dynamic-auth';
      adminLi.innerHTML = `<a href="admin.html" id="nav-admin">Admin Dashboard</a>`;
      navLinks.insertBefore(adminLi, navLinks.querySelector('.cart-icon-wrapper').parentNode);
    }

    // Add profile name & logout button
    const userLi = document.createElement('li');
    userLi.className = 'dynamic-auth user-menu';
    userLi.innerHTML = `
      <span style="color: var(--accent-color); font-weight: 600;">👋 ${user.name}</span>
      <button class="btn btn-secondary" onclick="handleLogout()" style="padding: 0.4rem 1rem; font-size: 0.85rem;">Logout</button>
    `;
    navLinks.appendChild(userLi);
  } else {
    // Add Login & Register links
    const loginLi = document.createElement('li');
    loginLi.className = 'dynamic-auth';
    loginLi.innerHTML = `<a href="login.html">Login</a>`;
    
    const registerLi = document.createElement('li');
    registerLi.className = 'dynamic-auth';
    registerLi.innerHTML = `<a href="register.html" class="btn btn-primary" style="color: #0b0f19;">Register</a>`;

    navLinks.appendChild(loginLi);
    navLinks.appendChild(registerLi);
  }

  // Set active state on current nav link
  const currentPath = window.location.pathname;
  const links = navLinks.querySelectorAll('a');
  links.forEach(link => {
    if (link.getAttribute('href') && currentPath.includes(link.getAttribute('href').replace('..', ''))) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Sync Cart Badge
  updateCartBadge();
}

function handleLogout() {
  clearSession();
  showToast('Logged out successfully', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1000);
}

// Function to update the navbar cart badge count
function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;

  try {
    const cart = JSON.parse(localStorage.getItem('eshop_cart')) || [];
    const totalItems = Array.isArray(cart) ? cart.reduce((sum, item) => sum + item.quantity, 0) : 0;
    
    if (totalItems > 0) {
      badge.textContent = totalItems;
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  } catch (err) {
    console.error('Error parsing cart:', err);
    badge.style.display = 'none';
  }
}

// Run updateNavbar when the DOM content is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  updateNavbar();
});
