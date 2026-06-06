/* store.js — Asynchronous Global Data Hub & API Bridge */
(function () {
  'use strict';

  // The local fallback key is maintained only for offline resilience/caching
  const CACHE_KEY = 'smarthub_data_cache';

  // API Configuration Layer (Ready for Supabase/Vercel endpoints)
  const API = {
    endpoints: {
      getProducts: '/api/products',
      updateProduct: '/api/products/update',
      getSettings: '/api/settings'
    },
    
    // Staging Simulation: Replaces instant local writes with network-realistic promises
    async fetchStagingData() {
      return new Promise(resolve => {
        setTimeout(() => {
          resolve({
            products: [
              { id: 1, name: 'AI Smart Bulb RGB WiFi', cat: 'lighting ai', price: 24.99, stock: 84, status: 'active', desc: 'Smart lighting', emoji: '💡' },
              { id: 2, name: 'Smart Security Cam', cat: 'security ai', price: 89.99, stock: 12, status: 'active', desc: '4K AI camera', emoji: '📷' },
              { id: 3, name: 'Smart Plug Energy Monitor', cat: 'automation', price: 14.99, stock: 56, status: 'active', desc: 'Control devices remotely and track usage', emoji: '🔌' },
              { id: 4, name: 'Smart LED Strip 5M', cat: 'lighting', price: 29.99, stock: 44, status: 'active', desc: 'Ambient lighting with app control', emoji: '✨' },
              { id: 5, name: 'Smart Video Doorbell', cat: 'security ai', price: 69.99, stock: 18, status: 'active', desc: 'Motion alerts and live monitoring', emoji: '🔔' },
              { id: 6, name: 'Smart Thermostat AI', cat: 'automation ai', price: 79.99, stock: 22, status: 'active', desc: 'Energy-saving automation with scheduling', emoji: '🌡️' }
            ],
            settings: { checkout: 'Stripe + PayPal', currency: 'EUR' }
          });
        }, 300); // 300ms network latency simulation
      });
    }
  };

  const Store = {
    data: { products: [], settings: {} },
    isLoaded: false,

    async init() {
      try {
        // In production, this will be: const response = await fetch(API.endpoints.getProducts);
        const serverData = await API.fetchStagingData();
        
        this.data.products = serverData.products.map((p, idx) => this.normalizeProduct(p, idx + 1)).filter(Boolean);
        this.data.settings = serverData.settings || { checkout: 'Stripe', currency: 'EUR' };
        
        this.isLoaded = true;
        this.cacheLocal(); // Cache for instant loads on refresh
        return this.data;
      } catch (error) {
        console.error("API Connection Failed. Falling back to cache.", error);
        return this.loadFromCache();
      }
    },

    cacheLocal() {
      localStorage.setItem(CACHE_KEY, JSON.stringify(this.data));
    },

    loadFromCache() {
      const saved = localStorage.getItem(CACHE_KEY);
      if (saved) {
        try {
          this.data = JSON.parse(saved);
          this.isLoaded = true;
        } catch {
          this.data = { products: [], settings: {} };
        }
      }
      return this.data;
    },

    normalizeProduct(product, fallbackId) {
      if (!product || typeof product !== 'object') return null;

      const id = Number(product.id ?? fallbackId);
      const name = String(product.name ?? '').trim();
      const cat = String(product.cat ?? '').trim().toLowerCase();
      const price = Number(product.price);
      const stock = Number(product.stock);
      const status = String(product.status ?? 'active').trim().toLowerCase();
      const desc = String(product.desc ?? '').trim();
      const emoji = String(product.emoji ?? '📦').trim();

      if (!id || !name || !cat || !Number.isFinite(price) || price < 0 || !Number.isFinite(stock) || stock < 0) return null;

      return { id, name, cat, price, stock, status, desc, emoji };
    },

    async updateProduct(id, newValues) {
      const idx = this.data.products.findIndex(p => Number(p.id) === Number(id));
      if (idx > -1) {
        const next = { ...this.data.products[idx], ...newValues };
        const normalized = this.normalizeProduct(next, this.data.products[idx].id);
        if (!normalized) return false;

        // Optimistic UI Update
        this.data.products[idx] = normalized;
        this.cacheLocal();

        // Push to server
        try {
          // Production: await fetch(API.endpoints.updateProduct, { method: 'POST', body: JSON.stringify(normalized) });
          console.log(`[API Mock] Product ${id} updated on server.`);
          return true;
        } catch (error) {
          console.error("Failed to sync update to server", error);
          return false;
        }
      }
      return false;
    },

    getProducts() {
      return Array.isArray(this.data.products) ? this.data.products : [];
    },

    getProduct(id) {
      return this.getProducts().find(p => Number(p.id) === Number(id)) || null;
    }
  };

  window.Store = Store;
  
  // Expose an event when the store finishes its async boot
  Store.init().then(() => {
    document.dispatchEvent(new Event('StoreReady'));
  });

})();