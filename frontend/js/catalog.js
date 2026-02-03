// catalog.js - Каталог с динамическими фильтрами

document.addEventListener('DOMContentLoaded', function() {
    
    let allProducts = [];
    let activeFilters = { category: [], brand: [] };
    
    const $ = {
        filterToggle: document.getElementById('filterToggle'),
        filtersModal: document.getElementById('filtersModal'),
        modalClose: document.getElementById('modalClose'),
        clearFilters: document.getElementById('clearFilters'),
        applyFilters: document.getElementById('applyFilters'),
        sortSelect: document.getElementById('sortSelect'),
        productsGrid: document.getElementById('productsGrid'),
        activeFiltersDiv: document.getElementById('activeFilters')
    };
    
    // Функция для получения отображаемого имени
    function getFilterDisplayName(filter) {
        const names = {
            women:'Женские духи', men:'Мужские духи', unisex:'Унисекс', 
            niche:'Нишевые', arabic:'Арабские', oils:'Масла', accessories:'Аксессуары',
            new:'Новинки', bestseller:'Хиты продаж', sale:'Распродажа'
        };
        if (names[filter]) return names[filter];
        const product = allProducts.find(p => p.brand === filter);
        return product ? (product.brandName || product.brand || filter) : filter;
    }
    
    // Загрузка товаров
    async function loadProducts() {
        try {
            const response = await fetch('/api/products');
            if (!response.ok) throw new Error('Ошибка');
            allProducts = await response.json();
            updateBrandFilters();
            applyFiltersFromURL();
            filterAndRender();
        } catch (error) {
            console.error('Ошибка:', error);
            if ($.productsGrid) $.productsGrid.innerHTML = '<div class="empty-products"><p>Ошибка загрузки товаров</p></div>';
        }
    }
    
    // Динамическое обновление брендов
    function updateBrandFilters() {
        const groups = document.querySelectorAll('.filter-group');
        let targetContainer = null;
        for (let group of groups) {
            const h4 = group.querySelector('h4');
            if (h4 && h4.textContent === 'Бренды') {
                targetContainer = group.querySelector('.filter-options');
                break;
            }
        }
        if (!targetContainer) return;
        
        const uniqueBrands = [...new Map(allProducts.map(p => [p.brand, p.brandName || p.brand])).entries()];
        if (uniqueBrands.length === 0) return;
        
        const checked = Array.from(document.querySelectorAll('input[name="brand"]:checked')).map(cb => cb.value);
        targetContainer.innerHTML = uniqueBrands.map(([value, name]) => `
            <label class="filter-option">
                <input type="checkbox" name="brand" value="${value}" ${checked.includes(value) ? 'checked' : ''}>
                <span class="checkmark"></span>
                <span class="option-text">${name}</span>
            </label>
        `).join('');
    }
    
    // Получение фильтров из URL
    function applyFiltersFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        const filterParam = urlParams.get('filter');
        if (filterParam) {
            activeFilters.category = [filterParam];
            setTimeout(() => {
                const cb = document.querySelector(`input[name="category"][value="${filterParam}"]`);
                if (cb) cb.checked = true;
            }, 100);
            return;
        }
        const categories = urlParams.getAll('cat');
        const brands = urlParams.getAll('brand');
        if (categories.length) activeFilters.category = categories;
        if (brands.length) activeFilters.brand = brands;
        setTimeout(() => {
            categories.forEach(cat => {
                const cb = document.querySelector(`input[name="category"][value="${cat}"]`);
                if (cb) cb.checked = true;
            });
            brands.forEach(brand => {
                const cb = document.querySelector(`input[name="brand"][value="${brand}"]`);
                if (cb) cb.checked = true;
            });
        }, 100);
    }
    
    // Обновление URL
    function updateURL() {
        const url = new URL(window.location);
        url.searchParams.delete('filter');
        url.searchParams.delete('cat');
        url.searchParams.delete('brand');
        activeFilters.category.forEach(c => url.searchParams.append('cat', c));
        activeFilters.brand.forEach(b => url.searchParams.append('brand', b));
        window.history.pushState({}, '', url);
    }
    
    // Фильтрация товаров
    function getFilteredProducts() {
        if (activeFilters.category.length === 0 && activeFilters.brand.length === 0) {
            return allProducts;
        }
        return allProducts.filter(product => {
            const cats = (product.category || '').split(' ');
            const brandMatch = activeFilters.brand.length === 0 || activeFilters.brand.includes(product.brand);
            const categoryMatch = activeFilters.category.length === 0 || activeFilters.category.some(f => cats.includes(f));
            return brandMatch && categoryMatch;
        });
    }
    
    // Сортировка
    function sortProducts(products, type) {
        const sorted = [...products];
        if (type === 'price-asc') return sorted.sort((a, b) => a.price - b.price);
        if (type === 'price-desc') return sorted.sort((a, b) => b.price - a.price);
        if (type === 'name-asc') return sorted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        if (type === 'name-desc') return sorted.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
        return sorted;
    }
    
    // Отображение товаров
    function renderProducts(products) {
        if (!$.productsGrid) return;
        if (products.length === 0) {
            $.productsGrid.innerHTML = '<div class="empty-products"><p>Товары не найдены</p></div>';
            return;
        }
        const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        $.productsGrid.innerHTML = products.map(p => {
            const isFavorite = favorites.some(f => f.id === p.id);
            return `
                <div class="product-card" data-id="${p.id}" data-category="${p.category || ''}" data-brand="${p.brand || ''}" data-price="${p.price}"
                     data-description="${(p.description || '').replace(/"/g, '&quot;')}" 
                     data-top_notes="${(p.top_notes || '').replace(/"/g, '&quot;')}" 
                     data-heart_notes="${(p.heart_notes || '').replace(/"/g, '&quot;')}" 
                     data-base_notes="${(p.base_notes || '').replace(/"/g, '&quot;')}">
                    <div class="product-image">
                        <img src="${p.image || 'images/parfume.webp'}" alt="${p.name}" loading="lazy" onerror="this.src='images/parfume.webp'">
                        ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ''}
                        <button class="favorite-btn ${isFavorite ? 'active' : ''}" 
                                data-id="${p.id}" data-name="${p.name.replace(/'/g, "\\'")}" 
                                data-brand="${p.brand || ''}" data-price="${p.price}" 
                                data-image="${p.image || 'images/parfume.webp'}" data-volume="${p.volume || '100 ml'}">
                            <i class="fas fa-heart"></i>
                        </button>
                        <button class="quick-view"><i class="fas fa-eye"></i></button>
                    </div>
                    <div class="product-info">
                        <span class="product-brand">${p.brand || ''}</span>
                        <h3 class="product-name">${p.name || ''}</h3>
                        <span class="product-volume">${p.volume || ''}</span>
                        <div class="product-price">
                            <span class="price">${(p.price || 0).toLocaleString()} ₽</span>
                        </div>
                        <button class="add-to-cart">В корзину</button>
                    </div>
                </div>
            `;
        }).join('');
        initProductEvents();
        initFavoriteEvents();
    }
    
    function filterAndRender() {
        let filtered = getFilteredProducts();
        const sortType = $.sortSelect?.value || 'featured';
        if (sortType !== 'featured') {
            filtered = sortProducts(filtered, sortType);
        }
        renderProducts(filtered);
        updateActiveFiltersUI();
        updateURL();
    }
    
    function updateActiveFiltersUI() {
        if (!$.activeFiltersDiv) return;
        const total = activeFilters.category.length + activeFilters.brand.length;
        if ($.filterToggle) {
            $.filterToggle.innerHTML = total > 0 ? `<span>Фильтры (${total})</span>` : '<span>Показать фильтры</span>';
        }
        $.activeFiltersDiv.innerHTML = '';
        [...activeFilters.category, ...activeFilters.brand].forEach(filter => {
            const el = document.createElement('div');
            el.className = 'active-filter';
            const type = activeFilters.category.includes(filter) ? 'category' : 'brand';
            el.innerHTML = `<span>${getFilterDisplayName(filter)}</span><button class="remove-filter" data-type="${type}" data-value="${filter}"><i class="fas fa-times"></i></button>`;
            $.activeFiltersDiv.appendChild(el);
        });
        document.querySelectorAll('.remove-filter').forEach(btn => {
            btn.onclick = () => {
                const type = btn.dataset.type;
                const value = btn.dataset.value;
                activeFilters[type] = activeFilters[type].filter(f => f !== value);
                const cb = document.querySelector(`input[name="${type}"][value="${value}"]`);
                if (cb) cb.checked = false;
                filterAndRender();
            };
        });
    }
    
    // Уведомление
    function showNotification(msg) {
        const n = document.createElement('div');
        n.className = 'notification';
        n.innerHTML = `<div class="notification-content"><i class="fas fa-check-circle"></i><span>${msg}</span></div>`;
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `.notification{position:fixed;bottom:20px;right:20px;background:#333;color:#fff;padding:15px 20px;border-radius:4px;transform:translateY(100px);opacity:0;transition:.3s;z-index:10000;box-shadow:0 5px 15px rgba(0,0,0,.2)}.notification-content{display:flex;align-items:center;gap:10px}.notification-content i{color:#4ecdc4}`;
            document.head.appendChild(style);
        }
        document.body.appendChild(n);
        setTimeout(() => { n.style.transform = 'translateY(0)'; n.style.opacity = '1'; }, 10);
        setTimeout(() => { n.style.transform = 'translateY(100px)'; n.style.opacity = '0'; setTimeout(() => n.remove(), 300); }, 3000);
    }
    
    // Обновление счетчика избранного
    function updateFavoritesCount() {
        const count = JSON.parse(localStorage.getItem('favorites') || '[]').length;
        const favCount = document.querySelector('.favorites-count');
        if (favCount) favCount.textContent = count;
    }
    
    function updateCartCount() {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const total = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        const cartCount = document.querySelector('.cart-count');
        if (cartCount) cartCount.textContent = total;
    }
    
    // Инициализация событий для избранного
    function initFavoriteEvents() {
        document.querySelectorAll('.favorite-btn').forEach(btn => {
            btn.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                const product = {
                    id: parseInt(this.dataset.id), name: this.dataset.name, brand: this.dataset.brand,
                    price: parseInt(this.dataset.price), image: this.dataset.image, volume: this.dataset.volume || '100 ml'
                };
                let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
                const idx = favorites.findIndex(f => f.id === product.id);
                if (idx !== -1) {
                    favorites.splice(idx, 1);
                    this.classList.remove('active');
                    showNotification(`"${product.name}" удален из избранного`);
                } else {
                    favorites.push(product);
                    this.classList.add('active');
                    showNotification(`"${product.name}" добавлен в избранное`);
                }
                localStorage.setItem('favorites', JSON.stringify(favorites));
                updateFavoritesCount();
            };
        });
    }
    
    // БЫСТРЫЙ ПРОСМОТР (РАБОЧАЯ ВЕРСИЯ)
    function showQuickViewModal(product) {
        const oldModal = document.getElementById('quickViewModal');
        if (oldModal) oldModal.remove();
        
        const modal = document.createElement('div');
        modal.id = 'quickViewModal';
        modal.className = 'quick-view-modal';
        modal.innerHTML = `
            <div class="quick-view-overlay"></div>
            <div class="quick-view-container">
                <button class="quick-view-close"><i class="fas fa-times"></i></button>
                <div class="quick-view-content">
                    <div class="quick-view-image"><img src="${product.image}" alt="${product.name}">${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}</div>
                    <div class="quick-view-info">
                        <span class="product-brand">${product.brand}</span>
                        <h2 class="product-name">${product.name}</h2>
                        <span class="product-volume">${product.volume}</span>
                        <div class="product-price"><span class="price">${product.price}</span></div>
                        <div class="quick-view-description"><h4>Описание аромата</h4><p>${product.description || 'Уникальный аромат для вашей индивидуальности.'}</p></div>
                        <div class="quick-view-notes">
                            <div class="note-group"><h4>Верхние ноты</h4><p>${product.top_notes || 'Цитрусовые, бергамот, фруктовые ноты'}</p></div>
                            <div class="note-group"><h4>Ноты сердца</h4><p>${product.heart_notes || 'Цветочные ноты, жасмин, роза'}</p></div>
                            <div class="note-group"><h4>Базовые ноты</h4><p>${product.base_notes || 'Древесные ноты, мускус, амбра, ваниль'}</p></div>
                        </div>
                        <div class="quick-view-actions"><button class="add-to-cart-quick" data-name="${product.name}" data-price="${product.price}">Добавить в корзину</button></div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        setTimeout(() => modal.classList.add('active'), 10);
        
        const closeQuickViewModal = () => {
            const modalEl = document.getElementById('quickViewModal');
            if (modalEl) {
                modalEl.classList.remove('active');
                setTimeout(() => { modalEl.remove(); document.body.style.overflow = ''; }, 300);
            }
        };
        
        modal.querySelector('.quick-view-close').onclick = closeQuickViewModal;
        modal.querySelector('.quick-view-overlay').onclick = closeQuickViewModal;
        document.addEventListener('keydown', function escHandler(e) { if (e.key === 'Escape') { closeQuickViewModal(); document.removeEventListener('keydown', escHandler); } });
        
        modal.querySelector('.add-to-cart-quick').onclick = function() {
            const priceNumber = parseInt(this.dataset.price.replace(/\s/g, '').replace('₽', '').trim());
            let cart = JSON.parse(localStorage.getItem('cart') || '[]');
            cart.push({ id: Date.now(), name: this.dataset.name, price: priceNumber, quantity: 1, image: product.image });
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCount();
            showNotification(`"${this.dataset.name}" добавлен в корзину`);
            closeQuickViewModal();
        };
    }
    
    // Инициализация событий для товаров (включая быстрый просмотр)
    function initProductEvents() {
        document.querySelectorAll('.quick-view').forEach(btn => {
            btn.onclick = e => {
                e.preventDefault();
                const card = btn.closest('.product-card');
                showQuickViewModal({
                    name: card.querySelector('.product-name')?.textContent || '',
                    brand: card.querySelector('.product-brand')?.textContent || '',
                    volume: card.querySelector('.product-volume')?.textContent || '',
                    price: card.querySelector('.price')?.textContent || '',
                    image: card.querySelector('img')?.src || '',
                    badge: card.querySelector('.product-badge')?.textContent || '',
                    description: card.dataset.description || '',
                    top_notes: card.dataset.top_notes || '',
                    heart_notes: card.dataset.heart_notes || '',
                    base_notes: card.dataset.base_notes || ''
                });
            };
        });
        
        document.querySelectorAll('.add-to-cart').forEach(btn => {
            btn.onclick = e => {
                e.preventDefault();
                const card = btn.closest('.product-card');
                const priceText = card.querySelector('.price').textContent;
                const cart = JSON.parse(localStorage.getItem('cart') || '[]');
                cart.push({
                    id: Date.now(),
                    name: card.querySelector('.product-name').textContent,
                    brand: card.querySelector('.product-brand')?.textContent || '',
                    volume: card.querySelector('.product-volume')?.textContent || '',
                    price: parseInt(priceText.replace(/\s/g, '').replace('₽', '').trim()),
                    quantity: 1,
                    image: card.querySelector('img')?.src || ''
                });
                localStorage.setItem('cart', JSON.stringify(cart));
                updateCartCount();
                showNotification(`"${card.querySelector('.product-name').textContent}" добавлен в корзину`);
            };
        });
    }
    
    // События фильтров
    if ($.filterToggle) {
        $.filterToggle.onclick = () => { $.filtersModal.classList.add('active'); document.body.style.overflow = 'hidden'; };
    }
    if ($.modalClose) {
        $.modalClose.onclick = () => { $.filtersModal.classList.remove('active'); document.body.style.overflow = ''; };
    }
    if ($.filtersModal) {
        $.filtersModal.onclick = (e) => { if (e.target === $.filtersModal) { $.filtersModal.classList.remove('active'); document.body.style.overflow = ''; } };
    }
    if ($.applyFilters) {
        $.applyFilters.onclick = () => {
            activeFilters = {
                category: Array.from(document.querySelectorAll('input[name="category"]:checked')).map(cb => cb.value),
                brand: Array.from(document.querySelectorAll('input[name="brand"]:checked')).map(cb => cb.value)
            };
            filterAndRender();
            $.filtersModal.classList.remove('active');
            document.body.style.overflow = '';
        };
    }
    if ($.clearFilters) {
        $.clearFilters.onclick = () => {
            document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
            activeFilters = { category: [], brand: [] };
            filterAndRender();
        };
    }
    if ($.sortSelect) {
        $.sortSelect.onchange = () => filterAndRender();
    }
    
    // Запуск
    loadProducts();
    updateFavoritesCount();
});