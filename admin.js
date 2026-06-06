/* admin.js — Fulfillment Automation (Professional “Handle order” UI + State Engine) */

(function () {
  'use strict';

  const STORAGE_KEY = 'smarthub_admin_state';
  const STORE_KEY = 'smarthub_data';

  const defaultState = {
    settings: {
      checkout: 'Stripe + PayPal',
      shipping: '7–15 days',
      returns: '30 days',
      email: 'Automations on',
      currency: 'EUR',
      theme: 'Dark luxury'
    },
    suppliers: [
      { name: 'CJ Dropshipping', detail: 'Fast EU-friendly routing', score: 92 },
      { name: 'AliExpress', detail: 'Fallback sourcing', score: 81 },
      { name: 'Backup vendor', detail: 'Emergency stock', score: 75 }
    ],
    campaigns: [
      { name: 'Meta Prospecting', detail: 'Top-of-funnel creative test', status: 'Active' },
      { name: 'TikTok UGC', detail: 'Short-form product demos', status: 'Testing' }
    ],
    support: [
      { title: 'Open tickets', detail: '2 awaiting reply' },
      { title: 'Refund queue', detail: '1 pending approval' },
      { title: 'Win-back list', detail: '48 customers' }
    ],
    products: [],
    orders: [],
    metrics: {
      revenue: '€0.00',
      orders: 0,
      pending: 0,
      conv: '4.8%',
      roas: '3.9x'
    },
    chart7: [68, 112, 138, 98, 156, 120, 86],
    chart30: [52, 60, 58, 63, 71, 80, 78, 88, 94, 102, 98, 110],
    chart90: [40, 45, 48, 52, 50, 56, 61, 65, 64, 70, 73, 76]
  };

  const INTEGRATIONS = {
    endpoints: {
      fulfillOrder: '/api/admin/order/fulfill',
      updateStatus: '/api/admin/order/status',
      notifyCustomer: '/api/admin/order/notify'
    },
    failOpen: true
  };

  const els = {
    ordersTable: document.getElementById('orders-table'),
    chartWrap: document.getElementById('chart-wrap'),
    toast: document.getElementById('toast'),
    syncPill: document.getElementById('sync-pill'),
    searchOrder: document.getElementById('order-search'),
    btnRefresh: document.getElementById('btn-refresh'),
    btnClearOrders: document.getElementById('btn-clear-orders'),

    metricRevenue: document.getElementById('metric-revenue'),
    metricRevenueChange: document.getElementById('metric-revenue-change'),
    metricPending: document.getElementById('metric-pending'),
    metricPendingNote: document.getElementById('metric-pending-note'),
    metricConv: document.getElementById('metric-conv'),
    metricConvChange: document.getElementById('metric-conv-change'),
    metricRoas: document.getElementById('metric-roas'),
    metricRoasNote: document.getElementById('metric-roas-note'),

    weeklyRevenue: document.getElementById('weekly-revenue'),
    sessions: document.getElementById('sessions'),
    mobileShare: document.getElementById('mobile-share'),

    productsList: document.getElementById('products-list'),
    supplierGrid: document.getElementById('supplier-grid'),
    campaignsList: document.getElementById('campaigns-list'),
    supportStack: document.getElementById('support-stack'),

    settingCheckout: document.getElementById('setting-checkout'),
    settingShipping: document.getElementById('setting-shipping'),
    settingReturns: document.getElementById('setting-returns'),
    settingEmail: document.getElementById('setting-email'),
    settingCurrency: document.getElementById('setting-currency'),
    settingTheme: document.getElementById('setting-theme'),

    modal: document.getElementById('modal'),
    modalTitle: document.getElementById('modal-title'),
    modalKicker: document.getElementById('modal-kicker'),
    modalBody: document.getElementById('modal-body'),
    modalForm: document.getElementById('modal-form'),
    modalSave: document.getElementById('modal-save'),

    btnNewProduct: document.getElementById('btn-new-product'),
    btnImport: document.getElementById('btn-import'),
    btnExport: document.getElementById('btn-export'),
    btnAddProduct: document.getElementById('btn-add-product'),
    btnSyncSuppliers: document.getElementById('btn-sync-suppliers'),
    btnAddCampaign: document.getElementById('btn-add-campaign'),
    btnSendWinback: document.getElementById('btn-send-winback'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    productSearch: document.getElementById('product-search')
  };

  let state = loadState();
  let chartRange = 7;
  let productFilter = 'all';
  const styleInjected = injectActionStyles();

  function injectActionStyles() {
    if (document.getElementById('admin-row-action-style')) return false;

    const style = document.createElement('style');
    style.id = 'admin-row-action-style';
    style.textContent = `
      .action-btn-row{
        border:1px solid rgba(255,255,255,.14);
        background: rgba(255,255,255,.03);
        color:#fff;
        border-radius:999px;
        padding:8px 12px;
        font-weight:900;
        font-size:12px;
        cursor:pointer;
        transition: transform .12s ease, border-color .12s ease, background .12s ease;
        white-space:nowrap;
      }
      .action-btn-row:hover{
        transform: translateY(-1px);
        border-color: rgba(0,210,170,.35);
        background: rgba(0,210,170,.10);
      }
      .action-btn-row.primary{
        border:1px solid rgba(0,210,170,.35);
        background: rgba(0,210,170,.10);
      }
      .action-btn-row.muted{
        opacity:.55;
        cursor:not-allowed;
      }

      .admin-modal-grid{
        display:grid;
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .admin-two{
        display:grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      @media (max-width: 720px){
        .admin-two{ grid-template-columns: 1fr; }
      }

      .admin-field label{
        display:block;
        color: rgba(238,242,247,.70);
        font-weight: 900;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: .08em;
        margin-bottom: 8px;
      }
      .admin-field input,
      .admin-field select,
      .admin-field textarea{
        width:100%;
        background: rgba(255,255,255,.04);
        border: 1px solid rgba(255,255,255,.10);
        color:#fff;
        border-radius:12px;
        padding: 12px 14px;
        outline:none;
        font-weight: 800;
        font-family: inherit;
      }
      .admin-field textarea{
        resize: vertical;
        min-height: 96px;
      }

      .admin-mode-row{
        display:flex; gap:10px; flex-wrap:wrap;
      }
      .admin-pill-option{
        flex: 1 1 auto;
        min-width: 220px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.12);
        background: rgba(255,255,255,.03);
        padding: 10px 12px;
        color:#fff;
        cursor:pointer;
        font-weight: 900;
        font-size: 12px;
        transition: border-color .12s ease, background .12s ease, transform .12s ease;
        user-select:none;
      }
      .admin-pill-option:hover{
        border-color: rgba(0,210,170,.30);
        background: rgba(0,210,170,.08);
      }
      .admin-pill-option.active{
        border-color: rgba(0,210,170,.45);
        background: rgba(0,210,170,.12);
      }
    `;
    document.head.appendChild(style);
    return true;
  }

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('smarthub-admin');
    const fromStore = localStorage.getItem(STORE_KEY);

    const merged = structuredClone(defaultState);

    if (fromStore) {
      try {
        const parsedStore = JSON.parse(fromStore);
        if (Array.isArray(parsedStore.products) && parsedStore.products.length > 0) {
          merged.products = parsedStore.products;
        }
        if (parsedStore.settings && typeof parsedStore.settings === 'object') {
          merged.settings = { ...merged.settings, ...parsedStore.settings };
        }
      } catch {}
    }

    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }

    try {
      const parsed = JSON.parse(raw);

      if (parsed && typeof parsed === 'object') {
        if (parsed.settings && typeof parsed.settings === 'object') {
          merged.settings = { ...merged.settings, ...parsed.settings };
        }

        if (Array.isArray(parsed.orders)) merged.orders = parsed.orders;

        if (Array.isArray(parsed.products) && parsed.products.length > 0) merged.products = parsed.products;
        if (Array.isArray(parsed.suppliers) && parsed.suppliers.length > 0) merged.suppliers = parsed.suppliers;
        if (Array.isArray(parsed.campaigns) && parsed.campaigns.length > 0) merged.campaigns = parsed.campaigns;
        if (Array.isArray(parsed.support) && parsed.support.length > 0) merged.support = parsed.support;

        if (parsed.metrics && typeof parsed.metrics === 'object') {
          merged.metrics = { ...merged.metrics, ...parsed.metrics };
        }

        if (Array.isArray(parsed.chart7) && parsed.chart7.length) merged.chart7 = parsed.chart7;
        if (Array.isArray(parsed.chart30) && parsed.chart30.length) merged.chart30 = parsed.chart30;
        if (Array.isArray(parsed.chart90) && parsed.chart90.length) merged.chart90 = parsed.chart90;
      }

      return merged;
    } catch {
      return structuredClone(defaultState);
    }
  }

  function persistState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(STORE_KEY, JSON.stringify({
      products: state.products,
      settings: state.settings
    }));
    if (els.syncPill) els.syncPill.textContent = 'Saved locally';
  }

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(window.__adminToastTimer);
    window.__adminToastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  function money(n) {
    return `€${Number(n).toFixed(2)}`;
  }

  function normalizeStatus(status) {
    const s = String(status ?? '').trim().toLowerCase();
    if (s.includes('pending')) return 'Pending';
    if (s.includes('tracking')) return 'Tracking';
    if (s.includes('shipped')) return 'Shipped';
    if (s.includes('issue')) return 'Issue';
    if (s.includes('resolved')) return 'Resolved';
    if (!s) return 'Pending';
    return status;
  }

  function safeText(v) {
    return String(v ?? '');
  }

  function generateTrackingId() {
    return 'SH-' + Math.floor(100000 + Math.random() * 900000);
  }

  function generateFulfillmentId() {
    return 'FUL-' + Math.floor(100000 + Math.random() * 900000);
  }

  function normalizeCategory(cat) {
    return String(cat ?? '').trim().toLowerCase();
  }

  function renderChart() {
    if (!els.chartWrap) return;

    const values =
      chartRange === 7 ? state.chart7 :
      chartRange === 30 ? state.chart30 :
      state.chart90;

    if (!Array.isArray(values) || values.length === 0) return;

    const max = Math.max(...values, 1);
    els.chartWrap.innerHTML = values.map((v) => {
      const n = Number(v) || 0;
      const h = Math.max(22, Math.round((n / max) * 160));
      return `<div class="bar"><span style="height:${h}px"></span><label>${n}</label></div>`;
    }).join('');
  }

  function renderOrders() {
    if (!els.ordersTable) return;

    const orders = Array.isArray(state.orders) ? state.orders : [];
    const q = (els.searchOrder?.value || '').trim().toLowerCase();

    const filtered = q
      ? orders.filter((o) => {
          const hay = [
            o?.id,
            o?.customer,
            o?.email,
            o?.channel,
            o?.status,
            o?.item,
            o?.items,
            o?.supplier,
            o?.trackingId
          ].filter(v => v !== undefined && v !== null && v !== '').join(' ').toLowerCase();

          return hay.includes(q);
        })
      : orders;

    const header = `
      <div class="row head">
        <div>ID</div>
        <div>Customer</div>
        <div>Channel</div>
        <div>Total</div>
        <div>Status</div>
        <div>Actions</div>
      </div>
    `;

    const rows = filtered.length
      ? filtered.slice().reverse().map((o) => {
          const st = normalizeStatus(o?.status);
          const lower = st.toLowerCase();
          const statusClass =
            lower.includes('pending') ? 'pending' :
            lower.includes('tracking') ? 'pending' :
            lower.includes('shipped') ? 'shipped' :
            lower.includes('issue') ? 'issue' :
            '';

          const trackingLine = o?.trackingId
            ? `<div style="font-size:11px;color:rgba(238,242,247,.55);margin-top:4px;">Tracking: ${safeText(o.trackingId)}</div>`
            : '';

          const canHandle = st !== 'Shipped' && st !== 'Resolved';

          const actionButtons = `
            <button class="action-btn-row primary" data-action="handle-order" data-id="${safeText(o?.id)}">Handle order</button>
            <button class="action-btn-row" data-action="request-tracking" data-id="${safeText(o?.id)}">Request tracking</button>
            <button class="action-btn-row" data-action="mark-issue" data-id="${safeText(o?.id)}">Mark issue</button>
          `;

          return `
            <div class="row ${statusClass}">
              <div>${safeText(o?.id)}</div>
              <div>
                ${safeText(o?.customer)}
                <div style="font-size:11px;color:rgba(238,242,247,.55);margin-top:4px;">${safeText(o?.email)}</div>
                ${trackingLine}
              </div>
              <div>${safeText(o?.channel)}</div>
              <div>${money(o?.total ?? 0)}</div>
              <div>${st}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${canHandle ? actionButtons : `<button class="action-btn-row muted" disabled>${st}</button>`}
              </div>
            </div>
          `;
        }).join('')
      : `<div class="row" style="grid-template-columns: 1fr; text-align:center; padding:22px;">No orders found</div>`;

    els.ordersTable.innerHTML = header + rows;
  }

  function getFilteredProducts() {
    const products = Array.isArray(state.products) ? state.products : [];
    const q = (els.productSearch?.value || '').trim().toLowerCase();

    return products.filter((p) => {
      const cat = normalizeCategory(p?.cat);
      const matchesCategory = productFilter === 'all' || cat.split(/\s+/).includes(productFilter);
      const hay = [p?.name, p?.cat, p?.desc, p?.status, p?.price, p?.stock].join(' ').toLowerCase();
      const matchesSearch = !q || hay.includes(q);
      return matchesCategory && matchesSearch;
    });
  }

  function renderProducts() {
    if (!els.productsList) return;

    const products = getFilteredProducts();

    if (!products.length) {
      els.productsList.innerHTML = `<div class="support-card"><h4>No products found</h4><p>Try a different filter or add a new product.</p></div>`;
      return;
    }

    els.productsList.innerHTML = products.map((p) => `
      <div class="supplier-card">
        <div class="supplier-title">${safeText(p.name)}</div>
        <div class="supplier-detail">${safeText(p.desc)}</div>
        <div class="supplier-score">
          <span>Category: ${safeText(p.cat)}</span>
          <strong>${money(p.price)}</strong>
        </div>
        <div class="supplier-score" style="margin-top:8px;">
          <span>Stock: ${safeText(p.stock)}</span>
          <span>${safeText(p.status || 'active')}</span>
        </div>
      </div>
    `).join('');
  }

  function renderSuppliers() {
    if (!els.supplierGrid) return;
    const suppliers = Array.isArray(state.suppliers) ? state.suppliers : [];

    els.supplierGrid.innerHTML = suppliers.length
      ? suppliers.map(s => `
        <div class="supplier-card">
          <div class="supplier-title">${safeText(s.name)}</div>
          <div class="supplier-detail">${safeText(s.detail)}</div>
          <div class="supplier-score">
            <span>Reliability</span>
            <strong>${safeText(s.score)}%</strong>
          </div>
        </div>
      `).join('')
      : `<div class="supplier-card"><div class="supplier-title">No suppliers</div><div class="supplier-detail">Add supplier data to begin routing.</div></div>`;
  }

  function renderCampaigns() {
    if (!els.campaignsList) return;
    const campaigns = Array.isArray(state.campaigns) ? state.campaigns : [];

    els.campaignsList.innerHTML = campaigns.length
      ? campaigns.map(c => `
        <div class="campaign-card">
          <div>
            <strong>${safeText(c.name || c.title)}</strong><br>
            <span>${safeText(c.detail || c.description)}</span>
          </div>
          <span>${safeText(c.status || 'Active')}</span>
        </div>
      `).join('')
      : `<div class="campaign-card"><div><strong>No campaigns</strong><br><span>Create one to start running ads.</span></div></div>`;
  }

  function renderSupport() {
    if (!els.supportStack) return;
    const support = Array.isArray(state.support) ? state.support : [];

    els.supportStack.innerHTML = support.length
      ? support.map(s => `
        <div class="support-card">
          <h4>${safeText(s.title || s.name)}</h4>
          <p>${safeText(s.detail || s.description)}</p>
        </div>
      `).join('')
      : `<div class="support-card"><h4>No support items</h4><p>Add ticket or retention items to track customer care.</p></div>`;
  }

  function populateSettings() {
    const options = {
      checkout: ['Stripe + PayPal', 'Stripe only', 'PayPal only', 'Cash on delivery'],
      shipping: ['3–7 days', '7–15 days', '10–20 days'],
      returns: ['14 days', '30 days', '60 days'],
      email: ['Automations on', 'Automations off'],
      currency: ['EUR', 'USD', 'GBP'],
      theme: ['Dark luxury', 'Light clean', 'Minimal black']
    };

    const binds = [
      [els.settingCheckout, options.checkout, state.settings.checkout],
      [els.settingShipping, options.shipping, state.settings.shipping],
      [els.settingReturns, options.returns, state.settings.returns],
      [els.settingEmail, options.email, state.settings.email],
      [els.settingCurrency, options.currency, state.settings.currency],
      [els.settingTheme, options.theme, state.settings.theme]
    ];

    binds.forEach(([select, values, current]) => {
      if (!select) return;
      select.innerHTML = values.map(v => `<option value="${v}">${v}</option>`).join('');
      select.value = current && values.includes(current) ? current : values[0];
    });
  }

  function renderMetrics() {
    if (els.metricRevenue) els.metricRevenue.textContent = state?.metrics?.revenue ?? '€0.00';

    const orders = Array.isArray(state.orders) ? state.orders : [];
    const pending = orders.filter(o => normalizeStatus(o?.status) === 'Pending').length;

    if (els.metricPending) els.metricPending.textContent = String(pending);
    if (els.metricConv) els.metricConv.textContent = state?.metrics?.conv ?? '4.8%';
    if (els.metricRoas) els.metricRoas.textContent = state?.metrics?.roas ?? '3.9x';

    if (els.metricPendingNote) els.metricPendingNote.textContent = `${pending} awaiting supplier confirmation`;
    if (els.weeklyRevenue) els.weeklyRevenue.textContent = state?.metrics?.revenue ?? '€0.00';
    if (els.sessions) els.sessions.textContent = String(Math.max(orders.length * 31, 1240));
    if (els.mobileShare) els.mobileShare.textContent = '68%';
  }

  function renderAll() {
    renderChart();
    renderOrders();
    renderProducts();
    renderSuppliers();
    renderCampaigns();
    renderSupport();
    populateSettings();
    renderMetrics();
  }

  function updateOrder(orderId, mutator) {
    const orders = Array.isArray(state.orders) ? state.orders : [];
    const idx = orders.findIndex(o => String(o?.id) === String(orderId));
    if (idx === -1) return false;

    const current = orders[idx];
    const next = mutator({ ...current });
    orders[idx] = next;

    state.orders = orders;
    persistState();
    return true;
  }

  async function postJSON(url, payload) {
    if (!url) return null;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json().catch(() => ({}));
    } catch (e) {
      if (!INTEGRATIONS.failOpen) throw e;
      return { error: String(e?.message || e) };
    }
  }

  function openHandleOrderModal(order) {
    if (!els.modal || !els.modalBody || !els.modalTitle) {
      performHandleOrder(order, {
        supplier: order?.supplier || 'CJ Dropshipping',
        mode: 'tracking',
        trackingId: order?.trackingId || generateTrackingId(),
        adminNote: 'Handled fulfillment (no modal available).'
      });
      return;
    }

    const orderId = safeText(order?.id);
    const currentSupplier = safeText(order?.supplier || 'CJ Dropshipping');

    const suppliers = Array.isArray(state.suppliers) && state.suppliers.length
      ? state.suppliers
      : [{ name: 'CJ Dropshipping' }, { name: 'AliExpress' }, { name: 'Backup vendor' }];

    const supplierOptions = suppliers.map(s =>
      `<option value="${safeText(s?.name)}" ${safeText(s?.name) === currentSupplier ? 'selected' : ''}>${safeText(s?.name)}</option>`
    ).join('');

    const existingTracking = safeText(order?.trackingId || '');
    const addr = safeText(order?.address);
    const email = safeText(order?.email);
    const customer = safeText(order?.customer);
    const channel = safeText(order?.channel);
    const items = safeText(order?.items || order?.item);
    const trackingDefault = existingTracking || generateTrackingId();

    els.modalTitle.textContent = `Fulfill order: ${orderId}`;
    if (els.modalKicker) els.modalKicker.textContent = 'Select supplier + fulfillment mode';

    els.modalBody.innerHTML = `
      <div class="admin-modal-grid">
        <div class="admin-field">
          <label>Supplier</label>
          <select id="modal-supplier" required>
            ${supplierOptions}
          </select>
        </div>

        <div class="admin-field">
          <label>Fulfillment mode</label>
          <div class="admin-mode-row" role="group" aria-label="Fulfillment mode">
            <div class="admin-pill-option active" data-mode="tracking" id="mode-tracking">Generate tracking + set Tracking</div>
            <div class="admin-pill-option" data-mode="shipped" id="mode-shipped">Mark shipped (requires tracking)</div>
            <div class="admin-pill-option" data-mode="issue" id="mode-issue">Mark issue</div>
          </div>
        </div>

        <div class="admin-field" id="field-tracking">
          <label>Tracking ID</label>
          <input id="modal-tracking-id" type="text" value="${trackingDefault}" placeholder="e.g. SH-123456" />
        </div>

        <div class="admin-field">
          <label>Admin note (audit log)</label>
          <textarea id="modal-admin-note" placeholder="What did you do?"></textarea>
        </div>

        <div style="border-top:1px solid rgba(255,255,255,.10);padding-top:10px;">
          <div style="color:rgba(238,242,247,.70);font-size:12px;line-height:1.6;">
            <div><strong style="color:#fff;">Customer:</strong> ${customer}</div>
            <div><strong style="color:#fff;">Email:</strong> ${email}</div>
            <div><strong style="color:#fff;">Channel:</strong> ${channel}</div>
            <div><strong style="color:#fff;">Items:</strong> ${items}</div>
            <div><strong style="color:#fff;">Address:</strong> ${addr}</div>
          </div>
        </div>

        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
          <button type="button" class="ghost-btn" value="cancel" id="modal-cancel-fulfill">Cancel</button>
          <button type="button" class="primary-btn" id="modal-confirm-fulfill">Confirm fulfillment</button>
        </div>
      </div>
    `;

    if (typeof els.modal.showModal === 'function') els.modal.showModal();

    const pills = els.modalBody.querySelectorAll('.admin-pill-option');
    pills.forEach((p) => {
      p.addEventListener('click', () => {
        pills.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        const m = currentMode();
        if (els.modalBody.querySelector('#field-tracking')) {
          els.modalBody.querySelector('#field-tracking').style.display = m === 'issue' ? 'none' : '';
        }
      });
    });

    function currentMode() {
      const active = els.modalBody.querySelector('.admin-pill-option.active');
      return active?.dataset?.mode || 'tracking';
    }

    const cancelBtn = document.getElementById('modal-cancel-fulfill');
    const confirmBtn = document.getElementById('modal-confirm-fulfill');

    if (cancelBtn) cancelBtn.addEventListener('click', () => els.modal.close());

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        const supplier = safeText(document.getElementById('modal-supplier')?.value || currentSupplier || 'CJ Dropshipping');
        const mode = currentMode();
        const trackingId = safeText(document.getElementById('modal-tracking-id')?.value || generateTrackingId());
        const adminNote = (safeText(document.getElementById('modal-admin-note')?.value || '') || '').trim() || null;

        if ((mode === 'tracking' || mode === 'shipped') && !trackingId) {
          toast('Tracking ID required for tracking/shipped modes.');
          return;
        }

        performHandleOrder(order, {
          supplier,
          mode,
          trackingId: (mode === 'issue') ? null : trackingId,
          adminNote
        });

        els.modal.close();
      });
    }
  }

  function performHandleOrder(order, payload) {
    const orderId = safeText(order?.id);
    if (!orderId) return toast('Missing order id.');

    const mode = payload?.mode || 'tracking';
    const supplier = payload?.supplier || safeText(order?.supplier) || 'CJ Dropshipping';
    const trackingId = payload?.trackingId || null;
    const adminNote = payload?.adminNote || null;

    let newStatus = 'Tracking';
    let notifyTemplate = null;

    if (mode === 'tracking') {
      newStatus = 'Tracking';
      notifyTemplate = 'tracking';
    } else if (mode === 'shipped') {
      newStatus = 'Shipped';
      notifyTemplate = 'shipped';
    } else if (mode === 'issue') {
      newStatus = 'Issue';
      notifyTemplate = 'issue';
    }

    const fulfillment = {
      fulfillmentId: generateFulfillmentId(),
      createdAt: new Date().toISOString(),
      supplier,
      mode,
      trackingId,
      adminNote,
      source: 'admin-ui'
    };

    updateOrder(orderId, (current) => {
      return {
        ...current,
        supplier,
        status: newStatus,
        trackingId: trackingId ?? current.trackingId ?? null,
        adminNote: adminNote ?? current.adminNote ?? null,
        updatedAt: new Date().toISOString(),
        fulfillment
      };
    });

    toast(`Order ${orderId} handled: ${newStatus}`);

    const toEmail = safeText(order?.email);
    if (toEmail && notifyTemplate) {
      postJSON(INTEGRATIONS.endpoints.notifyCustomer, {
        orderId,
        toEmail,
        template: notifyTemplate,
        variables: {
          customerName: safeText(order?.customer),
          trackingId: trackingId || '',
          status: newStatus,
          supplier
        }
      });
    }

    postJSON(INTEGRATIONS.endpoints.fulfillOrder, {
      orderId,
      status: newStatus,
      trackingId,
      supplier,
      address: order?.address ?? null,
      adminNote,
      fulfillmentId: fulfillment.fulfillmentId
    });
  }

  function createBlankProduct() {
    const nextId = (Array.isArray(state.products) && state.products.length)
      ? Math.max(...state.products.map(p => Number(p.id) || 0)) + 1
      : 1;

    return {
      id: nextId,
      name: 'New product',
      cat: 'lighting',
      price: 19.99,
      stock: 10,
      status: 'active',
      desc: 'Product description',
      emoji: '📦'
    };
  }

  function openProductModal(product) {
    if (!els.modal || !els.modalBody || !els.modalTitle) return;

    const p = product || createBlankProduct();
    els.modalTitle.textContent = product ? `Edit product: ${safeText(p.name)}` : 'Add product';
    els.modalKicker.textContent = 'Product manager';

    els.modalBody.innerHTML = `
      <div class="admin-modal-grid">
        <div class="admin-two">
          <div class="admin-field">
            <label>Name</label>
            <input id="product-name" value="${safeText(p.name)}" />
          </div>
          <div class="admin-field">
            <label>Category</label>
            <select id="product-cat">
              <option value="lighting">Lighting</option>
              <option value="security">Security</option>
              <option value="automation">Automation</option>
              <option value="ai">AI</option>
            </select>
          </div>
        </div>

        <div class="admin-two">
          <div class="admin-field">
            <label>Price</label>
            <input id="product-price" type="number" step="0.01" min="0" value="${Number(p.price) || 0}" />
          </div>
          <div class="admin-field">
            <label>Stock</label>
            <input id="product-stock" type="number" step="1" min="0" value="${Number(p.stock) || 0}" />
          </div>
        </div>

        <div class="admin-field">
          <label>Description</label>
          <textarea id="product-desc">${safeText(p.desc)}</textarea>
        </div>

        <div class="admin-two">
          <div class="admin-field">
            <label>Emoji</label>
            <input id="product-emoji" value="${safeText(p.emoji || '📦')}" />
          </div>
          <div class="admin-field">
            <label>Status</label>
            <select id="product-status">
              <option value="active">active</option>
              <option value="draft">draft</option>
              <option value="archived">archived</option>
            </select>
          </div>
        </div>

        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
          <button type="button" class="ghost-btn" id="modal-cancel-product">Cancel</button>
          <button type="button" class="primary-btn" id="modal-save-product">Save product</button>
        </div>
      </div>
    `;

    const catSelect = document.getElementById('product-cat');
    const statusSelect = document.getElementById('product-status');
    if (catSelect) catSelect.value = p.cat || 'lighting';
    if (statusSelect) statusSelect.value = p.status || 'active';

    if (typeof els.modal.showModal === 'function') els.modal.showModal();

    document.getElementById('modal-cancel-product')?.addEventListener('click', () => els.modal.close());
    document.getElementById('modal-save-product')?.addEventListener('click', () => {
      const next = {
        id: p.id,
        name: safeText(document.getElementById('product-name')?.value).trim(),
        cat: safeText(document.getElementById('product-cat')?.value).trim().toLowerCase(),
        price: Number(document.getElementById('product-price')?.value),
        stock: Number(document.getElementById('product-stock')?.value),
        desc: safeText(document.getElementById('product-desc')?.value).trim(),
        emoji: safeText(document.getElementById('product-emoji')?.value).trim() || '📦',
        status: safeText(document.getElementById('product-status')?.value).trim().toLowerCase()
      };

      if (!next.name || !next.cat || !Number.isFinite(next.price) || next.price < 0 || !Number.isFinite(next.stock) || next.stock < 0) {
        toast('Please fill product fields correctly.');
        return;
      }

      const products = Array.isArray(state.products) ? [...state.products] : [];
      const idx = products.findIndex(item => Number(item.id) === Number(next.id));
      if (idx > -1) products[idx] = next;
      else products.unshift(next);

      state.products = products;
      persistState();
      renderAll();
      toast('Product saved');
      els.modal.close();
    });
  }

  function openCampaignModal() {
    if (!els.modal || !els.modalBody || !els.modalTitle) return;

    els.modalTitle.textContent = 'Add campaign';
    els.modalKicker.textContent = 'Marketing control';

    els.modalBody.innerHTML = `
      <div class="admin-modal-grid">
        <div class="admin-field">
          <label>Name</label>
          <input id="campaign-name" value="New campaign" />
        </div>
        <div class="admin-field">
          <label>Detail</label>
          <textarea id="campaign-detail">Campaign description</textarea>
        </div>
        <div class="admin-field">
          <label>Status</label>
          <select id="campaign-status">
            <option value="Active">Active</option>
            <option value="Testing">Testing</option>
            <option value="Paused">Paused</option>
          </select>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
          <button type="button" class="ghost-btn" id="modal-cancel-campaign">Cancel</button>
          <button type="button" class="primary-btn" id="modal-save-campaign">Save campaign</button>
        </div>
      </div>
    `;

    if (typeof els.modal.showModal === 'function') els.modal.showModal();

    document.getElementById('modal-cancel-campaign')?.addEventListener('click', () => els.modal.close());
    document.getElementById('modal-save-campaign')?.addEventListener('click', () => {
      const next = {
        name: safeText(document.getElementById('campaign-name')?.value).trim(),
        detail: safeText(document.getElementById('campaign-detail')?.value).trim(),
        status: safeText(document.getElementById('campaign-status')?.value).trim()
      };

      if (!next.name || !next.detail) {
        toast('Campaign needs a name and detail.');
        return;
      }

      state.campaigns = [next, ...(Array.isArray(state.campaigns) ? state.campaigns : [])];
      persistState();
      renderAll();
      toast('Campaign saved');
      els.modal.close();
    });
  }

  function saveSettingsFromUI() {
    const settings = {
      checkout: els.settingCheckout?.value || state.settings.checkout,
      shipping: els.settingShipping?.value || state.settings.shipping,
      returns: els.settingReturns?.value || state.settings.returns,
      email: els.settingEmail?.value || state.settings.email,
      currency: els.settingCurrency?.value || state.settings.currency,
      theme: els.settingTheme?.value || state.settings.theme
    };

    state.settings = settings;
    persistState();
    renderAll();
    toast('Settings saved');
  }

  function exportData() {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smarthub-admin-export.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported data');
  }

  function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const next = structuredClone(defaultState);

          if (parsed.settings && typeof parsed.settings === 'object') next.settings = { ...next.settings, ...parsed.settings };
          if (Array.isArray(parsed.orders)) next.orders = parsed.orders;
          if (Array.isArray(parsed.products)) next.products = parsed.products;
          if (Array.isArray(parsed.suppliers)) next.suppliers = parsed.suppliers;
          if (Array.isArray(parsed.campaigns)) next.campaigns = parsed.campaigns;
          if (Array.isArray(parsed.support)) next.support = parsed.support;
          if (parsed.metrics && typeof parsed.metrics === 'object') next.metrics = { ...next.metrics, ...parsed.metrics };

          state = next;
          persistState();
          renderAll();
          toast('Data imported');
        } catch {
          toast('Invalid import file');
        }
      };
      reader.readAsText(file);
    });
    input.click();
  }

  function syncSuppliers() {
    state.suppliers = Array.isArray(state.suppliers) ? state.suppliers : defaultState.suppliers;
    renderSuppliers();
    persistState();
    toast('Suppliers synced');
  }

  function sendWinback() {
    toast('Win-back campaign queued');
  }

  function bindSettings() {
    [els.settingCheckout, els.settingShipping, els.settingReturns, els.settingEmail, els.settingCurrency, els.settingTheme].forEach(select => {
      if (!select) return;
      select.addEventListener('change', saveSettingsFromUI);
    });
  }

  function bindProductFilters() {
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(p => p.classList.remove('active'));
        chip.classList.add('active');
        productFilter = chip.dataset.cat || 'all';
        renderProducts();
      });
    });
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const action = btn.getAttribute('data-action');
      const orderId = btn.getAttribute('data-id');
      if (!action || !orderId) return;

      const order = (Array.isArray(state.orders) ? state.orders : []).find(o => String(o?.id) === String(orderId));
      if (!order) {
        toast('Order not found.');
        return;
      }

      e.preventDefault();

      if (action === 'handle-order') return openHandleOrderModal(order);
      if (action === 'request-tracking') return performHandleOrder(order, { supplier: order?.supplier || 'CJ Dropshipping', mode: 'tracking', trackingId: order?.trackingId || generateTrackingId(), adminNote: 'Tracking requested.' });
      if (action === 'mark-issue') return performHandleOrder(order, { supplier: order?.supplier || 'CJ Dropshipping', mode: 'issue', trackingId: null, adminNote: 'Issue marked by admin.' });
      if (action === 'mark-shipped') return performHandleOrder(order, { supplier: order?.supplier || 'CJ Dropshipping', mode: 'shipped', trackingId: order?.trackingId || generateTrackingId(), adminNote: 'Shipped marked by admin.' });
    });

    if (els.btnClearOrders) {
      els.btnClearOrders.addEventListener('click', () => {
        if (els.searchOrder) els.searchOrder.value = '';
        renderOrders();
        toast('Orders filter cleared');
      });
    }

    if (els.searchOrder) {
      els.searchOrder.addEventListener('input', () => renderOrders());
    }

    if (els.productSearch) {
      els.productSearch.addEventListener('input', () => renderProducts());
    }

    if (els.btnRefresh) {
      els.btnRefresh.addEventListener('click', () => {
        state = loadState();
        renderAll();
        toast('Dashboard refreshed');
      });
    }

    if (els.btnNewProduct) els.btnNewProduct.addEventListener('click', () => openProductModal(null));
    if (els.btnAddProduct) els.btnAddProduct.addEventListener('click', () => openProductModal(null));
    if (els.btnImport) els.btnImport.addEventListener('click', importData);
    if (els.btnExport) els.btnExport.addEventListener('click', exportData);
    if (els.btnSyncSuppliers) els.btnSyncSuppliers.addEventListener('click', syncSuppliers);
    if (els.btnAddCampaign) els.btnAddCampaign.addEventListener('click', openCampaignModal);
    if (els.btnSendWinback) els.btnSendWinback.addEventListener('click', sendWinback);
    if (els.btnSaveSettings) els.btnSaveSettings.addEventListener('click', saveSettingsFromUI);

    document.querySelectorAll('.mini-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        chartRange = parseInt(pill.dataset.range, 10) || 7;
        document.querySelectorAll('.mini-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        renderChart();
      });
    });

    bindSettings();
    bindProductFilters();
  }

  function automationTick() {
    const orders = Array.isArray(state.orders) ? state.orders : [];
    const now = Date.now();

    let changed = false;
    for (const o of orders) {
      const st = normalizeStatus(o?.status);
      if (st !== 'Pending') continue;

      const sourceDate = o?.updatedAt || o?.createdAt;
      if (!sourceDate) continue;

      const t = Date.parse(sourceDate);
      if (Number.isNaN(t)) continue;

      const ageMin = (now - t) / 60000;
      if (ageMin >= 5 && !o?.autoNudged) {
        o.autoNudged = true;
        o.adminNote = (safeText(o.adminNote) ? safeText(o.adminNote) + '\n' : '') + `Auto reminder: consider handling order after ${ageMin.toFixed(1)} min.`;
        changed = true;
      }
    }

    if (changed) {
      state.orders = orders;
      persistState();
      renderAll();
      toast('Automation tick applied');
    }
  }

  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY && e.key !== STORE_KEY) return;
    state = loadState();
    renderAll();
    toast('Orders updated');
  });

  renderAll();
  bindEvents();
  setInterval(() => {
    try { automationTick(); } catch {}
  }, 15000);

})();