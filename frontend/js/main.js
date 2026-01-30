// main.js — слайдер, бургер-меню, фильтры

// Перехват телефонных и email ссылок
document.addEventListener('click', function(e) {
    let target = e.target;
    while(target && target.tagName !== 'A') target = target.parentElement;
    if(target && target.getAttribute('href')) {
        const href = target.getAttribute('href');
        if(href && (href.startsWith('tel:') || href.startsWith('mailto:'))) {
            e.preventDefault();
            window.location.href = href;
        }
    }
}, true);

document.addEventListener('DOMContentLoaded', function() {
    
    // TOP-BAR - закрытие и сохранение состояния
    if (localStorage.getItem('topbar-closed')) {
        const topBar = document.querySelector('.top-bar');
        if (topBar) topBar.style.display = 'none';
    }
    
    // Глобальные счетчики корзины и избранного
    window.updateAllCounters = () => {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const cartTotal = cart.reduce((s, i) => s + (i.quantity || 1), 0);
        document.querySelectorAll('.cart-count').forEach(el => el.textContent = cartTotal);
        const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        document.querySelectorAll('.favorites-count').forEach(el => el.textContent = favorites.length);
    };
    
    // СЛАЙДЕР на главной странице
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.dot');
    const prevBtn = document.querySelector('.nav-prev');
    const nextBtn = document.querySelector('.nav-next');
    let currentSlide = 0, autoSlide;
    
    if (slides.length) {
        function showSlide(n) {
            currentSlide = (n + slides.length) % slides.length;
            slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
            dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
        }
        function navigate(dir) { clearInterval(autoSlide); showSlide(currentSlide + dir); autoSlide = setInterval(() => showSlide(currentSlide + 1), 6000); }
        prevBtn?.addEventListener('click', () => navigate(-1));
        nextBtn?.addEventListener('click', () => navigate(1));
        dots.forEach((dot, i) => dot.addEventListener('click', () => navigate(i - currentSlide)));
        autoSlide = setInterval(() => showSlide(currentSlide + 1), 6000);
    }
    
    // ФИЛЬТРЫ из навигации и коллекций
    document.addEventListener('click', function(e) {
        const link = e.target.closest('[data-filter], a[href*="catalog.html?filter="]');
        if (link && link.href?.includes('catalog.html')) {
            e.preventDefault();
            const filter = link.dataset.filter || new URL(link.href).searchParams.get('filter');
            if (filter) window.location.href = `catalog.html?filter=${filter}`;
        }
    });
    
    // БУРГЕР-МЕНЮ для мобильных устройств
    const menuToggle = document.getElementById('menuToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (menuToggle && mobileMenu) {
        // Создание оверлея (темный фон при открытом меню)
        const overlay = document.createElement('div');
        overlay.className = 'menu-overlay';
        document.body.appendChild(overlay);
        
        // Функция открытия меню
        function openMenu() {
            mobileMenu.classList.add('open');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
        
        // Функция закрытия меню
        function closeMenu() {
            mobileMenu.classList.remove('open');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
        
        menuToggle.addEventListener('click', openMenu);
        overlay.addEventListener('click', closeMenu);
        
        // Закрытие меню при клике на любую ссылку внутри меню
        mobileMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', closeMenu);
        });
    }
    
    // Дропдауны на мобильных устройствах
    document.querySelectorAll('.dropdown .nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            if (window.innerWidth <= 768) {
                e.preventDefault();
                this.closest('.dropdown').classList.toggle('active');
            }
        });
    });
    
    // Анимация при скролле (IntersectionObserver)
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
    
    // Переход на страницу корзины при клике на иконку
    document.querySelector('.cart-icon')?.addEventListener('click', function(e) {
        e.preventDefault();
        window.location.href = 'cart.html';
    });
    
    console.log('🚀 main.js загружен');
});  