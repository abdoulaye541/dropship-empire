/* ============================================
   DROPSHIP EMPIRE - SEO Engine
   Auto-generated meta tags, schema.org, sitemap
   ============================================ */

const SEOEngine = {
  // ---- Inject meta tags for current page ----
  inject(pageData = {}) {
    const defaults = {
      title: 'DropShip Empire - Boutique en Ligne | Produits Tendance à Prix Imbattables',
      description: 'Découvrez DropShip Empire : produits tech, mode, maison et sport à prix imbattables. Livraison rapide, satisfait ou remboursé. +50 000 clients satisfaits.',
      keywords: 'boutique en ligne, e-commerce, produits tendance, prix bas, livraison gratuite, gadgets, tech, mode',
      image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&h=630&fit=crop',
      url: window.location.href,
      type: 'website'
    };

    const data = { ...defaults, ...pageData };

    // Set page title
    document.title = data.title;

    // Meta tags
    this.setMeta('description', data.description);
    this.setMeta('keywords', data.keywords);
    this.setMeta('robots', 'index, follow');
    this.setMeta('author', 'DropShip Empire');

    // Open Graph
    this.setMeta('og:title', data.title, 'property');
    this.setMeta('og:description', data.description, 'property');
    this.setMeta('og:image', data.image, 'property');
    this.setMeta('og:url', data.url, 'property');
    this.setMeta('og:type', data.type, 'property');
    this.setMeta('og:site_name', 'DropShip Empire', 'property');

    // Twitter
    this.setMeta('twitter:card', 'summary_large_image');
    this.setMeta('twitter:title', data.title);
    this.setMeta('twitter:description', data.description);
    this.setMeta('twitter:image', data.image);

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = data.url;
  },

  setMeta(name, content, attr = 'name') {
    let meta = document.querySelector(`meta[${attr}="${name}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attr, name);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  },

  // ---- Inject product Schema.org markup ----
  injectProductSchema(product) {
    const schema = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": product.name,
      "description": product.description,
      "image": product.images,
      "sku": `DSE-${product.id}`,
      "brand": {
        "@type": "Brand",
        "name": "DropShip Empire"
      },
      "offers": {
        "@type": "Offer",
        "url": window.location.href,
        "priceCurrency": "EUR",
        "price": product.price,
        "priceValidUntil": new Date(Date.now() + 30 * 24 * 3600000).toISOString().split('T')[0],
        "availability": product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "seller": {
          "@type": "Organization",
          "name": "DropShip Empire"
        }
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": product.rating,
        "reviewCount": product.reviews,
        "bestRating": 5,
        "worstRating": 1
      }
    };

    let script = document.querySelector('#product-schema');
    if (!script) {
      script = document.createElement('script');
      script.id = 'product-schema';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  },

  // ---- Inject Organization Schema ----
  injectOrgSchema() {
    const schema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "DropShip Empire",
      "url": window.location.origin,
      "description": "Boutique en ligne de produits tendance à prix imbattables",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "email": "contact@dropship-empire.com"
      }
    };

    let script = document.querySelector('#org-schema');
    if (!script) {
      script = document.createElement('script');
      script.id = 'org-schema';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  },

  // ---- Generate Breadcrumb Schema ----
  injectBreadcrumbSchema(items) {
    const schema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": items.map((item, i) => ({
        "@type": "ListItem",
        "position": i + 1,
        "name": item.name,
        "item": item.url
      }))
    };

    let script = document.querySelector('#breadcrumb-schema');
    if (!script) {
      script = document.createElement('script');
      script.id = 'breadcrumb-schema';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  },

  // ---- Auto-track page view ----
  trackPageView() {
    Automation.trackEvent('pageview', {
      page: window.location.pathname,
      title: document.title,
      referrer: document.referrer
    });
  }
};

// Auto-inject SEO on page load
document.addEventListener('DOMContentLoaded', () => {
  SEOEngine.injectOrgSchema();
  SEOEngine.trackPageView();
});
