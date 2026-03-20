(function() {
    const button = document.createElement('button');
    button.className = 'scroll-to-top';
    button.setAttribute('aria-label', 'Наверх');
    button.innerHTML = '<i class="fas fa-chevron-up"></i>';
    
    // Стили кнопки
    const styles = document.createElement('style');
    styles.textContent = `
        .scroll-to-top {
            position: fixed; bottom: 40px; right: 40px; width: 50px; height: 50px;
            background: #b8860b; color: white; border: none; border-radius: 50%;
            cursor: pointer; display: none; align-items: center; justify-content: center;
            font-size: 1.2rem; transition: all 0.3s; z-index: 9999;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2); opacity: 0; transform: translateY(20px);
        }
        .scroll-to-top.visible { display: flex; opacity: 1; transform: translateY(0); animation: fadeInUp 0.3s; }
        .scroll-to-top:hover { background: #9a7609; transform: translateY(-3px); }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 768px) { .scroll-to-top { bottom: 20px; right: 20px; width: 45px; height: 45px; font-size: 1rem; } }
        @media (max-width: 480px) { .scroll-to-top { bottom: 15px; right: 15px; width: 40px; height: 40px; font-size: 0.9rem; } }
    `;
    document.head.appendChild(styles);
    
    const toggleButton = () => {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        button.classList.toggle('visible', scrollTop > 300);
    };
    
    window.addEventListener('scroll', toggleButton);
    button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    
    document.body.appendChild(button);
    toggleButton();
})();