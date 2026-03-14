/* ============================================
   DROPSHIP EMPIRE - Automation Engine
   Auto pricing, descriptions, stock management
   ============================================ */

const Automation = {
  // ---- Auto Pricing ----
  config: JSON.parse(localStorage.getItem('dropship_config') || JSON.stringify({
    marginMultiplier: 2.5,
    minMargin: 1.8,
    maxMargin: 4.0,
    currency: 'EUR',
    freeShippingThreshold: 50,
    shippingCost: 4.99,
    autoRotateFeatured: true,
    rotateIntervalHours: 24
  })),

  saveConfig() {
    localStorage.setItem('dropship_config', JSON.stringify(this.config));
  },

  // Calculate sell price from cost price
  calculateSellPrice(costPrice, category = 'general') {
    const categoryMultipliers = {
      tech: 2.2,
      mode: 3.0,
      maison: 2.5,
      sport: 2.8,
      general: this.config.marginMultiplier
    };
    const multiplier = categoryMultipliers[category] || this.config.marginMultiplier;
    const price = costPrice * multiplier;
    // Round to .99
    return Math.floor(price) + 0.99;
  },

  // Calculate shipping
  calculateShipping(subtotal) {
    return subtotal >= this.config.freeShippingThreshold ? 0 : this.config.shippingCost;
  },

  // ---- Auto Description Generator ----
  generateDescription(product) {
    const templates = [
      `${product.name} - Découvrez notre ${product.name.toLowerCase()}, un produit de qualité premium à un prix imbattable. ${product.features ? product.features.join(', ') + '.' : ''} Livraison rapide et satisfait ou remboursé.`,
      `Profitez de ${product.name} au meilleur prix. ${product.features ? 'Caractéristiques : ' + product.features.join(' | ') + '.' : ''} L'accessoire indispensable pour votre quotidien.`,
      `${product.name} - Qualité professionnelle à prix accessible. ${product.features ? product.features.slice(0, 2).join(' et ') + '.' : ''} Rejoignez nos ${formatNumber(product.sold || 1000)}+ clients satisfaits.`
    ];
    return templates[Math.floor(Math.random() * templates.length)];
  },

  // ---- Auto SEO Tags Generator ----
  generateSEOTags(product) {
    const keywords = [
      product.name.toLowerCase(),
      product.category,
      'acheter ' + product.name.toLowerCase(),
      product.name.toLowerCase() + ' pas cher',
      product.name.toLowerCase() + ' prix',
      'meilleur ' + product.name.toLowerCase(),
      ...(product.features || []).map(f => f.toLowerCase())
    ];

    return {
      title: `${product.name} - Livraison Gratuite | DropShip Empire`,
      description: `${product.name} à seulement ${product.price}€ au lieu de ${product.originalPrice}€. ${product.features ? product.features[0] + '. ' : ''}Livraison gratuite dès 50€. Satisfait ou remboursé.`,
      keywords: keywords.join(', '),
      ogTitle: `${product.name} | -${Math.round((1 - product.price / product.originalPrice) * 100)}%`,
      ogDescription: `Offre spéciale : ${product.name} à ${product.price}€. ${product.reviews} avis clients, ${product.rating}★`,
      schemaOrg: {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "description": product.description,
        "image": product.images[0],
        "offers": {
          "@type": "Offer",
          "price": product.price,
          "priceCurrency": "EUR",
          "availability": product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": product.rating,
          "reviewCount": product.reviews
        }
      }
    };
  },

  // ---- Auto Featured Products Rotation ----
  getFeaturedProducts(count = 8) {
    const lastRotation = localStorage.getItem('dropship_lastRotation');
    const now = Date.now();
    const rotateInterval = this.config.rotateIntervalHours * 3600000;

    let featuredIds = JSON.parse(localStorage.getItem('dropship_featured') || '[]');

    if (!lastRotation || (now - parseInt(lastRotation)) > rotateInterval || featuredIds.length === 0) {
      // Rotate: pick products based on score
      const scored = PRODUCTS.map(p => ({
        ...p,
        score: (p.rating * 10) + (p.sold / 100) + (p.badge === 'hot' ? 50 : 0) + (p.badge === 'new' ? 30 : 0) + Math.random() * 20
      }));
      scored.sort((a, b) => b.score - a.score);
      featuredIds = scored.slice(0, count).map(p => p.id);
      localStorage.setItem('dropship_featured', JSON.stringify(featuredIds));
      localStorage.setItem('dropship_lastRotation', now.toString());
    }

    return featuredIds.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
  },

  // ---- Auto Stock Status ----
  getStockStatus(product) {
    // Simulate stock levels
    const baseStock = Math.max(5, Math.floor(100 - (product.sold || 0) / 100));
    if (baseStock < 10) return { status: 'low', text: `Plus que ${baseStock} en stock !`, color: 'var(--danger)' };
    if (baseStock < 30) return { status: 'medium', text: 'Stock limité', color: 'var(--warning)' };
    return { status: 'available', text: 'En stock', color: 'var(--success)' };
  },

  // ---- Auto Order Processing ----
  processOrder(orderData) {
    const order = {
      id: 'ORD-' + Date.now().toString(36).toUpperCase(),
      date: new Date().toISOString(),
      status: 'pending',
      items: Cart.items.map(item => ({...item})),
      subtotal: Cart.getTotal(),
      shipping: this.calculateShipping(Cart.getTotal()),
      total: Cart.getTotal() + this.calculateShipping(Cart.getTotal()),
      customer: orderData,
      timeline: [
        { status: 'pending', date: new Date().toISOString(), label: 'Commande reçue' }
      ]
    };

    // Save order
    const orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]');
    orders.push(order);
    localStorage.setItem('dropship_orders', JSON.stringify(orders));

    // Clear cart
    Cart.clear();

    return order;
  },

  // ---- Auto Simulate Order Fulfillment ----
  simulateFulfillment(orderId) {
    const orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]');
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const timeline = [
      { status: 'confirmed', delay: 1, label: 'Commande confirmée' },
      { status: 'processing', delay: 2, label: 'En cours de préparation' },
      { status: 'shipped', delay: 4, label: 'Expédiée' },
      { status: 'delivered', delay: 10, label: 'Livrée' }
    ];

    // Auto-advance order status
    const currentIndex = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'].indexOf(order.status);
    if (currentIndex < 4) {
      const next = timeline[currentIndex];
      order.status = next.status;
      order.timeline.push({
        status: next.status,
        date: new Date().toISOString(),
        label: next.label
      });
      localStorage.setItem('dropship_orders', JSON.stringify(orders));
    }

    return order;
  },

  // ---- Import Products from CSV/JSON ----
  importProducts(data, format = 'json') {
    let newProducts = [];
    
    if (format === 'json') {
      newProducts = Array.isArray(data) ? data : [data];
    } else if (format === 'csv') {
      const lines = data.split('\n');
      const headers = lines[0].split(',').map(h => h.trim());
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map(v => v.trim());
        if (vals.length < 3) continue;
        const product = {};
        headers.forEach((h, idx) => { product[h] = vals[idx]; });
        newProducts.push(product);
      }
    }

    // Enrich and add
    const maxId = Math.max(...PRODUCTS.map(p => p.id));
    newProducts.forEach((p, i) => {
      const enriched = {
        id: maxId + i + 1,
        name: p.name || 'Produit Importé',
        slug: (p.name || 'produit-importe').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: p.category || 'tech',
        price: this.calculateSellPrice(parseFloat(p.costPrice || p.price || 10), p.category),
        originalPrice: parseFloat(p.originalPrice || 0) || this.calculateSellPrice(parseFloat(p.costPrice || p.price || 10), p.category) * 1.8,
        images: p.images || ['https://via.placeholder.com/600'],
        description: p.description || this.generateDescription(p),
        features: p.features || [],
        rating: parseFloat(p.rating) || (4 + Math.random() * 0.9).toFixed(1),
        reviews: parseInt(p.reviews) || Math.floor(Math.random() * 2000 + 100),
        sold: parseInt(p.sold) || Math.floor(Math.random() * 3000 + 500),
        badge: p.badge || null,
        variants: p.variants || {},
        inStock: true
      };
      PRODUCTS.push(enriched);
    });

    // Save to localStorage
    localStorage.setItem('dropship_custom_products', JSON.stringify(PRODUCTS.filter(p => p.id > 20)));
    
    return newProducts.length;
  },

  // ---- Analytics Tracking ----
  trackEvent(event, data = {}) {
    const analytics = JSON.parse(localStorage.getItem('dropship_analytics') || '[]');
    analytics.push({
      event,
      data,
      timestamp: new Date().toISOString(),
      page: window.location.pathname
    });
    // Keep last 1000 events
    if (analytics.length > 1000) analytics.splice(0, analytics.length - 1000);
    localStorage.setItem('dropship_analytics', JSON.stringify(analytics));
  },

  // ---- Analytics Summary ----
  getAnalyticsSummary() {
    const analytics = JSON.parse(localStorage.getItem('dropship_analytics') || '[]');
    const orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]');
    const today = new Date().toISOString().split('T')[0];

    return {
      totalOrders: orders.length,
      totalRevenue: orders.reduce((sum, o) => sum + o.total, 0),
      todayOrders: orders.filter(o => o.date.startsWith(today)).length,
      todayRevenue: orders.filter(o => o.date.startsWith(today)).reduce((sum, o) => sum + o.total, 0),
      totalPageViews: analytics.filter(a => a.event === 'pageview').length,
      totalAddToCart: analytics.filter(a => a.event === 'add_to_cart').length,
      conversionRate: orders.length > 0 ? ((orders.length / Math.max(1, analytics.filter(a => a.event === 'pageview').length)) * 100).toFixed(1) : '0.0',
      topProducts: this.getTopProducts(orders),
      recentOrders: orders.slice(-10).reverse()
    };
  },

  getTopProducts(orders) {
    const productCounts = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        productCounts[item.id] = (productCounts[item.id] || 0) + item.quantity;
      });
    });
    return Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({
        product: PRODUCTS.find(p => p.id === parseInt(id)),
        count
      }));
  }
};

// Load custom products from localStorage
(function loadCustomProducts() {
  const custom = JSON.parse(localStorage.getItem('dropship_custom_products') || '[]');
  custom.forEach(p => {
    if (!PRODUCTS.find(existing => existing.id === p.id)) {
      PRODUCTS.push(p);
    }
  });
})();
