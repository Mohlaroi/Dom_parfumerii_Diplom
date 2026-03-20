// map.js - Яндекс.Карты для страницы контактов

document.addEventListener('DOMContentLoaded', function() {
    const mapContainer = document.getElementById('yandex-map');
    if (!mapContainer) return;

    // Данные магазинов
    const stores = [
        { name: "Основной магазин", address: "ул. Лелюшенко, 19/4", coords: [47.301467, 39.746472], hours: "10:00 - 20:00", phone: "+7 (900) 133-16-16", markerColor: "#b8860b" },
        { name: "Бутик на проспекте", address: "пр. Соколова, 52А", coords: [47.227004, 39.719989], hours: "11:00 - 21:00", phone: "+7 (918) 553 7305", markerColor: "#333" },
        { name: "Dubai Perfume в фуд-корте", address: "пр. Космонавтов, 2/2", coords: [47.281219, 39.717555], hours: "10:00 - 22:00", phone: "+7 (938) 105-00-16", markerColor: "#666" }
    ];

    // Подключение API Яндекс.Карт
    const script = document.createElement('script');
    script.src = "https://api-maps.yandex.ru/2.1/?apikey=a4947194-769b-4514-9326-61e17d5fdfa2&lang=ru_RU";
    script.onload = () => ymaps.ready(initMap);
    document.head.appendChild(script);

    function initMap() {
        const map = new ymaps.Map("yandex-map", { center: [47.2453, 39.7123], zoom: 13, controls: ['zoomControl', 'fullscreenControl'] });
        
        stores.forEach((store, i) => {
            const placemark = new ymaps.Placemark(store.coords, {
                hintContent: store.name,
                balloonContent: `<div style="font-family:'Montserrat',sans-serif;padding:10px;"><strong style="color:#b8860b;">${store.name}</strong>
                <p><i class="fas fa-map-marker-alt" style="color:#b8860b;"></i> ${store.address}</p>
                <p><i class="fas fa-clock" style="color:#b8860b;"></i> ${store.hours}</p>
                <p><i class="fas fa-phone" style="color:#b8860b;"></i> ${store.phone}</p>
                <a href="tel:${store.phone}" style="color:#b8860b;">Позвонить</a></div>`
            }, { iconColor: store.markerColor });
            map.geoObjects.add(placemark);
        });

        // Клик по легенде
        document.querySelectorAll('.legend-item').forEach((item, i) => {
            item.style.cursor = 'pointer';
            item.addEventListener('click', () => { map.setCenter(stores[i].coords, 16, { duration: 300 }); map.geoObjects.get(i).balloon.open(); });
            item.addEventListener('mouseenter', () => item.style.backgroundColor = '#f0f0f0');
            item.addEventListener('mouseleave', () => item.style.backgroundColor = 'transparent');
        });
    }
});