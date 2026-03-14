/* ============================================
   DROPSHIP EMPIRE - Core Application Logic
   Cart, UI, Navigation, Search & Filtering
   ============================================ */

// ---- Cart State ----
const Cart = {
  items: JSON.parse(localStorage.getItem('dropship_cart') || '[]'),

  save() {
    localStorage.setItem('dropship_cart', JSON.stringify(this.items));
    this.updateUI();
  },

  add(productId, quantity = 1, variant = null) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    const existingIndex = this.items.findIndex(
      item => item.id === productId && item.variant === variant
    );

    if (existingIndex > -1) {
      this.items[existingIndex].quantity += quantity;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.images[0],
        quantity,
        variant
      });
    }

    this.save();
    showToast(`${product.name} ajouté au panier !`, 'success');
  },

  remove(index) {
    this.items.splice(index, 1);
    this.save();
  },

  updateQuantity(index, quantity) {
    if (quantity <= 0) {
      this.remove(index);
      return;
    }
    this.items[index].quantity = quantity;
    this.save();
  },

  getTotal() {
    return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },

  getCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  },

  clear() {
    this.items = [];
    this.save();
  },

  updateUI() {
    const countElements = document.querySelectorAll('.navbar__cart-count, .cart-count');
    const count = this.getCount();
    countElements.forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }
};

// ---- Toast Notifications ----
function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast__icon">${icons[type] || icons.info}</span>
    <span class="toast__message">${message}</span>
    <button class="toast__close" onclick="this.parentElement.remove()">✕</button>
  `;

  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ---- Navigation ----
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  // Scroll effect
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);

    // Scroll to top button
    const scrollTop = document.querySelector('.scroll-top');
    if (scrollTop) {
      scrollTop.classList.toggle('visible', window.scrollY > 500);
    }
  });

  // Mobile menu toggle
  const toggle = navbar.querySelector('.navbar__toggle');
  const links = navbar.querySelector('.navbar__links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
      toggle.innerHTML = links.classList.contains('open') ? '✕' : '☰';
    });
  }
}

// ---- Product Card Rendering ----
function renderProductCard(product) {
  const discount = Math.round((1 - product.price / product.originalPrice) * 100);
  const stars = '★'.repeat(Math.floor(product.rating)) + (product.rating % 1 >= 0.5 ? '½' : '');

  let badgeHTML = '';
  if (product.badge) {
    const badgeLabels = { sale: `-${discount}%`, new: 'Nouveau', hot: '🔥 Tendance' };
    badgeHTML = `<span class="badge badge--${product.badge}">${badgeLabels[product.badge]}</span>`;
  }

  return `
    <div class="product-card glass-card" data-id="${product.id}" onclick="navigateToProduct(${product.id})">
      <div class="product-card__image">
        <img src="${product.images[0]}" alt="${product.name}" loading="lazy">
        <div class="product-card__badges">${badgeHTML}</div>
        <div class="product-card__actions">
          <button class="product-card__action-btn" onclick="event.stopPropagation(); Cart.add(${product.id})" title="Ajouter au panier">🛒</button>
          <button class="product-card__action-btn" onclick="event.stopPropagation(); toggleWishlist(${product.id})" title="Favoris">♡</button>
        </div>
      </div>
      <div class="product-card__info">
        <div class="product-card__category">${getCategoryName(product.category)}</div>
        <h3 class="product-card__name">${product.name}</h3>
        <div class="product-card__price">
          <span class="product-card__price-current">${product.price.toFixed(2)}€</span>
          <span class="product-card__price-old">${product.originalPrice.toFixed(2)}€</span>
        </div>
        <div class="product-card__rating">
          ${stars} <span>(${product.reviews.toLocaleString()})</span>
        </div>
      </div>
    </div>
  `;
}

function getCategoryName(categoryId) {
  const cat = CATEGORIES.find(c => c.id === categoryId);
  return cat ? cat.name : categoryId;
}

function navigateToProduct(productId) {
  window.location.href = `product.html?id=${productId}`;
}

// ---- Wishlist ----
function toggleWishlist(productId) {
  let wishlist = JSON.parse(localStorage.getItem('dropship_wishlist') || '[]');
  const index = wishlist.indexOf(productId);
  if (index > -1) {
    wishlist.splice(index, 1);
    showToast('Retiré des favoris', 'info');
  } else {
    wishlist.push(productId);
    showToast('Ajouté aux favoris !', 'success');
  }
  localStorage.setItem('dropship_wishlist', JSON.stringify(wishlist));
}

// ---- Scroll to Top ----
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---- URL Params Helper ----
function getUrlParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

// ---- Number Formatting ----
function formatNumber(num) {
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

// ---- Intersection Observer for Animations ----
function initScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
  );

  document.querySelectorAll('.product-card, .feature-card, .testimonial-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
}

// ---- Initialize ----
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  Cart.updateUI();

  // Scroll to top button
  const scrollTopBtn = document.querySelector('.scroll-top');
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', scrollToTop);
  }

  // Delayed animation init
  setTimeout(initScrollAnimations, 100);
});
