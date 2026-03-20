// Определение корневой папки
function getRootPath() {
    const path = window.location.pathname.replace(/\/[^\/]*$/, '');
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) return './';
    if (segments.includes('admin-panel')) return '../';
    return '../'.repeat(segments.length);
}

const ROOT_PATH = getRootPath();

// Загрузка компонента (шапка или футер)
async function loadComponent(selector, file) {
    const element = document.getElementById(selector);
    if (!element) return;
    try {
        const response = await fetch(`${ROOT_PATH}parts/${file}.html`);
        if (response.ok) {
            let html = await response.text();
            html = html.replace(/(href|src)="(?!https?:\/\/)(?!\/)(?!\.\.\/)/g, `$1="${ROOT_PATH}`);
            element.outerHTML = html;
            if (selector === 'header-placeholder') setTimeout(() => updateAllCounters(), 100);
        } else {
            element.outerHTML = `<div style="display:none"></div>`;
        }
    } catch (e) {
        console.error(`Ошибка загрузки ${file}:`, e);
        element.outerHTML = `<div style="display:none"></div>`;
    }
}

// Обновление счетчиков корзины и избранного
function updateAllCounters() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const cartTotal = cart.reduce((s, i) => s + (i.quantity || 1), 0);
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = cartTotal);
    
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    document.querySelectorAll('.favorites-count').forEach(el => el.textContent = favorites.length);
    
    // Инициализация top-bar после загрузки header
    initTopBar();
}
// INIT TOP-BAR
function initTopBar() {
    const bar = document.querySelector('.top-bar');
    if (!bar) return;

    // Закрытие top-bar
    const closeButton = bar.querySelector('.close-top-bar');
    if (closeButton) {
        closeButton.addEventListener('click', function() {
            bar.style.transition = 'opacity 0.3s';
            bar.style.opacity = '0';
            setTimeout(() => {
                bar.style.display = 'none';
                localStorage.setItem('topbar-closed', 'true');
            }, 300);
        });
    }

    // Проверка localStorage
    if (localStorage.getItem('topbar-closed')) {
        bar.style.display = 'none';
    }
}
// Кнопка "Наверх"
function loadScrollButton() {
    if (document.querySelector('#scroll-to-top-script')) return;
    const script = document.createElement('script');
    script.id = 'scroll-to-top-script';
    script.src = `${ROOT_PATH}js/scroll-to-top.js`;
    script.defer = true;
    document.head.appendChild(script);
}

// Загрузка при старте
document.addEventListener('DOMContentLoaded', () => {
    loadComponent('header-placeholder', 'topbar-header');
    loadComponent('footer-placeholder', 'footer');
    loadScrollButton();
    setTimeout(updateAllCounters, 200);
});

// Синхронизация счетчиков между вкладками
window.addEventListener('storage', e => {
    if (e.key === 'cart' || e.key === 'favorites') updateAllCounters();
});