// favorites.js - страница избранного

document.addEventListener('DOMContentLoaded', () => {
    const favoritesGrid = document.getElementById('favoritesGrid');
    const favoritesEmpty = document.getElementById('favoritesEmpty');

    // Форматирование цены
    function formatPrice(price) {
        return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
    }

    // Получение списка избранного из localStorage
    function getFavorites() {
        return JSON.parse(localStorage.getItem('favorites') || '[]');
    }

    // Сохранение избранного и обновление счетчика
    function saveFavorites(favorites) {
        localStorage.setItem('favorites', JSON.stringify(favorites));
        if (typeof updateAllCounters === 'function') updateAllCounters();
    }

    // Показ уведомления
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'fav-toast';
        toast.innerHTML = `<div><i class="fas fa-heart"></i> ${message}</div>`;
        toast.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#2c2c2c;color:#fff;padding:12px 20px;border-radius:8px;z-index:10000;font-family:Montserrat,sans-serif;font-size:14px;animation:slideIn 0.3s ease;box-shadow:0 4px 15px rgba(0,0,0,0.2);';
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    // Рендер карточек избранного
    function renderFavorites() {
        if (!favoritesGrid || !favoritesEmpty) return;
        const favorites = getFavorites();

        if (favorites.length === 0) {
            favoritesGrid.style.display = 'none';
            favoritesEmpty.style.display = 'flex';
            return;
        }

        favoritesGrid.style.display = 'grid';
        favoritesEmpty.style.display = 'none';
        favoritesGrid.innerHTML = favorites.map(item => `
            <div class="favorite-card" data-id="${item.id}">
                <div class="product-image">
                    <img src="${item.image}" alt="${item.name}" onerror="this.src='images/parfume.webp'">
                    <button class="remove-favorite" data-id="${item.id}" data-name="${item.name}"><i class="fas fa-trash-alt"></i></button>
                </div>
                <div class="product-info">
                    <span class="product-brand">${item.brand}</span>
                    <h3 class="product-name">${item.name}</h3>
                    <span class="product-volume">${item.volume || '100 ml'}</span>
                    <div class="product-price">${formatPrice(item.price)}</div>
                    <div class="cart-actions">
                        <button class="btn-add-to-cart-fav" data-name="${item.name}" data-price="${item.price}" data-brand="${item.brand}" data-image="${item.image}" data-volume="${item.volume}">
                            <i class="fas fa-shopping-cart"></i> В корзину
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Удаление из избранного
        document.querySelectorAll('.remove-favorite').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                const id = parseInt(btn.dataset.id);
                const name = btn.dataset.name;
                const favorites = getFavorites().filter(item => item.id !== id);
                saveFavorites(favorites);
                renderFavorites();
                showToast(`${name} удален из избранного`);
            });
        });

        // Добавление в корзину
        document.querySelectorAll('.btn-add-to-cart-fav').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                let cart = JSON.parse(localStorage.getItem('cart') || '[]');
                const product = {
                    id: Date.now(), name: btn.dataset.name, brand: btn.dataset.brand,
                    price: parseInt(btn.dataset.price), image: btn.dataset.image,
                    volume: btn.dataset.volume || '100 ml', quantity: 1
                };
                const existing = cart.find(i => i.name === product.name);
                existing ? existing.quantity++ : cart.push(product);
                localStorage.setItem('cart', JSON.stringify(cart));
                if (typeof updateAllCounters === 'function') updateAllCounters();
                showToast(`${product.name} добавлен в корзину`);
            });
        });
    }

    renderFavorites();
});