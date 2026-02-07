// cart.js - корзина с промокодами и оформлением заказа + ЮKassa

document.addEventListener('DOMContentLoaded', function() {
    // DOM элементы
    const cartEmpty = document.getElementById('cartEmpty');
    const cartWithItems = document.getElementById('cartWithItems');
    const cartItemsList = document.getElementById('cartItemsList');
    const totalItemsSpan = document.getElementById('totalItems');
    const subtotalSpan = document.getElementById('subtotal');
    const discountSpan = document.getElementById('discount');
    const totalPriceSpan = document.getElementById('totalPrice');
    const promoInput = document.getElementById('promoCode');
    const promoApplyBtn = document.getElementById('applyPromoBtn');
    const promoMessage = document.getElementById('promoMessage');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const checkoutModal = document.getElementById('checkoutModal');
    const modalClose = checkoutModal?.querySelector('.modal-close');
    const checkoutForm = document.getElementById('checkoutForm');

    let appliedPromo = null;

    // Форматирование цены
    function formatPrice(price) {
        return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
    }

    // Работа с localStorage
    function getCart() { return JSON.parse(localStorage.getItem('cart') || '[]'); }
    function saveCart(cart) {
        localStorage.setItem('cart', JSON.stringify(cart));
        if (typeof updateAllCounters === 'function') updateAllCounters();
        if (document.getElementById('cartItemsList')) renderCart();
    }
    function calculateSubtotal() {
        return getCart().reduce((sum, item) => sum + item.price * item.quantity, 0);
    }

    // Обновление итогов
    function updateTotals() {
        if (!subtotalSpan) return;
        const subtotal = calculateSubtotal();
        const discount = appliedPromo ? Math.floor(subtotal * appliedPromo.discount / 100) : 0;
        subtotalSpan.textContent = formatPrice(subtotal);
        if (discountSpan) discountSpan.textContent = formatPrice(discount);
        if (totalPriceSpan) totalPriceSpan.textContent = formatPrice(subtotal - discount);
    }

    // Применение промокода
    async function applyPromoCode(code) {
    if (!code) {
        if (promoMessage) { promoMessage.textContent = 'Введите промокод'; promoMessage.style.color = '#f44336'; }
        return false;
    }
    if (promoMessage) { promoMessage.textContent = 'Проверка...'; promoMessage.style.color = '#666'; }
    try {
        // ВЫЗЫВАЕМ /apply-promocode, а не /check-promocode
        const response = await fetch('/apply-promocode', {
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, email: '' })  // email пустой, но промокод станет used
        });
        const result = await response.json();
        if (result.valid) {
            appliedPromo = { code, discount: result.discount };
            if (promoMessage) { promoMessage.textContent = `✅ Применен! Скидка ${result.discount}%`; promoMessage.style.color = '#4caf50'; }
            localStorage.setItem('appliedPromo', JSON.stringify(appliedPromo));
            updateTotals();
            return true;
        } else {
            if (promoMessage) { promoMessage.textContent = result.error || 'Неверный промокод'; promoMessage.style.color = '#f44336'; }
            appliedPromo = null;
            localStorage.removeItem('appliedPromo');
            updateTotals();
            return false;
        }
    } catch (error) {
        if (promoMessage) { promoMessage.textContent = 'Ошибка проверки промокода'; promoMessage.style.color = '#f44336'; }
        console.error('Promo error:', error);
        return false;
    }
}

    // Загрузка сохраненного промокода
    function loadSavedPromo() {
        const saved = localStorage.getItem('appliedPromo');
        if (saved) {
            try {
                const promo = JSON.parse(saved);
                appliedPromo = promo;
                if (promoInput) promoInput.value = promo.code;
                if (promoMessage) { promoMessage.textContent = `✅ Применен! Скидка ${promo.discount}%`; promoMessage.style.color = '#4caf50'; }
                updateTotals();
            } catch(e) {}
        }
    }

    if (promoApplyBtn) {
        promoApplyBtn.addEventListener('click', () => applyPromoCode(promoInput?.value.trim().toUpperCase() || ''));
    }

    // Рендер корзины
    function renderCart() {
        if (!cartEmpty || !cartWithItems || !cartItemsList) return;
        const cart = getCart();
        if (cart.length === 0) {
            cartEmpty.style.display = 'flex';
            cartWithItems.style.display = 'none';
            return;
        }
        cartEmpty.style.display = 'none';
        cartWithItems.style.display = 'block';
        cartItemsList.innerHTML = cart.map(item => `
            <div class="cart-item" data-id="${item.id}">
                <div class="cart-item-product">
                    <div class="cart-item-image"><img src="${item.image}" alt="${item.name}" onerror="this.src='images/parfume.webp'"></div>
                    <div class="cart-item-info"><h3>${item.name}</h3><span>${item.brand || ''}</span></div>
                </div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
                <div class="cart-item-quantity">
                    <button class="qty-btn minus" data-id="${item.id}">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn plus" data-id="${item.id}">+</button>
                </div>
                <div class="cart-item-total">${formatPrice(item.price * item.quantity)}</div>
                <div class="cart-item-remove"><button class="remove-btn" data-id="${item.id}"><i class="fas fa-trash-alt"></i></button></div>
            </div>
        `).join('');
        if (totalItemsSpan) totalItemsSpan.textContent = cart.reduce((s, i) => s + i.quantity, 0);
        updateTotals();
        document.querySelectorAll('.qty-btn.minus').forEach(btn => btn.addEventListener('click', () => updateQuantity(parseInt(btn.dataset.id), -1)));
        document.querySelectorAll('.qty-btn.plus').forEach(btn => btn.addEventListener('click', () => updateQuantity(parseInt(btn.dataset.id), 1)));
        document.querySelectorAll('.remove-btn').forEach(btn => btn.addEventListener('click', () => removeItem(parseInt(btn.dataset.id))));
    }

    function updateQuantity(id, delta) {
        const cart = getCart();
        const item = cart.find(i => i.id === id);
        if (!item) return;
        item.quantity += delta;
        saveCart(item.quantity <= 0 ? cart.filter(i => i.id !== id) : cart);
        renderCart();
    }

    function removeItem(id) {
        saveCart(getCart().filter(i => i.id !== id));
        renderCart();
    }

    // Оформление заказа с ЮKassa
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => { if (getCart().length) checkoutModal?.classList.add('active'); });
    }
    if (modalClose && checkoutModal) {
        modalClose.addEventListener('click', () => checkoutModal.classList.remove('active'));
        checkoutModal.querySelector('.modal-overlay')?.addEventListener('click', () => checkoutModal.classList.remove('active'));
    }
    
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const cart = getCart();
            if (!cart.length) return;
            
            const subtotal = calculateSubtotal();
            const discountAmount = appliedPromo ? Math.floor(subtotal * appliedPromo.discount / 100) : 0;
            const total = subtotal - discountAmount;
            
            const orderData = {
                items: cart,
                subtotal: subtotal,
                discount: appliedPromo ? appliedPromo.discount : 0,
                total: total,
                promo_code: appliedPromo?.code || '',
                date: new Date().toLocaleString('ru-RU'),
                name: document.getElementById('checkoutName')?.value || '',
                phone: document.getElementById('checkoutPhone')?.value || '',
                email: document.getElementById('checkoutEmail')?.value || '',
                address: document.getElementById('checkoutAddress')?.value || '',
                comment: document.getElementById('checkoutComment')?.value || '',
                payment: document.querySelector('input[name="payment"]:checked')?.value || 'card'
            };
            
            const submitBtn = this.querySelector('.btn-submit');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Оформление...';
            submitBtn.disabled = true;
            
            try {
                // Сохраняем заказ в БД и отправляем письмо
                const orderResponse = await fetch('/send-order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(orderData)
                });
                const orderResult = await orderResponse.json();
                
                if (!orderResult.success) {
                    alert('Ошибка оформления заказа: ' + (orderResult.error || ''));
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                    return;
                }
                
                const orderId = orderResult.order_id;
                
                // Если выбран способ оплаты картой онлайн
                if (orderData.payment === 'card') {
                    const paymentResponse = await fetch('/create-payment', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            order_id: orderId,
                            amount: total
                        })
                    });
                    const paymentResult = await paymentResponse.json();
                    
                    if (paymentResult.success && paymentResult.payment_url) {
                        // Очищаем корзину
                        localStorage.removeItem('cart');
                        localStorage.removeItem('appliedPromo');
                        renderCart();
                        if (typeof updateAllCounters === 'function') updateAllCounters();
                        checkoutModal?.classList.remove('active');
                        // Перенаправляем на оплату
                        window.location.href = paymentResult.payment_url;
                    } else {
                        alert('Ошибка создания платежа: ' + (paymentResult.error || ''));
                        submitBtn.textContent = originalText;
                        submitBtn.disabled = false;
                    }
                } else {
                    // Для СБП и наличных - просто очищаем корзину
                    localStorage.removeItem('cart');
                    localStorage.removeItem('appliedPromo');
                    renderCart();
                    if (typeof updateAllCounters === 'function') updateAllCounters();
                    checkoutModal?.classList.remove('active');
                    alert('✅ Заказ оформлен! Свяжемся с вами.');
                    setTimeout(() => window.location.href = 'index.html', 2000);
                }
            } catch (error) {
                console.error('Order error:', error);
                alert('Ошибка соединения. Проверьте интернет и сервер.');
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Рекомендации
    const productsData = [
        { id: 1, name: 'Psychedelic Love', brand: 'Initio Parfums', price: 18900, image: 'images/products/initio-psychedelic.webp' },
        { id: 3, name: 'Khamrah', brand: 'Lattafa', price: 3200, image: 'images/products/lattafa-khamrah.webp' },
        { id: 7, name: 'Oud Malaki', brand: 'Chopard', price: 9800, image: 'images/products/chopard-oud.webp' },
        { id: 5, name: 'Vanille Exquise', brand: 'Moudon', price: 12400, image: 'images/products/moudon-vanille.webp' }
    ];

    function renderRecommendations() {
        const recGrid = document.getElementById('recommendationsGrid');
        if (!recGrid) return;
        const shuffled = [...productsData].sort(() => 0.5 - Math.random()).slice(0, 3);
        recGrid.innerHTML = shuffled.map(prod => `
            <div class="rec-card">
                <div class="rec-image"><img src="${prod.image}" alt="${prod.name}" onerror="this.src='images/parfume.webp'"></div>
                <div class="rec-info">
                    <div class="rec-brand">${prod.brand}</div>
                    <h3 class="rec-name">${prod.name}</h3>
                    <div class="rec-price">${formatPrice(prod.price)}</div>
                    <button class="btn-add-to-cart" data-name="${prod.name}" data-price="${prod.price}" data-brand="${prod.brand}" data-image="${prod.image}"><i class="fas fa-shopping-cart"></i> В корзину</button>
                </div>
            </div>
        `).join('');
        document.querySelectorAll('.btn-add-to-cart').forEach(btn => {
            btn.addEventListener('click', function() {
                const cart = getCart();
                const item = { id: Date.now(), name: this.dataset.name, brand: this.dataset.brand, price: parseInt(this.dataset.price), image: this.dataset.image, quantity: 1 };
                const existing = cart.find(i => i.name === item.name);
                existing ? existing.quantity++ : cart.push(item);
                saveCart(cart);
                renderCart();
                showToast(`${item.name} добавлен в корзину`);
            });
        });
    }

    // Уведомление
    function showToast(message) {
        const toast = document.createElement('div');
        toast.innerHTML = `<div><i class="fas fa-check-circle"></i> ${message}</div>`;
        Object.assign(toast.style, { position:'fixed', bottom:'20px', right:'20px', background:'#2c2c2c', color:'#fff', padding:'12px 20px', borderRadius:'8px', zIndex:'10000', fontFamily:'Montserrat,sans-serif', fontSize:'14px', animation:'slideIn 0.3s ease', boxShadow:'0 4px 15px rgba(0,0,0,0.2)' });
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    if (!document.querySelector('#toast-style')) {
        const style = document.createElement('style');
        style.id = 'toast-style';
        style.textContent = '@keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}';
        document.head.appendChild(style);
    }

    // Запуск
    if (document.getElementById('cartItemsList')) { renderCart(); renderRecommendations(); }
    loadSavedPromo();
});