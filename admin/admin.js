/* ============================================
   DROPSHIP EMPIRE - Admin Dashboard Logic
   ============================================ */

// ---- Tab Navigation ----
function switchTab(tabName, linkEl) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.sidebar__link').forEach(l => l.classList.remove('active'));

  const tab = document.getElementById(`tab-${tabName}`);
  if (tab) tab.classList.add('active');
  if (linkEl) linkEl.classList.add('active');

  const titles = { dashboard: 'Dashboard', products: 'Produits', orders: 'Commandes', import: 'Import Auto', settings: 'Paramètres' };
  document.getElementById('pageTitle').textContent = titles[tabName] || tabName;

  // Refresh data
  if (tabName === 'dashboard') loadDashboard();
  if (tabName === 'products') loadProducts();
  if (tabName === 'orders') loadOrders();
  if (tabName === 'settings') loadSettings();

  // Close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');
}

// ---- Sidebar Toggle ----
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ---- Dashboard ----
function loadDashboard() {
  const analytics = Automation.getAnalyticsSummary();

  document.getElementById('totalRevenue').textContent = analytics.totalRevenue.toFixed(2) + '€';
  document.getElementById('totalOrders').textContent = analytics.totalOrders;
  document.getElementById('totalProducts').textContent = PRODUCTS.length;
  document.getElementById('totalViews').textContent = analytics.totalPageViews;

  // Recent orders
  const ordersHTML = analytics.recentOrders.length > 0
    ? analytics.recentOrders.slice(0, 5).map(o => `
      <div class="order-item">
        <div class="order-item__info">
          <span class="order-item__id">${o.id}</span>
          <span class="order-item__date">${new Date(o.date).toLocaleDateString('fr-FR')}</span>
        </div>
        <span class="status-badge status-badge--${o.status}">${getStatusLabel(o.status)}</span>
        <span class="order-item__total">${o.total.toFixed(2)}€</span>
      </div>
    `).join('')
    : '<p style="color:var(--text-muted);padding:var(--space-md)">Aucune commande</p>';
  document.getElementById('recentOrdersList').innerHTML = ordersHTML;

  // Top products
  const topHTML = analytics.topProducts.length > 0
    ? analytics.topProducts.map((tp, i) => `
      <div class="top-product">
        <div class="top-product__rank">${i + 1}</div>
        <span class="top-product__name">${tp.product ? tp.product.name : 'Produit inconnu'}</span>
        <span class="top-product__count">${tp.count} vendus</span>
      </div>
    `).join('')
    : '<p style="color:var(--text-muted);padding:var(--space-md)">Aucune vente</p>';
  document.getElementById('topProductsList').innerHTML = topHTML;
}

// ---- Products Management ----
let editingProductId = null;

function loadProducts() {
  const searchQuery = (document.getElementById('productSearch')?.value || '').toLowerCase();
  const filtered = PRODUCTS.filter(p => 
    !searchQuery || p.name.toLowerCase().includes(searchQuery) || p.category.includes(searchQuery)
  );

  document.getElementById('productsTableBody').innerHTML = filtered.map(p => {
    const stock = Automation.getStockStatus(p);
    return `
      <tr>
        <td><img src="${p.images[0]}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/50'"></td>
        <td><strong>${p.name}</strong></td>
        <td>${getCategoryName(p.category)}</td>
        <td style="color:var(--accent-secondary);font-weight:600">${p.price.toFixed(2)}€</td>
        <td style="text-decoration:line-through;color:var(--text-muted)">${p.originalPrice.toFixed(2)}€</td>
        <td><span style="color:${stock.color}">${stock.text}</span></td>
        <td>
          <div style="display:flex;gap:var(--space-xs)">
            <button class="btn-admin btn-admin--secondary btn-admin--sm" onclick="editProduct(${p.id})">✏️</button>
            <button class="btn-admin btn-admin--danger btn-admin--sm" onclick="deleteProduct(${p.id})">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function filterProducts() {
  loadProducts();
}

function openProductModal(productId = null) {
  editingProductId = productId;
  const modal = document.getElementById('productModal');
  modal.classList.add('active');

  if (productId) {
    const p = PRODUCTS.find(pr => pr.id === productId);
    if (p) {
      document.getElementById('productModalTitle').textContent = 'Modifier le Produit';
      document.getElementById('pName').value = p.name;
      document.getElementById('pCategory').value = p.category;
      document.getElementById('pPrice').value = p.price;
      document.getElementById('pOriginalPrice').value = p.originalPrice;
      document.getElementById('pImage').value = p.images[0] || '';
      document.getElementById('pDescription').value = p.description;
      document.getElementById('pFeatures').value = (p.features || []).join(', ');
      document.getElementById('pBadge').value = p.badge || '';
    }
  } else {
    document.getElementById('productModalTitle').textContent = 'Ajouter un Produit';
    document.getElementById('productForm').reset();
  }
}

function closeProductModal() {
  document.getElementById('productModal').classList.remove('active');
  editingProductId = null;
}

function editProduct(id) {
  openProductModal(id);
}

function saveProduct(e) {
  e.preventDefault();

  const data = {
    name: document.getElementById('pName').value,
    category: document.getElementById('pCategory').value,
    price: parseFloat(document.getElementById('pPrice').value),
    originalPrice: parseFloat(document.getElementById('pOriginalPrice').value) || parseFloat(document.getElementById('pPrice').value) * 2,
    images: [document.getElementById('pImage').value || 'https://via.placeholder.com/600'],
    description: document.getElementById('pDescription').value,
    features: document.getElementById('pFeatures').value.split(',').map(f => f.trim()).filter(Boolean),
    badge: document.getElementById('pBadge').value || null
  };

  if (editingProductId) {
    // Update existing
    const idx = PRODUCTS.findIndex(p => p.id === editingProductId);
    if (idx > -1) {
      Object.assign(PRODUCTS[idx], data);
    }
  } else {
    // Add new
    const maxId = Math.max(...PRODUCTS.map(p => p.id), 0);
    PRODUCTS.push({
      id: maxId + 1,
      slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      rating: 4.5,
      reviews: 0,
      sold: 0,
      variants: {},
      inStock: true,
      ...data
    });
  }

  // Save custom products
  localStorage.setItem('dropship_custom_products', JSON.stringify(PRODUCTS.filter(p => p.id > 20)));

  closeProductModal();
  loadProducts();
}

function deleteProduct(id) {
  if (!confirm('Supprimer ce produit ?')) return;
  const idx = PRODUCTS.findIndex(p => p.id === id);
  if (idx > -1) PRODUCTS.splice(idx, 1);
  localStorage.setItem('dropship_custom_products', JSON.stringify(PRODUCTS.filter(p => p.id > 20)));
  loadProducts();
}

// ---- Orders ----
function loadOrders() {
  const orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]').reverse();

  if (orders.length === 0) {
    document.getElementById('noOrders').style.display = 'block';
    document.querySelector('#tab-orders .table-wrapper').style.display = 'none';
    return;
  }

  document.getElementById('noOrders').style.display = 'none';
  document.querySelector('#tab-orders .table-wrapper').style.display = 'block';

  document.getElementById('ordersTableBody').innerHTML = orders.map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${new Date(o.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
      <td>${o.items.length} article${o.items.length > 1 ? 's' : ''}</td>
      <td style="font-weight:600;color:var(--accent-secondary)">${o.total.toFixed(2)}€</td>
      <td><span class="status-badge status-badge--${o.status}">${getStatusLabel(o.status)}</span></td>
      <td>
        <div style="display:flex;gap:var(--space-xs)">
          <button class="btn-admin btn-admin--secondary btn-admin--sm" onclick="advanceOrder('${o.id}')" title="Avancer le statut">⏩</button>
          <button class="btn-admin btn-admin--danger btn-admin--sm" onclick="deleteOrder('${o.id}')" title="Supprimer">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function getStatusLabel(status) {
  const labels = {
    pending: '⏳ En attente',
    confirmed: '✅ Confirmée',
    processing: '📦 En préparation',
    shipped: '🚚 Expédiée',
    delivered: '✔️ Livrée'
  };
  return labels[status] || status;
}

function advanceOrder(orderId) {
  const order = Automation.simulateFulfillment(orderId);
  if (order) {
    loadOrders();
    loadDashboard();
  }
}

function deleteOrder(orderId) {
  if (!confirm('Supprimer cette commande ?')) return;
  let orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]');
  orders = orders.filter(o => o.id !== orderId);
  localStorage.setItem('dropship_orders', JSON.stringify(orders));
  loadOrders();
  loadDashboard();
}

// ---- Import ----
function importFromJSON() {
  const textarea = document.getElementById('jsonImport');
  const resultEl = document.getElementById('importResult');
  
  try {
    const data = JSON.parse(textarea.value);
    const count = Automation.importProducts(data, 'json');
    resultEl.style.display = 'block';
    resultEl.className = 'alert alert--success';
    resultEl.textContent = `✅ ${count} produit(s) importé(s) avec succès ! Les prix de vente ont été calculés automatiquement.`;
    textarea.value = '';
    loadProducts();
  } catch (err) {
    resultEl.style.display = 'block';
    resultEl.className = 'alert alert--error';
    resultEl.textContent = `❌ Erreur : ${err.message}. Vérifiez le format JSON.`;
  }
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const content = e.target.result;
    const resultEl = document.getElementById('importResult');

    try {
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(content);
        const count = Automation.importProducts(data, 'json');
        resultEl.style.display = 'block';
        resultEl.className = 'alert alert--success';
        resultEl.textContent = `✅ ${count} produit(s) importé(s) depuis ${file.name}`;
      } else if (file.name.endsWith('.csv')) {
        const count = Automation.importProducts(content, 'csv');
        resultEl.style.display = 'block';
        resultEl.className = 'alert alert--success';
        resultEl.textContent = `✅ ${count} produit(s) importé(s) depuis ${file.name}`;
      }
      loadProducts();
    } catch (err) {
      resultEl.style.display = 'block';
      resultEl.className = 'alert alert--error';
      resultEl.textContent = `❌ Erreur lors de l'import : ${err.message}`;
    }
  };
  reader.readAsText(file);
}

function downloadTemplate() {
  const csv = 'name,costPrice,category,description,features\n"Produit Exemple",10,tech,"Description du produit","Feature 1|Feature 2|Feature 3"\n';
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'template_import_produits.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// ---- Price Calculator ----
function calculatePrice() {
  const cost = parseFloat(document.getElementById('calcCost').value);
  const category = document.getElementById('calcCategory').value;

  if (isNaN(cost) || cost <= 0) {
    alert('Veuillez entrer un prix d\'achat valide');
    return;
  }

  const sellPrice = Automation.calculateSellPrice(cost, category);
  const margin = sellPrice - cost;
  const marginPercent = ((margin / cost) * 100).toFixed(0);

  document.getElementById('calcResult').style.display = 'block';
  document.getElementById('calcCostDisplay').textContent = cost.toFixed(2) + '€';
  document.getElementById('calcSellDisplay').textContent = sellPrice.toFixed(2) + '€';
  document.getElementById('calcMarginDisplay').textContent = `+${margin.toFixed(2)}€ (${marginPercent}%)`;
}

// ---- Settings ----
function loadSettings() {
  const config = Automation.config;
  document.getElementById('settingMargin').value = config.marginMultiplier;
  document.getElementById('settingFreeShipping').value = config.freeShippingThreshold;
  document.getElementById('settingShippingCost').value = config.shippingCost;
  document.getElementById('settingRotate').value = config.rotateIntervalHours;

  // Stats
  const orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]');
  const newsletter = JSON.parse(localStorage.getItem('dropship_newsletter') || '[]');
  const wishlist = JSON.parse(localStorage.getItem('dropship_wishlist') || '[]');
  document.getElementById('statProducts').textContent = PRODUCTS.length;
  document.getElementById('statOrders').textContent = orders.length;
  document.getElementById('statNewsletter').textContent = newsletter.length;
  document.getElementById('statWishlist').textContent = wishlist.length;
}

function saveSettings() {
  Automation.config.marginMultiplier = parseFloat(document.getElementById('settingMargin').value);
  Automation.config.freeShippingThreshold = parseFloat(document.getElementById('settingFreeShipping').value);
  Automation.config.shippingCost = parseFloat(document.getElementById('settingShippingCost').value);
  Automation.config.rotateIntervalHours = parseInt(document.getElementById('settingRotate').value);
  Automation.saveConfig();
  alert('✅ Paramètres enregistrés !');
}

// ---- Export ----
function exportOrders() {
  const orders = JSON.parse(localStorage.getItem('dropship_orders') || '[]');
  if (orders.length === 0) return alert('Aucune commande à exporter');
  downloadJSON(orders, 'commandes_dropship_empire.json');
}

function exportProducts() {
  downloadJSON(PRODUCTS, 'produits_dropship_empire.json');
}

function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  // Set current date
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  loadDashboard();
});
