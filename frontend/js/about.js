// about.js - скрипты для страницы "О нас"

document.addEventListener('DOMContentLoaded', function() {
    let lastScrollTop = 0;
    const header = document.querySelector('.main-header');
    const scrollToTopBtn = document.querySelector('.scroll-to-top');
    const scrollIndicator = document.querySelector('.scroll-indicator');

    // Функция обработки скролла (sticky header, кнопка наверх)
    const handleScroll = () => {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > 200) header.classList.add('sticky');
        else header.classList.remove('sticky');
        
        if (scrollTop > lastScrollTop && scrollTop > 200) header.style.transform = 'translateY(-100%)';
        else header.style.transform = 'translateY(0)';
        
        if (scrollTop > 300) scrollToTopBtn?.classList.add('visible');
        else scrollToTopBtn?.classList.remove('visible');
        
        lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
    };

    // Стрелка вниз - плавный скролл к следующей секции
    if (scrollIndicator) {
        scrollIndicator.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
        });
    }

    // Плавный скролл для всех якорей
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#' || href.startsWith('#!')) return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                const offsetTop = target.getBoundingClientRect().top + window.pageYOffset - 100;
                window.scrollTo({ top: offsetTop, behavior: 'smooth' });
            }
        });
    });

    // Показываем первую секцию при загрузке
    setTimeout(() => {
        document.querySelectorAll('.about-section').forEach((section, index) => {
            if (index === 0) section.classList.add('visible');
        });
    }, 100);
});

// Lazy loading для старых браузеров
if (!('loading' in HTMLImageElement.prototype)) {
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src || img.src;
                img.classList.add('loaded');
                imageObserver.unobserve(img);
            }
        });
    });
    document.querySelectorAll('img[loading="lazy"]').forEach(img => imageObserver.observe(img));
}

// Fallback для очень старых браузеров без IntersectionObserver
if (!window.IntersectionObserver) {
    document.querySelectorAll('.about-section').forEach(section => section.classList.add('visible'));
}