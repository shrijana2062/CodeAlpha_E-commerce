// Shopping Cart operations and checkout handling

async function loadCart() {
  const cartList = document.getElementById('cart-items');
  const cartSummary = document.getElementById('cart-summary');
  if (!cartList) return; // Not on the cart page

  const cart = JSON.parse(localStorage.getItem('eshop_cart')) || [];

  if (cart.length === 0) {
    renderEmptyCart();
    return;
  }

  try {
    // Validate cart items against database via backend api
    const response = await fetch(`${API_URL}/cart/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ items: cart })
    });
    const data = await response.json();

    if (data.success) {
      renderCartItems(data.items);
      renderCartSummary(data.subtotal, data.tax, data.total);
    } else {
      showToast(data.message || 'Error validating cart', 'error');
    }
  } catch (err) {
    console.error('Error loading cart:', err);
    // Fallback: render local items if backend connection is unavailable
    renderLocalCartItems(cart);
  }
}

function renderEmptyCart() {
  const container = document.querySelector('.cart-layout');
  if (container) {
    container.innerHTML = `
      <div class="glass-panel cart-empty" style="grid-column: 1/-1;">
        <span class="cart-empty-icon">🛒</span>
        <h2>Your Shopping Cart is Empty</h2>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">Looks like you haven't added anything to your cart yet.</p>
        <a href="index.html" class="btn btn-primary">Start Shopping</a>
      </div>
    `;
  }
}

function renderCartItems(items) {
  const cartList = document.getElementById('cart-items');
  cartList.innerHTML = items.map(item => {
    const isOutOfStock = !item.isAvailable;
    return `
      <div class="cart-item">
        <div class="cart-item-img">
          <img src="${item.image}" alt="${item.name}" onerror="this.src='/assets/images/headphones.png'">
        </div>
        <div class="cart-item-details">
          <h4>${item.name}</h4>
          <p>Unit Price: $${item.price.toFixed(2)}</p>
          ${isOutOfStock ? `<span style="color: var(--error); font-size: 0.8rem; font-weight: 600;">Only ${item.stock} left in stock!</span>` : ''}
        </div>
        <div class="quantity-selector">
          <button onclick="updateCartItemQty(${item.product_id}, -1, ${item.stock})">-</button>
          <span>${item.quantity}</span>
          <button onclick="updateCartItemQty(${item.product_id}, 1, ${item.stock})">+</button>
        </div>
        <div class="cart-item-total">$${item.lineTotal.toFixed(2)}</div>
        <div>
          <button class="btn btn-danger" style="padding: 0.4rem 0.7rem; border-radius: 8px;" onclick="removeCartItem(${item.product_id})">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderCartSummary(subtotal, tax, total) {
  const cartSummary = document.getElementById('cart-summary');
  cartSummary.innerHTML = `
    <h3>Order Summary</h3>
    <div class="summary-row">
      <span>Subtotal</span>
      <span>$${subtotal.toFixed(2)}</span>
    </div>
    <div class="summary-row">
      <span>Sales Tax (8%)</span>
      <span>$${tax.toFixed(2)}</span>
    </div>
    <div class="summary-row">
      <span>Shipping</span>
      <span style="color: var(--success); font-weight: 600;">FREE</span>
    </div>
    <div class="summary-row total">
      <span>Total</span>
      <span>$${total.toFixed(2)}</span>
    </div>
    <button class="btn btn-primary" id="checkout-btn" style="width: 100%; margin-top: 1.5rem; height: 50px; font-size: 1.1rem;" onclick="handleCheckout(${total})">
      Proceed to Checkout
    </button>
  `;
}

// Fallback rendering using client data alone
function renderLocalCartItems(cart) {
  const cartList = document.getElementById('cart-items');
  cartList.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">
        <img src="${item.image}" alt="${item.name}" onerror="this.src='/assets/images/headphones.png'">
      </div>
      <div class="cart-item-details">
        <h4>${item.name}</h4>
        <p>Unit Price: $${item.price.toFixed(2)}</p>
      </div>
      <div class="quantity-selector">
        <button onclick="updateCartItemQty(${item.product_id}, -1, 999)">-</button>
        <span>${item.quantity}</span>
        <button onclick="updateCartItemQty(${item.product_id}, 1, 999)">+</button>
      </div>
      <div class="cart-item-total">$${(item.price * item.quantity).toFixed(2)}</div>
      <div>
        <button class="btn btn-danger" style="padding: 0.4rem 0.7rem; border-radius: 8px;" onclick="removeCartItem(${item.product_id})">🗑️</button>
      </div>
    </div>
  `).join('');

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  renderCartSummary(subtotal, subtotal * 0.08, subtotal * 1.08);
}

function updateCartItemQty(productId, change, stockLimit) {
  let cart = JSON.parse(localStorage.getItem('eshop_cart')) || [];
  const index = cart.findIndex(item => item.product_id === productId);

  if (index > -1) {
    const newQty = cart[index].quantity + change;
    if (newQty <= 0) {
      removeCartItem(productId);
      return;
    }
    if (newQty > stockLimit) {
      showToast(`Cannot add items. Only ${stockLimit} available in stock.`, 'error');
      return;
    }
    cart[index].quantity = newQty;
    localStorage.setItem('eshop_cart', JSON.stringify(cart));
    updateCartBadge();
    loadCart();
  }
}

function removeCartItem(productId) {
  let cart = JSON.parse(localStorage.getItem('eshop_cart')) || [];
  cart = cart.filter(item => item.product_id !== productId);
  localStorage.setItem('eshop_cart', JSON.stringify(cart));
  updateCartBadge();
  loadCart();
  showToast('Item removed from cart', 'info');
}

// Checkout action handler
async function handleCheckout(totalAmount) {
  if (!isLoggedIn()) {
    showToast('Please log in to complete your checkout.', 'error');
    setTimeout(() => {
      window.location.href = `login.html?redirect=cart.html`;
    }, 1500);
    return;
  }

  const cart = JSON.parse(localStorage.getItem('eshop_cart')) || [];
  if (cart.length === 0) return;

  const checkoutBtn = document.getElementById('checkout-btn');
  checkoutBtn.disabled = true;
  checkoutBtn.textContent = 'Processing...';

  try {
    const response = await fetch(`${API_URL}/orders/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({
        items: cart,
        total: totalAmount
      })
    });
    const data = await response.json();

    if (data.success) {
      showToast('Order placed successfully! Thank you!', 'success');
      localStorage.removeItem('eshop_cart');
      updateCartBadge();
      
      // Render beautiful success panel
      const container = document.querySelector('.cart-layout');
      container.innerHTML = `
        <div class="glass-panel cart-empty" style="grid-column: 1/-1; padding: 4rem 2rem;">
          <span style="font-size: 5rem; display: block; margin-bottom: 1.5rem; text-shadow: 0 0 20px rgba(5,196,107,0.5);">🎉</span>
          <h2 style="color: var(--success); font-size: 2.2rem; margin-bottom: 1rem;">Order Confirmed!</h2>
          <p style="color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 1.1rem;">Your order ID is <strong>#${data.orderId}</strong>.</p>
          <p style="color: var(--text-muted); margin-bottom: 2.5rem;">We have received your order and are processing it right away.</p>
          <div style="display: flex; gap: 1rem; justify-content: center;">
            <a href="index.html" class="btn btn-primary">Continue Shopping</a>
            <a href="admin.html" class="btn btn-secondary" id="success-view-orders-btn" style="display: none;">View Orders</a>
          </div>
        </div>
      `;

      // If user is admin/logged in and can access panels, show orders btn or update links
      const user = getUser();
      if (user) {
        const orderBtn = document.getElementById('success-view-orders-btn');
        orderBtn.href = 'admin.html'; // Admin.html serves both user orders & admin order view!
        orderBtn.textContent = 'View My Orders';
        orderBtn.style.display = 'inline-block';
      }

    } else {
      showToast(data.message || 'Error processing checkout', 'error');
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = 'Proceed to Checkout';
    }
  } catch (err) {
    console.error('Checkout error:', err);
    showToast('Failed to connect to checkout API', 'error');
    checkoutBtn.disabled = false;
    checkoutBtn.textContent = 'Proceed to Checkout';
  }
}

// Initialise page loading
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('cart-items')) {
    loadCart();
  }
});
