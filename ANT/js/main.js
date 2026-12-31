/**
 * UNIVERSAL XARID M - Main JavaScript Logic
 * - ProductService katalogi
 * - Filtrlash va qidiruv
 * - Modal, WhatsApp ariza, mobil menyu
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- DOM Elements ---
  const header = document.getElementById("header");
  const mobileToggle = document.getElementById("mobileToggle");
  const navMenu = document.getElementById("navMenu");
  const navLinks = document.querySelectorAll(".nav-link");

  const featuredGrid = document.getElementById("featuredGrid");
  const productsGrid = document.getElementById("productsGrid");
  const categoryTabsContainer = document.getElementById("catalogCategoryTabs") || document.querySelector(".filter-tabs");
  const panelTypeSelect = document.getElementById("panelType");
  const footerCategoriesList = document.getElementById("footerCategoriesList");
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const productsCountEl = document.getElementById("productsCount");

  // Modal Elements
  const productModal = document.getElementById("productModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalImg = document.getElementById("modalImg");
  const modalCategory = document.getElementById("modalCategory");
  const modalTitle = document.getElementById("modalTitle");
  const modalModel = document.getElementById("modalModel");
  const modalPrice = document.getElementById("modalPrice");
  const modalDesc = document.getElementById("modalDesc");
  const modalDimensions = document.getElementById("modalDimensions");
  const modalTelegramBtn = document.getElementById("modalTelegramBtn");
  const modalPhoneBtn = document.getElementById("modalPhoneBtn");

  // Contact Form & Toast
  const contactForm = document.getElementById("contactForm");
  const toastContainer = document.getElementById("toastContainer");

  // State
  let currentCategory = "all";
  let searchQuery = "";

  // --- Helper Functions ---
  
  // Format price in UZS format (e.g., 185 000 so'm)
  function formatPrice(price, unit = "dona") {
    if (typeof price === "number" || !isNaN(Number(price))) {
      const num = Number(price);
      const formatted = num.toLocaleString("uz-UZ").replace(/,/g, " ");
      return `${formatted} so'm <span class="price-unit">/ ${unit}</span>`;
    }
    return `${price} <span class="price-unit">/ ${unit}</span>`;
  }

  function escapeHtmlSafe(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCategoryName(category) {
    if (typeof ProductService !== "undefined" && ProductService.getCategoryDisplayName) {
      return ProductService.getCategoryDisplayName(category);
    }
    return String(category || "").trim() || "Kategoriyasiz";
  }

  function renderCategoryControls() {
    const categories = (typeof ProductService !== "undefined" && typeof ProductService.getPublicCategories === "function")
      ? ProductService.getPublicCategories()
      : [];

    if (currentCategory !== "all" && !categories.some((c) => c.toLowerCase() === currentCategory.toLowerCase())) {
      currentCategory = "all";
    }

    if (categoryTabsContainer) {
      const tabsHtml = [
        `<button class="filter-btn ${currentCategory === "all" ? "active" : ""}" data-category="all" role="tab">Barchasi</button>`,
        ...categories.map((cat) => {
          const isAct = currentCategory.toLowerCase() === cat.toLowerCase();
          return `<button class="filter-btn ${isAct ? "active" : ""}" data-category="${escapeHtmlSafe(cat)}" role="tab">${escapeHtmlSafe(cat)}</button>`;
        })
      ].join("");
      categoryTabsContainer.innerHTML = tabsHtml;
      categoryTabsContainer.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          categoryTabsContainer.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          currentCategory = btn.getAttribute("data-category") || "all";
          renderCatalogProducts();
        });
      });
    }

    if (panelTypeSelect) {
      const prevVal = panelTypeSelect.value || "all";
      panelTypeSelect.innerHTML = [
        `<option value="all">Barchasi</option>`,
        ...categories.map((cat) => `<option value="${escapeHtmlSafe(cat)}">${escapeHtmlSafe(cat)}</option>`),
        `<option value="other">Boshqa maxsus buyurtma</option>`
      ].join("");
      if ([...panelTypeSelect.options].some((o) => o.value === prevVal)) {
        panelTypeSelect.value = prevVal;
      }
    }

    if (footerCategoriesList) {
      if (categories.length === 0) {
        footerCategoriesList.innerHTML = `<li><a href="#products" class="footer-link">Barcha mahsulotlar</a></li>`;
      } else {
        footerCategoriesList.innerHTML = categories
          .slice(0, 6)
          .map((cat) => `<li><a href="#products" class="footer-link" data-footer-cat="${escapeHtmlSafe(cat)}">${escapeHtmlSafe(cat)}</a></li>`)
          .join("");
        footerCategoriesList.querySelectorAll("[data-footer-cat]").forEach((link) => {
          link.addEventListener("click", () => {
            currentCategory = link.getAttribute("data-footer-cat") || "all";
            renderCategoryControls();
            renderCatalogProducts();
          });
        });
      }
    }
  }

  function getImageInfo(image) {
    if (typeof ProductService !== "undefined" && ProductService.resolveImage) {
      return ProductService.resolveImage(image);
    }
    if (image && /^(https?:|data:|\.\/|\/)/.test(image)) {
      return { type: "url", value: image };
    }
    return { type: "placeholder", value: "" };
  }

  function buildImageHTML(product) {
    const info = getImageInfo(product.image);
    if (info.type === "url" && info.value) {
      const textureClass = info.texture ? ` texture-${info.texture}` : "";
      return `<img src="${info.value}" alt="${product.name}" class="product-img${textureClass}" loading="lazy">`;
    }
    if (info.type === "texture" && info.value) {
      return `<div class="product-img-texture texture-${info.value}" role="img" aria-label="${product.name}"></div>`;
    }
    return `<div class="product-img-placeholder" aria-hidden="true">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#a0aec0" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
    </div>`;
  }

  // Helper to get active published products
  function fetchCatalogProducts() {
    if (typeof ProductService !== 'undefined') {
      return ProductService.getPublicProducts(currentCategory, searchQuery);
    }
    // Fallback if ProductService isn't available
    if (typeof productsData !== 'undefined') {
      return productsData.filter((p) => {
        const matchesCategory = currentCategory === "all" || p.category === currentCategory;
        const query = searchQuery.toLowerCase().trim();
        const matchesSearch = !query ||
          p.name.toLowerCase().includes(query) ||
          (p.model && p.model.toLowerCase().includes(query)) ||
          (p.description && p.description.toLowerCase().includes(query)) ||
          (p.category && p.category.toLowerCase().includes(query)) ||
          (p.dimensions && p.dimensions.toLowerCase().includes(query)) ||
          (p.size && p.size.toLowerCase().includes(query));
        return matchesCategory && matchesSearch;
      });
    }
    return [];
  }

  function fetchFeaturedProducts() {
    if (typeof ProductService !== 'undefined') {
      return ProductService.getFeaturedProducts(4);
    }
    if (typeof productsData !== 'undefined') {
      return productsData.filter((p) => p.isFeatured).slice(0, 4);
    }
    return [];
  }

  function fetchProductById(id) {
    if (typeof ProductService !== 'undefined') {
      return ProductService.getProductById(id);
    }
    if (typeof productsData !== 'undefined') {
      return productsData.find((p) => String(p.id) === String(id)) || null;
    }
    return null;
  }

  // Create Product Card HTML
  function createProductCardHTML(product) {
    const categoryName = getCategoryName(product.category);
    const badgeHTML = product.badge
      ? `<span class="product-badge">${product.badge}</span>`
      : "";

    const priceVal = product.sellPrice !== undefined ? product.sellPrice : product.price;
    const unitVal = product.unit || product.priceUnit || 'dona';
    const dimensionsVal = product.dimensions || product.size || '-';
    const stockVal = Number(product.stock !== undefined ? product.stock : 10);
    const isOutOfStock = stockVal <= 0;
    const isLowStock = stockVal > 0 && stockVal <= (product.minStock || 5);

    let stockBadgeHTML = '';
    if (isOutOfStock) {
      stockBadgeHTML = `<span class="product-stock-tag out-of-stock">Buyurtma asosida</span>`;
    } else if (isLowStock) {
      stockBadgeHTML = `<span class="product-stock-tag low-stock">Kam qolgan (${stockVal} ${unitVal})</span>`;
    }

    return `
      <div class="product-card" data-id="${product.id}">
        <div class="product-image-wrap">
          ${badgeHTML}
          ${stockBadgeHTML}
          <span class="product-category-tag">${categoryName}</span>
          ${buildImageHTML(product)}
        </div>
        <div class="product-body">
          <span class="product-model-code">${product.model || product.id}</span>
          <h3 class="product-title">${product.name}</h3>
          <div class="product-specs">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>
            </svg>
            <span>O'lchami: ${dimensionsVal}</span>
          </div>
          <div class="product-footer">
            <div class="product-price-box">
              <span class="price-label">Narxi</span>
              <span class="price-value">${formatPrice(priceVal, unitVal)}</span>
            </div>
            <button class="btn btn-outline-dark btn-sm view-product-btn" data-id="${product.id}" aria-label="${product.name} haqida batafsil">
              Batafsil
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // --- Render Functions ---

  // Render Featured Products (Home section)
  function renderFeaturedProducts() {
    if (!featuredGrid) return;
    const featuredItems = fetchFeaturedProducts();
    featuredGrid.innerHTML = featuredItems.map(createProductCardHTML).join("");
    attachCardEvents(featuredGrid);
  }

  // Filter & Render Catalog Products
  function renderCatalogProducts() {
    if (!productsGrid) return;

    const filtered = fetchCatalogProducts();

    // Update Count Display
    if (productsCountEl) {
      productsCountEl.textContent = `${filtered.length} ta mahsulot topildi`;
    }

    // Render cards or Empty state
    if (filtered.length > 0) {
      productsGrid.innerHTML = filtered.map(createProductCardHTML).join("");
      attachCardEvents(productsGrid);
    } else {
      productsGrid.innerHTML = `
        <div class="no-results">
          <div class="no-results-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
          </div>
          <h4 class="no-results-title">Hech qanday mahsulot topilmadi</h4>
          <p class="no-results-text">Qidiruv so'zini o'zgartirib ko'ring yoki filtrlarni tozalang.</p>
          <button id="resetFilterBtn" class="btn btn-primary btn-sm">Barcha mahsulotlarni ko'rish</button>
        </div>
      `;

      const resetBtn = document.getElementById("resetFilterBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          currentCategory = "all";
          searchQuery = "";
          if (searchInput) searchInput.value = "";
          if (clearSearchBtn) clearSearchBtn.classList.remove("show");
          if (categoryTabsContainer) {
            categoryTabsContainer.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
            const allBtn = categoryTabsContainer.querySelector('[data-category="all"]');
            if (allBtn) allBtn.classList.add("active");
          }
          renderCatalogProducts();
        });
      }
    }
  }

  // Attach Click Events to "Batafsil" buttons & Cards
  function attachCardEvents(container) {
    const buttons = container.querySelectorAll(".view-product-btn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        openProductModal(id);
      });
    });

    const cards = container.querySelectorAll(".product-card");
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.dataset.id;
        openProductModal(id);
      });
    });
  }

  // --- Modal Open & Close ---

  function openProductModal(productId) {
    const product = fetchProductById(productId);
    if (!product || !productModal) return;

    const fallbackImg = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80";
    const imageInfo = getImageInfo(product.image);
    const imgSrc = imageInfo.type === "url" && imageInfo.value ? imageInfo.value : fallbackImg;

    const priceVal = product.sellPrice !== undefined ? product.sellPrice : product.price;
    const unitVal = product.unit || product.priceUnit || "dona";
    const dimensionsVal = product.dimensions || product.size || "-";
    const stockVal = Number(product.stock !== undefined ? product.stock : 10);
    const isOutOfStock = stockVal <= 0;

    modalImg.src = imgSrc;
    modalImg.alt = product.name;
    modalCategory.textContent = getCategoryName(product.category);
    modalTitle.textContent = product.name;
    modalModel.textContent = `Artikul: ${product.model || product.id}`;
    modalPrice.innerHTML = formatPrice(priceVal, unitVal);
    modalDesc.textContent = product.description || "Ushbu mahsulot xonadonlar va ofislar uchun yuqori sifatli materiallardan tayyorlangan.";
    modalDimensions.textContent = dimensionsVal;

    // Update stock indicator in modal
    const stockSpecEl = document.getElementById("modalStockStatus");
    if (stockSpecEl) {
      if (isOutOfStock) {
        stockSpecEl.innerHTML = `<strong style="color: #dc2626;">Vaqtinchalik tugagan (Buyurtma asosida yetkaziladi)</strong>`;
      } else {
        stockSpecEl.innerHTML = `<strong style="color: var(--color-success);">Omborda mavjud (${stockVal} ${unitVal})</strong>`;
      }
    }

    // Phone link customized for direct ordering
    if (modalPhoneBtn) {
      modalPhoneBtn.href = "tel:+998913463532";
    }

    productModal.classList.add("active");
    document.body.style.overflow = "hidden"; // Lock background scroll
  }

  function closeProductModal() {
    if (!productModal) return;
    productModal.classList.remove("active");
    document.body.style.overflow = ""; // Restore background scroll
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeProductModal);
  }

  if (productModal) {
    productModal.addEventListener("click", (e) => {
      if (e.target === productModal) {
        closeProductModal();
      }
    });
  }

  // --- Social Media Unavailable Popup Handlers ---
  const socialUnavailableModal = document.getElementById("socialUnavailableModal");
  const socialNoticeTitle = document.getElementById("socialNoticeTitle");
  const socialNoticeMessage = document.getElementById("socialNoticeMessage");
  const socialNoticeIcon = document.getElementById("socialNoticeIcon");

  window.openSocialUnavailableModal = function(type) {
    if (!socialUnavailableModal) return;

    if (type === 'telegram') {
      if (socialNoticeTitle) socialNoticeTitle.textContent = "Telegram Kanalimiz";
      if (socialNoticeIcon) {
        socialNoticeIcon.className = "social-notice-icon-box telegram-color";
        socialNoticeIcon.innerHTML = `
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>
          </svg>
        `;
      }
      if (socialNoticeMessage) {
        socialNoticeMessage.innerText = 
`Hozircha Telegram kanalimiz mavjud emas.
Sizni ranjitgan bo'lsak, ming bor uzr.
Tez orada joriy etamiz.
Hurmat bilan,
UNVERSAL XARID M jamoasi`;
      }
    } else if (type === 'instagram') {
      if (socialNoticeTitle) socialNoticeTitle.textContent = "Instagram Sahifamiz";
      if (socialNoticeIcon) {
        socialNoticeIcon.className = "social-notice-icon-box instagram-color";
        socialNoticeIcon.innerHTML = `
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
          </svg>
        `;
      }
      if (socialNoticeMessage) {
        socialNoticeMessage.innerText = 
`Hozircha Instagram sahifamiz mavjud emas.
Sizni ranjitgan bo'lsak, ming bor uzr.
Tez orada joriy etamiz.
Hurmat bilan,
UNVERSAL XARID M jamoasi`;
      }
    }

    socialUnavailableModal.classList.add("active");
    document.body.style.overflow = "hidden";
  };

  window.closeSocialUnavailableModal = function() {
    if (!socialUnavailableModal) return;
    socialUnavailableModal.classList.remove("active");
    // If product modal is not open, restore scrolling
    if (!productModal || !productModal.classList.contains("active")) {
      document.body.style.overflow = "";
    }
  };

  if (socialUnavailableModal) {
    socialUnavailableModal.addEventListener("click", (e) => {
      if (e.target === socialUnavailableModal) {
        window.closeSocialUnavailableModal();
      }
    });
  }

  // Close modals on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (socialUnavailableModal && socialUnavailableModal.classList.contains("active")) {
        window.closeSocialUnavailableModal();
      } else if (productModal && productModal.classList.contains("active")) {
        closeProductModal();
      }
    }
  });

  // --- Scroll Reveal Animation Observer ---
  const revealElements = document.querySelectorAll(".reveal-on-scroll");
  if ("IntersectionObserver" in window && revealElements.length > 0) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      threshold: 0.12,
      rootMargin: "0px 0px -40px 0px"
    });

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    // Fallback if IntersectionObserver is not supported
    revealElements.forEach((el) => el.classList.add("is-revealed"));
  }

  // --- Filters & Search Events ---

  // Kategoriya tugmalari renderCategoryControls() orqali dinamik boshqariladi

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      if (clearSearchBtn) {
        if (searchQuery.length > 0) {
          clearSearchBtn.classList.add("show");
        } else {
          clearSearchBtn.classList.remove("show");
        }
      }
      renderCatalogProducts();
    });
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      clearSearchBtn.classList.remove("show");
      searchInput.focus();
      renderCatalogProducts();
    });
  }

  // --- Header Sticky & Mobile Nav ---

  window.addEventListener("scroll", () => {
    if (window.scrollY > 50) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  });

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener("click", () => {
      mobileToggle.classList.toggle("active");
      navMenu.classList.toggle("active");
      document.body.style.overflow = navMenu.classList.contains("active") ? "hidden" : "";
    });

    // Close mobile menu when a navigation link is clicked
    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        mobileToggle.classList.remove("active");
        navMenu.classList.remove("active");
        document.body.style.overflow = "";
      });
    });
  }

  // --- Scroll Spy for Active Navigation Link ---
  const sections = document.querySelectorAll("section[id]");
  window.addEventListener("scroll", () => {
    const scrollY = window.pageYOffset;

    sections.forEach((section) => {
      const sectionHeight = section.offsetHeight;
      const sectionTop = section.offsetTop - 120;
      const sectionId = section.getAttribute("id");
      const targetNavLink = document.querySelector(`.nav-link[href*="${sectionId}"]`);

      if (targetNavLink) {
        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
          navLinks.forEach((link) => link.classList.remove("active"));
          targetNavLink.classList.add("active");
        }
      }
    });
  });

  // --- Contact Form Submission & Toast ---

  function showToast(message, iconSvg = null) {
    if (!toastContainer) return;

    const toast = document.createElement("div");
    toast.className = "toast";

    const defaultIcon = `
      <svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 6 9 17l-5-5"/>
      </svg>
    `;

    toast.innerHTML = `
      ${iconSvg || defaultIcon}
      <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    // Trigger enter animation
    setTimeout(() => {
      toast.classList.add("show");
    }, 10);

    // Auto remove
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 4000);
  }

  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameInput = document.getElementById("name");
      const phoneInput = document.getElementById("phone");
      const messageInput = document.getElementById("message");
      const panelTypeInput = document.getElementById("panelType");

      const nameVal = nameInput ? nameInput.value.trim() : "";
      const phoneVal = phoneInput ? phoneInput.value.trim() : "";
      const messageVal = messageInput ? messageInput.value.trim() : "";
      const panelVal = panelTypeInput ? panelTypeInput.value : "all";
      const panelLabel = panelTypeInput && panelTypeInput.selectedOptions[0]
        ? panelTypeInput.selectedOptions[0].textContent
        : panelVal;

      if (!nameVal || !phoneVal) {
        showToast("Iltimos, ismingiz va telefon raqamingizni kiriting.");
        return;
      }

      const digits = phoneVal.replace(/\D/g, "");
      if (digits.length < 9) {
        showToast("Telefon raqamini to'liq kiriting (masalan: +998 91 346 35 32).");
        return;
      }

      const lines = [
        "Assalomu alaykum! UNIVERSAL XARID M saytidan ariza.",
        `Ism: ${nameVal}`,
        `Telefon: ${phoneVal}`,
        `Panel turi: ${panelLabel}`
      ];
      if (messageVal) lines.push(`Xabar: ${messageVal}`);

      const whatsappUrl = `https://wa.me/998913463532?text=${encodeURIComponent(lines.join("\n"))}`;
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      showToast("WhatsApp ochildi. Arizani yuborib qo'ying.");
      contactForm.reset();
    });
  }

  // --- Realtime Cross-Tab Sync Subscription ---
  if (typeof ProductService !== 'undefined' && ProductService.onCatalogChange) {
    ProductService.onCatalogChange(() => {
      renderCategoryControls();
      renderFeaturedProducts();
      renderCatalogProducts();
    });
  }

  // --- Initial Render ---
  renderCategoryControls();
  renderFeaturedProducts();
  renderCatalogProducts();

  // Telegram kanaldan dollar kursini avtomatik yangilab turish
  if (window.Store && typeof Store.syncUsdRateFromChannel === "function") {
    Store.syncUsdRateFromChannel({ silent: true });
    setInterval(() => {
      Store.syncUsdRateFromChannel({ silent: true });
    }, 5 * 60 * 1000);
  }
});

// PWA Service Worker ro'yxatdan o'tkazish va yangilanishni tekshirish
(function registerSitePWA() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  const isSecureLocal = window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  if (!isSecureLocal) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  const register = () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
      })
      .catch((err) => {
        console.warn('Sayt Service Worker ogohlantirishi:', err);
      });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
})();

