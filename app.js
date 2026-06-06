/* app.js — Complete, Self-Contained Event Delegation & Checkout Architecture */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const nav = document.getElementById('nav');
  const overlay = document.getElementById('overlay');
  const drawer = document.getElementById('drawer');
  const cartCount = document.getElementById('cart-count');
  const drawerBody = document.getElementById('drawer-body');
  const drawerFoot = document.getElementById('drawer-foot');
  const cartTotal = document.getElementById('cart-total');
  const toast = document.getElementById('toast');

  const cartToggleBtn = document.getElementById('cart-toggle-btn');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const searchToggleBtn = document.getElementById('search-toggle-btn');
  const newsletterSubmitBtn = document.getElementById('newsletter-submit-btn');
  const productGrid = document.getElementById('product-grid');
  const featuredButton = document.querySelector('.hero-featured .add-to-cart-btn');

  let cart = [];
  let toastTimer = null;

  if (!overlay || !drawer || !cartCount || !drawerBody || !drawerFoot || !cartTotal || !toast) {
    console.error('Critical UI elements missing from DOM.');
    return;
  }

  function injectCheckoutModal() {
    if (document.getElementById('checkout-modal')) return;

    const style = document.createElement('style');
    style.textContent = `
      #checkout-modal {
        background: #0b0e13;
        border: 1px solid #1e2430;
        border-radius: 12px;
        color: #fff;
        padding: 32px;
        max-width: 440px;
        width: 90%;
        margin: auto;
        box-shadow: 0 20px 40px rgba(0,0,0,0.8);
      }
      #checkout-modal::backdrop {
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(6px);
      }
      #checkout-modal h2 { margin: 0 0 24px 0; color: #00d2aa; font-weight: 500; letter-spacing: -0.5px; }
      .co-field { margin-bottom: 20px; }
      .co-field label { display: block; font-size: 11px; color: #888; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px; }
      .co-field input { width: 100%; background: #12161d; border: 1px solid #1e2430; color: #fff; padding: 12px; border-radius: 6px; box-sizing: border-box; font-family: inherit; transition: 0.2s; }
      .co-field input:focus { border-color: #00d2aa; outline: none; box-shadow: 0 0 0 1px #00d2aa; }
      .co-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 32px; }
      .co-btn { background: transparent; color: #fff; border: 1px solid #1e2430; padding: 10px 20px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-family: inherit; }
      .co-btn:hover { background: #1e2430; }
      .co-btn.primary { background: #00d2aa; color: #000; border: none; font-weight: 600; }
      .co-btn.primary:hover { background: #00b391; }
    `;
    document.head.appendChild(style);

    const dialog = document.createElement('dialog');
    dialog.id = 'checkout-modal';
    dialog.innerHTML = `
      <h2>Secure Checkout</h2>
      <form id="checkout-form">
        <div class="co-field">
          <label>Full Name</label>
          <input type="text" name="name" required placeholder="Marcus Vance">
        </div>
        <div class="co-field">
          <label>Email Address</label>
          <input type="email" name="email" required placeholder="marcus@example.com">
        </div>
        <div class="co-field">
          <label>Shipping Address</label>
          <input type="text" name="address" required placeholder="123 Luxury Lane, Oslo">
        </div>
        <div class="co-field">
          <label>Card Details (Mock)</label>
          <input type="text" placeholder="•••• •••• •••• 4242" disabled style="opacity: 0.4; cursor: not-allowed;">
        </div>
        <div class="co-actions">
          <button type="button" class="co-btn" id="co-cancel">Cancel</button>
          <button type="submit" class="co-btn primary">Confirm Order</button>
        </div>
      </form>
    `;
    document.body.appendChild(dialog);

    document.getElementById('co-cancel').addEventListener('click', () => dialog.close());
    document.getElementById('checkout-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      processCheckout({
        name: formData.get('name'),
        email: formData.get('email'),
        address: formData.get('address')
      });
      dialog.close();
      e.target.reset();
    });
  }

  injectCheckoutModal();

  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
  }

  function openCart() {
    document.body.classList.add('lock');
    overlay.classList.add('open');
    drawer.classList.add('open');
  }

  function closeCart() {
    document.body.classList.remove('lock');
    overlay.classList.remove('open');
    drawer.classList.remove('open');
  }

  if (cartToggleBtn) cartToggleBtn.addEventListener('click', openCart);
  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
  if (overlay) overlay.addEventListener('click', closeCart);

  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 10);
    });
  }

  if (searchToggleBtn) {
    searchToggleBtn.addEventListener('click', () => {
      showToast('Search engine ready for product filtering.');
    });
  }

  function money(n) {
    return `€${Number(n).toFixed(2)}`;
  }

  function normalizeCategory(cat) {
    return String(cat ?? '').trim().toLowerCase();
  }

  function getStoreProducts() {
    if (window.Store && typeof window.Store.getProducts === 'function') {
      return window.Store.getProducts();
    }
    return [];
  }

  function renderProductGrid() {
    if (!productGrid) return;

    const products = getStoreProducts();
    if (!products.length) return;

    productGrid.innerHTML = products.map((product, index) => {
      const badgeClass = index === 0 ? 'hot' : (index === 1 ? 'new' : '');
      const badgeText = index === 0 ? 'Best seller' : (index === 1 ? 'New' : '');
      const cats = normalizeCategory(product.cat);
      const stars = '★★★★★';
      const badgeHtml = badgeClass ? `<span class="badge ${badgeClass}">${badgeText}</span>` : '';

      return `
        <article class="product-card" data-cat="${cats}">
          <div class="product-image">
            ${badgeHtml}
            <div class="product-icon">${product.emoji || '📦'}</div>
          </div>
          <div class="product-body">
            <div class="product-rating">${stars}</div>
            <h3>${product.name}</h3>
            <p>${product.desc || ''}</p>
            <div class="product-footer">
              <strong>${money(product.price)}</strong>
              <button aria-label="Add ${product.name} to cart" class="add-to-cart-btn" data-name="${product.name}" data-price="${product.price}" data-emoji="${product.emoji || '📦'}">+</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function addCart(name, price, emoji) {
    const existing = cart.find(item => item.name === name);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ name, price: parseFloat(price), emoji, quantity: 1 });
    }

    renderCartUI();
    showToast(`${name} added to cart.`);
  }

  function removeItem(index) {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= cart.length) return;

    const removedItem = cart[idx];
    if (removedItem.quantity > 1) {
      removedItem.quantity -= 1;
    } else {
      cart.splice(idx, 1);
    }

    renderCartUI();
    if (removedItem) {
      showToast(`Removed ${removedItem.name} from cart.`);
    }
  }

  function renderCartUI() {
    const itemCount = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
    cartCount.textContent = itemCount;

    if (cart.length === 0) {
      drawerBody.innerHTML = `
        <div class="empty-cart">
          <div>🛒</div>
          <p>Your cart is empty</p>
        </div>
      `;
      drawerFoot.style.display = 'none';
      cartTotal.textContent = '€0.00';
      return;
    }

    drawerBody.innerHTML = cart.map((item, index) => `
      <div class="cart-item">
        <div class="ci-img">${item.emoji || '📦'}</div>
        <div class="ci-details">
          <div class="ci-name">${item.name}</div>
          <div class="ci-price">${money(item.price)}</div>
          <div class="ci-qty">Qty: ${item.quantity || 1}</div>
        </div>
        <button class="ci-remove" data-remove-id="${index}" aria-label="Remove item">✕</button>
      </div>
    `).join('');

    const totalSum = cart.reduce((acc, current) => acc + (parseFloat(current.price) * (current.quantity || 1)), 0);
    cartTotal.textContent = money(totalSum);
    drawerFoot.style.display = 'block';
  }

  function processCheckout(customerData) {
    if (cart.length === 0) return;

    const totalSum = cart.reduce((acc, current) => acc + (current.price * (current.quantity || 1)), 0);
    const trackingId = 'SH-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = {
      id: trackingId,
      customer: customerData.name,
      email: customerData.email,
      address: customerData.address,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      total: totalSum,
      status: 'Pending',
      channel: 'Direct',
      supplier: 'CJ Dropshipping',
      items: cart.map(i => `${i.name}${i.quantity > 1 ? ` x${i.quantity}` : ''}`).join(', '),
      item: cart[0].name,
      quantity: cart.reduce((acc, current) => acc + (current.quantity || 1), 0),
      updatedAt: new Date().toISOString()
    };

    try {
      const rawState = localStorage.getItem('smarthub_admin_state');
      const adminState = rawState ? JSON.parse(rawState) : {
        orders: [],
        metrics: { revenue: '€0.00', orders: 0, pending: 0, conv: '4.8%', roas: '3.9x' },
        products: [],
        campaigns: [],
        support: [],
        suppliers: [],
        settings: {}
      };

      if (!adminState.orders) adminState.orders = [];
      adminState.orders.unshift(newOrder);

      if (!adminState.metrics) adminState.metrics = { revenue: '€0.00', orders: 0, pending: 0, conv: '4.8%', roas: '3.9x' };
      const currentRev = parseFloat(String(adminState.metrics.revenue).replace(/[^0-9.]/g, '')) || 0;
      const newRev = currentRev + totalSum;
      adminState.metrics.revenue = `€${newRev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      adminState.metrics.orders = (parseInt(adminState.metrics.orders, 10) || 0) + 1;

      localStorage.setItem('smarthub_admin_state', JSON.stringify(adminState));
    } catch (err) {
      console.error('Admin synchronization pipeline failed:', err);
    }

    showToast(`Order ${trackingId} confirmed for ${customerData.name}!`);
    cart = [];
    renderCartUI();
    closeCart();
  }

  function applyFilter(category, element) {
    const filter = normalizeCategory(category);

    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.remove('active'));
    document.querySelectorAll('.navigation-chip').forEach(chip => chip.classList.remove('active'));

    if (element) element.classList.add('active');

    const cards = document.querySelectorAll('.product-card');
    cards.forEach((card) => {
      const cardCats = normalizeCategory(card.dataset.cat);
      const show = filter === 'all' || cardCats.split(/\s+/).includes(filter);
      card.classList.toggle('hidden', !show);
    });

    showToast(filter === 'all' ? 'Showing all products' : `Filtering products by: ${filter}`);
  }

  if (newsletterSubmitBtn) {
    newsletterSubmitBtn.addEventListener('click', function () {
      const input = document.getElementById('newsletter-input');
      if (!input || !input.value.includes('@')) {
        if (input) {
          input.style.borderColor = '#ff6b6b';
          setTimeout(() => input.style.borderColor = '', 1200);
        }
        showToast('Please enter a valid email');
        return;
      }
      this.textContent = 'Joined';
      this.disabled = true;
      input.value = '';
      showToast('You are on the list');
    });
  }

  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.add-to-cart-btn');
    if (addBtn) {
      const { name, price, emoji } = addBtn.dataset;
      addCart(name, price, emoji);
      return;
    }

    const removeBtn = e.target.closest('.ci-remove');
    if (removeBtn) {
      const removeId = removeBtn.dataset.removeId;
      removeItem(removeId);
      return;
    }

    const checkoutBtn = e.target.closest('.checkout-btn');
    if (checkoutBtn) {
      if (cart.length === 0) return showToast('Cart is empty.');
      const modal = document.getElementById('checkout-modal');
      if (modal && typeof modal.showModal === 'function') modal.showModal();
      return;
    }

    const filterChip = e.target.closest('.filter-chip');
    if (filterChip) {
      applyFilter(filterChip.dataset.filter, filterChip);
      return;
    }

    const navChip = e.target.closest('.navigation-chip');
    if (navChip) {
      applyFilter(navChip.dataset.filter, navChip);
      return;
    }
  });

  // Wait for the async API layer to boot before rendering the storefront grid
  document.addEventListener('StoreReady', () => {
    renderProductGrid();
  });

  // Render the cart instantly from local state
  renderCartUI();
});