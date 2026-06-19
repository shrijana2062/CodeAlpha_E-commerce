// Product listing and details handling

let currentCategory = 'All';

// Fetch and display products on the homepage grid
async function fetchProducts(searchQuery = '') {
  const grid = document.getElementById('product-grid');
  if (!grid) return; // Not on the listing page

  try {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem;">Loading products...</div>';
    
    let url = `${API_URL}/products`;
    const params = [];
    if (searchQuery) params.push(`q=${encodeURIComponent(searchQuery)}`);
    if (currentCategory && currentCategory !== 'All') params.push(`category=${encodeURIComponent(currentCategory)}`);
    
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    const response = await fetch(url);
    const data = await response.json();

    if (data.success) {
      renderProductGrid(data.products);
    } else {
      grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--error); padding: 3rem;">${data.message}</div>`;
    }
  } catch (err) {
    console.error('Error fetching products:', err);
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--error); padding: 3rem;">Failed to connect to backend server.</div>';
  }
}

function renderProductGrid(products) {
  const grid = document.getElementById('product-grid');
  if (products.length === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 4rem;">No products found matching your search.</div>';
    return;
  }

  grid.innerHTML = products.map(product => {
    const isOutOfStock = product.stock <= 0;
    const stockClass = isOutOfStock ? 'product-stock out-of-stock' : 'product-stock';
    const stockText = isOutOfStock ? 'Out of Stock' : `Stock: ${product.stock}`;
    
    return `
      <div class="product-card glass-panel">
        <span class="${stockClass}">${stockText}</span>
        <div class="product-card-img-wrapper">
          <img src="${product.image}" alt="${product.name}" onerror="this.src='/assets/images/headphones.png'">
        </div>
        <div class="product-info">
          <h3 class="product-title">${product.name}</h3>
          <p class="product-desc">${product.description || 'No description available.'}</p>
          <div class="product-footer">
            <span class="product-price">$${product.price.toFixed(2)}</span>
            <div style="display: flex; gap: 0.5rem;">
              <a href="product-details.html?id=${product.id}" class="btn btn-secondary" style="padding: 0.5rem 0.8rem; font-size: 0.9rem;">View</a>
              <button 
                class="btn btn-primary" 
                style="padding: 0.5rem 0.8rem; font-size: 0.9rem;" 
                onclick="quickAddToCart(${product.id}, '${product.name}', ${product.price}, '${product.image}', ${product.stock})"
                ${isOutOfStock ? 'disabled' : ''}
              >
                + Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Load individual product detail page
async function loadProductDetails() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  if (!productId) {
    window.location.href = 'index.html';
    return;
  }

  try {
    const response = await fetch(`${API_URL}/products/${productId}`);
    const data = await response.json();

    if (data.success && data.product) {
      const product = data.product;
      const isOutOfStock = product.stock <= 0;

      // Populate DOM Elements
      document.getElementById('details-title').textContent = product.name;
      document.getElementById('details-price').textContent = `$${product.price.toFixed(2)}`;
      document.getElementById('details-desc').textContent = product.description;
      document.getElementById('details-stock').textContent = isOutOfStock ? 'Out of Stock' : product.stock;
      
      const detailsImage = document.getElementById('details-image');
      detailsImage.src = product.image;
      detailsImage.alt = product.name;
      detailsImage.onerror = function() {
        this.src = '/assets/images/headphones.png';
      };

      if (isOutOfStock) {
        document.getElementById('details-stock').className = 'meta-value out-of-stock';
        document.getElementById('add-to-cart-btn').disabled = true;
        document.getElementById('add-to-cart-btn').textContent = 'Sold Out';
      }

      // Quantity selector handlers
      const qtySpan = document.getElementById('quantity-val');
      const btnMinus = document.getElementById('btn-qty-minus');
      const btnPlus = document.getElementById('btn-qty-plus');
      const addToCartBtn = document.getElementById('add-to-cart-btn');

      let currentQty = 1;

      btnMinus.addEventListener('click', () => {
        if (currentQty > 1) {
          currentQty--;
          qtySpan.textContent = currentQty;
        }
      });

      btnPlus.addEventListener('click', () => {
        if (currentQty < product.stock) {
          currentQty++;
          qtySpan.textContent = currentQty;
        } else {
          showToast('Cannot add more than available stock', 'error');
        }
      });

      addToCartBtn.addEventListener('click', () => {
        addToCart(product.id, product.name, product.price, product.image, currentQty, product.stock);
      });

      // Fetch and render product reviews (NEW)
      fetchAndRenderReviews(product.id);

    } else {
      showToast('Product not found', 'error');
      setTimeout(() => window.location.href = 'index.html', 1500);
    }
  } catch (err) {
    console.error('Error fetching product details:', err);
    showToast('Error connecting to API', 'error');
  }
}

// Fetch and display product reviews & rating stats (NEW)
async function fetchAndRenderReviews(productId) {
  const reviewsList = document.getElementById('product-reviews-list');
  if (!reviewsList) return;

  try {
    const response = await fetch(`${API_URL}/reviews/product/${productId}`);
    const data = await response.json();

    if (data.success) {
      const { reviews, ratingStats } = data;
      
      // Update Summary Ratings UI
      const avgRating = ratingStats.average;
      const count = ratingStats.count;

      const starEl = document.getElementById('details-avg-rating');
      const valEl = document.getElementById('details-rating-val');
      const countEl = document.getElementById('details-rating-count');
      const titleBadgeEl = document.getElementById('title-rating-badge');

      const fullStars = Math.round(avgRating);
      const starString = '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);

      if (starEl) starEl.textContent = starString;
      if (valEl) valEl.textContent = avgRating.toFixed(1);
      if (countEl) countEl.textContent = `Based on ${count} review${count !== 1 ? 's' : ''}`;

      if (titleBadgeEl) {
        if (count > 0) {
          titleBadgeEl.innerHTML = `
            <span style="color: #ffb84d; font-weight:600;">${starString}</span>
            <span style="font-size:0.9rem; color:var(--text-secondary);">(${avgRating.toFixed(1)} / 5 from ${count} review${count !== 1 ? 's' : ''})</span>
          `;
        } else {
          titleBadgeEl.innerHTML = `<span style="font-size:0.9rem; color:var(--text-muted);">No reviews yet</span>`;
        }
      }

      // Render Reviews List
      if (reviews.length === 0) {
        reviewsList.innerHTML = `
          <div class="glass-panel review-card" style="text-align: center; color: var(--text-muted); padding:2rem;">
            No reviews yet. Be the first to share your experience!
          </div>
        `;
      } else {
        reviewsList.innerHTML = reviews.map(rev => {
          const revStars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
          const revDate = new Date(rev.created_at).toLocaleDateString(undefined, {
            year: 'numeric', month: 'short', day: 'numeric'
          });

          return `
            <div class="glass-panel review-card">
              <div class="review-header">
                <span class="review-author">${rev.user_name}</span>
                <span class="review-date">${revDate}</span>
              </div>
              <div class="star-rating" style="margin-bottom:0.5rem;">${revStars}</div>
              <p class="review-comment">${rev.comment || 'No comment provided.'}</p>
            </div>
          `;
        }).join('');
      }

      // Setup Add Review Form based on auth state
      const formContainer = document.getElementById('review-form-container');
      const guestContainer = document.getElementById('review-form-guest');

      if (isLoggedIn()) {
        if (formContainer) formContainer.style.display = 'block';
        if (guestContainer) guestContainer.style.display = 'none';

        // Setup Submit Review Form handler (bind once)
        const reviewForm = document.getElementById('submit-review-form');
        if (reviewForm && !reviewForm.dataset.listenerBound) {
          reviewForm.dataset.listenerBound = 'true';
          reviewForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const ratingRadio = reviewForm.querySelector('input[name="rating"]:checked');
            const commentVal = document.getElementById('review-comment').value;

            if (!ratingRadio) {
              showToast('Please select a star rating', 'error');
              return;
            }

            const submitBtn = reviewForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';

            try {
              const res = await fetch(`${API_URL}/reviews`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify({
                  product_id: productId,
                  rating: parseInt(ratingRadio.value),
                  comment: commentVal
                })
              });
              const resData = await res.json();

              if (resData.success) {
                showToast(resData.message);
                reviewForm.reset();
                // Refresh reviews
                fetchAndRenderReviews(productId);
              } else {
                showToast(resData.message || 'Error submitting review', 'error');
              }
            } catch (err) {
              console.error('Error submitting review:', err);
              showToast('Server connection error', 'error');
            } finally {
              submitBtn.disabled = false;
              submitBtn.textContent = 'Submit Review';
            }
          });
        }
      } else {
        if (formContainer) formContainer.style.display = 'none';
        if (guestContainer) guestContainer.style.display = 'block';
      }
    }
  } catch (err) {
    console.error('Error loading reviews:', err);
  }
}

// Add item to cart from details page
function addToCart(id, name, price, image, quantity, stockLimit) {
  let cart = JSON.parse(localStorage.getItem('eshop_cart')) || [];
  const existingItemIndex = cart.findIndex(item => item.product_id === id);

  if (existingItemIndex > -1) {
    const newQty = cart[existingItemIndex].quantity + quantity;
    if (newQty > stockLimit) {
      showToast(`Cannot add items! Limit of ${stockLimit} exceeded (You already have ${cart[existingItemIndex].quantity} in cart)`, 'error');
      return;
    }
    cart[existingItemIndex].quantity = newQty;
  } else {
    cart.push({
      product_id: id,
      name,
      price,
      image,
      quantity
    });
  }

  localStorage.setItem('eshop_cart', JSON.stringify(cart));
  updateCartBadge();
  showToast(`Added ${quantity} ${name} to cart!`);
}

// Simple homepage listing cart bypass
function quickAddToCart(id, name, price, image, stockLimit) {
  addToCart(id, name, price, image, 1, stockLimit);
}

// Event Listeners initialization
document.addEventListener('DOMContentLoaded', () => {
  // If we are on the homepage listing
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    // Check if category parameter exists in URL
    const urlParams = new URLSearchParams(window.location.search);
    const catParam = urlParams.get('category');
    if (catParam) {
      // Normalize parameter category to match exact tab casing (Phones, Laptops, Wearables, Audio)
      const validCategories = ['Phones', 'Laptops', 'Wearables', 'Audio'];
      const matched = validCategories.find(c => c.toLowerCase() === catParam.toLowerCase());
      currentCategory = matched || 'All';
      
      const categoryTabs = document.getElementById('category-tabs');
      if (categoryTabs) {
        const tabs = categoryTabs.querySelectorAll('.category-tab');
        tabs.forEach(tab => {
          if (tab.dataset.category.toLowerCase() === currentCategory.toLowerCase()) {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
          }
        });
      }
    }

    fetchProducts();

    // Debounce/Listen to search queries
    let timeout = null;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        fetchProducts(e.target.value);
      }, 300);
    });

    // Category Tabs listeners
    const categoryTabs = document.getElementById('category-tabs');
    if (categoryTabs) {
      const tabs = categoryTabs.querySelectorAll('.category-tab');
      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          tabs.forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          currentCategory = tab.dataset.category;
          // Clear URL parameter so subsequent actions behave normally
          if (window.history.pushState) {
            const newurl = window.location.protocol + "//" + window.location.host + window.location.pathname;
            window.history.pushState({path:newurl},'',newurl);
          }
          fetchProducts(searchInput.value);
        });
      });
    }
  }

  // If we are on the details page
  if (document.getElementById('details-title')) {
    loadProductDetails();
  }
});
