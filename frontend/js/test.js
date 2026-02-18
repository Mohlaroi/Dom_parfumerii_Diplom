// test.js - Логика теста для подбора ароматов

document.addEventListener('DOMContentLoaded', function() {
    const testData = {
        questions: [
            {
                id: 1,
                text: "Какой образ жизни вам ближе всего?",
                options: [
                    { text: "Энергичный и активный", icon: "fa-running", type: "fresh" },
                    { text: "Творческий и мечтательный", icon: "fa-paint-brush", type: "floral" },
                    { text: "Деловой и уверенный", icon: "fa-briefcase", type: "woody" },
                    { text: "Романтичный и чувственный", icon: "fa-heart", type: "oriental" }
                ]
            },
            {
                id: 2,
                text: "Какую музыку вы предпочитаете?",
                options: [
                    { text: "Электронная, поп", icon: "fa-music", type: "fresh" },
                    { text: "Инди, альтернатива", icon: "fa-guitar", type: "floral" },
                    { text: "Классика, джаз", icon: "fa-headphones", type: "woody" },
                    { text: "R&B, соул", icon: "fa-volume-up", type: "oriental" }
                ]
            },
            {
                id: 3,
                text: "Какая погода вам нравится больше?",
                options: [
                    { text: "Свежее утро после дождя", icon: "fa-cloud-rain", type: "fresh" },
                    { text: "Теплый весенний день", icon: "fa-sun", type: "floral" },
                    { text: "Прохладный осенний вечер", icon: "fa-wind", type: "woody" },
                    { text: "Жаркое лето у моря", icon: "fa-umbrella-beach", type: "oriental" }
                ]
            },
            {
                id: 4,
                text: "Какой у вас характер?",
                options: [
                    { text: "Легкий и открытый", icon: "fa-laugh", type: "fresh" },
                    { text: "Нежный и чувствительный", icon: "fa-smile", type: "floral" },
                    { text: "Решительный и сильный", icon: "fa-crown", type: "woody" },
                    { text: "Загадочный и страстный", icon: "fa-fire", type: "oriental" }
                ]
            },
            {
                id: 5,
                text: "Какие материалы в одежде предпочитаете?",
                options: [
                    { text: "Хлопок, лён", icon: "fa-tshirt", type: "fresh" },
                    { text: "Шелк, кружево", icon: "fa-female", type: "floral" },
                    { text: "Кожа, шерсть", icon: "fa-vest", type: "woody" },
                    { text: "Бархат, атлас", icon: "fa-gem", type: "oriental" }
                ]
            }
        ],
        results: {
            fresh: {
                name: "СВЕЖИЙ ТИП",
                description: "Вы энергичны, оптимистичны и любите активный образ жизни. Вам подходят легкие, воздушные ароматы с нотками цитрусов, морских аккордов и зелени.",
                recommendations: [
                    { name: "Memo Paris - Irish Leather", brand: "memo", desc: "Свежий кожаный аромат с ирландским мхом" },
                    { name: "Initio Parfums - Musk Therapy", brand: "initio", desc: "Чистый мускус с нотами бергамота" },
                    { name: "Moudon - Vanille Exquise", brand: "moudon", desc: "Легкая ваниль с цветочными акцентами" }
                ]
            },
            floral: {
                name: "ЦВЕТОЧНЫЙ ТИП",
                description: "Вы романтичны, мечтательны и цените прекрасное. Идеальные ароматы для вас — нежные цветочные композиции.",
                recommendations: [
                    { name: "Louizon - Rose Noire", brand: "louizon", desc: "Темная роза с нотами пачули" },
                    { name: "Initio Parfums - Psychedelic Love", brand: "initio", desc: "Гипнотическая роза с шафраном" },
                    { name: "Memo Paris - French Leather", brand: "memo", desc: "Нежная кожа с цветочными нотами" }
                ]
            },
            woody: {
                name: "ДРЕВЕСНЫЙ ТИП",
                description: "Вы уверены в себе, практичны и цените качество. Вам подойдут солидные ароматы с нотами сандала, кедра, пачули и кожи.",
                recommendations: [
                    { name: "Chopard - Oud Malaki", brand: "chopard", desc: "Благородный уд с древесными нотами" },
                    { name: "Initio Parfums - Absolute Aphrodisiac", brand: "initio", desc: "Глубокий ванильно-древесный аромат" },
                    { name: "Memo Paris - African Leather", brand: "memo", desc: "Экзотическая кожа с пряностями" }
                ]
            },
            oriental: {
                name: "ВОСТОЧНЫЙ ТИП",
                description: "Вы страстны, загадочны и любите роскошь. Ваши идеальные ароматы — насыщенные восточные композиции.",
                recommendations: [
                    { name: "Lattafa - Khamrah", brand: "lattafa", desc: "Богатый восточный аромат с финиками" },
                    { name: "Swiss Arabian - Shaghaf", brand: "swiss", desc: "Роскошный арабский парфюм с удом" },
                    { name: "Rasasi - Hawas", brand: "rasasi", desc: "Сочный восточно-фужерный аромат" }
                ]
            }
        }
    };
    
    let currentQuestionIndex = 0;
    let userAnswers = [];
    const totalQuestions = testData.questions.length;
    
    const elements = {
        testIntro: document.getElementById('testIntro'),
        questionsContainer: document.getElementById('questionsContainer'),
        testResults: document.getElementById('testResults'),
        startTestBtn: document.getElementById('startTestBtn'),
        progressFill: document.getElementById('progressFill'),
        currentQuestion: document.getElementById('currentQuestion'),
        totalQuestions: document.getElementById('totalQuestions'),
        resultPlaceholder: document.getElementById('resultPlaceholder')
    };
    
    elements.totalQuestions.textContent = totalQuestions;
    elements.startTestBtn.addEventListener('click', startTest);
    
    function startTest() {
        elements.testIntro.style.display = 'none';
        elements.questionsContainer.style.display = 'block';
        currentQuestionIndex = 0;
        userAnswers = [];
        renderQuestion();
        updateProgress();
    }
    
    function renderQuestion() {
        const q = testData.questions[currentQuestionIndex];
        elements.questionsContainer.innerHTML = `
            <div class="question-container active">
                <div class="question-number">Вопрос ${q.id} из ${totalQuestions}</div>
                <h2 class="question-text">${q.text}</h2>
                <div class="options-grid">
                    ${q.options.map((opt, i) => `
                        <button class="option-button" data-type="${opt.type}">
                            <i class="fas ${opt.icon} option-icon"></i>
                            <span>${opt.text}</span>
                            <i class="fas fa-check"></i>
                        </button>
                    `).join('')}
                </div>
                <div class="navigation-buttons">
                    <button class="prev-btn" ${currentQuestionIndex === 0 ? 'disabled' : ''}>
                        <i class="fas fa-arrow-left"></i> Назад
                    </button>
                    ${currentQuestionIndex === totalQuestions - 1 
                        ? '<button class="submit-btn" disabled><i class="fas fa-check-circle"></i> Получить результат</button>'
                        : '<button class="next-btn" disabled>Далее <i class="fas fa-arrow-right"></i></button>'}
                </div>
            </div>
        `;
        
        const optionBtns = document.querySelectorAll('.option-button');
        const prevBtn = document.querySelector('.prev-btn');
        const nextBtn = document.querySelector('.next-btn');
        const submitBtn = document.querySelector('.submit-btn');
        
        optionBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                optionBtns.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                userAnswers[currentQuestionIndex] = { type: btn.dataset.type };
                updateSidebar();
                if (nextBtn) nextBtn.disabled = false;
                if (submitBtn) submitBtn.disabled = false;
            });
        });
        
        if (prevBtn) prevBtn.addEventListener('click', () => {
            if (currentQuestionIndex > 0) {
                currentQuestionIndex--;
                renderQuestion();
                updateProgress();
            }
        });
        
        if (nextBtn) nextBtn.addEventListener('click', () => {
            if (currentQuestionIndex < totalQuestions - 1) {
                currentQuestionIndex++;
                renderQuestion();
                updateProgress();
            }
        });
        
        if (submitBtn) submitBtn.addEventListener('click', showResults);
        
        if (userAnswers[currentQuestionIndex]) {
            const selected = Array.from(optionBtns).find(b => b.dataset.type === userAnswers[currentQuestionIndex].type);
            if (selected) {
                selected.classList.add('selected');
                if (nextBtn) nextBtn.disabled = false;
                if (submitBtn) submitBtn.disabled = false;
            }
        }
    }
    
    function updateProgress() {
        elements.progressFill.style.width = `${((currentQuestionIndex + 1) / totalQuestions) * 100}%`;
        elements.currentQuestion.textContent = currentQuestionIndex + 1;
    }
    
    function updateSidebar() {
        if (!userAnswers.length) return;
        const counts = {};
        userAnswers.forEach(a => a && (counts[a.type] = (counts[a.type] || 0) + 1));
        let maxType = '', maxCount = 0;
        for (let type in counts) if (counts[type] > maxCount) { maxCount = counts[type]; maxType = type; }
        if (maxType && testData.results[maxType]) {
            elements.resultPlaceholder.innerHTML = `
                <div class="preview-result">
                    <i class="fas fa-spa"></i>
                    <h4>${testData.results[maxType].name}</h4>
                    <p>Пока что лидирует этот тип</p>
                </div>
            `;
        }
    }
    
    function showResults() {
        const counts = {};
        userAnswers.forEach(a => a && (counts[a.type] = (counts[a.type] || 0) + 1));
        let maxType = '', maxCount = 0;
        for (let type in counts) if (counts[type] > maxCount) { maxCount = counts[type]; maxType = type; }
        const result = testData.results[maxType];
        
        // СОХРАНЯЕМ ПРОМОКОД НА СЕРВЕРЕ
        fetch('/generate-promocode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ discount: 10, days_valid: 7 })
        })
        .then(res => res.json())
        .then(data => {
            let promoCode = '';
            if (data.success) {
                promoCode = data.code;
                console.log('✅ Промокод сохранен на сервере:', promoCode);
            } else {
                // Fallback - генерируем локально
                promoCode = generatePromoCodeFallback();
                console.warn('Промокод не сохранен на сервере, используем локальный:', promoCode);
            }
            
            displayResults(result, promoCode, maxCount);
        })
        .catch(error => {
            console.error('Ошибка сохранения промокода:', error);
            const promoCode = generatePromoCodeFallback();
            displayResults(result, promoCode, maxCount);
        });
    }

    function displayResults(result, promoCode, maxCount) {
        elements.questionsContainer.style.display = 'none';
        elements.testResults.style.display = 'block';
        
        elements.testResults.innerHTML = `
            <div class="results-content">
                <div class="results-header">
                    <h2 class="results-title">Ваш результат готов!</h2>
                    <p class="results-subtitle">Мы подобрали идеальные ароматы именно для вас</p>
                </div>
                <div class="perfume-type">
                    <h3 class="type-name">${result.name}</h3>
                    <p class="type-description">${result.description}</p>
                    <div class="type-stats">
                        <div class="stat">Совпадение: <strong>${Math.round((maxCount / totalQuestions) * 100)}%</strong></div>
                    </div>
                </div>
                <div class="recommendations">
                    <h3>Рекомендуемые ароматы</h3>
                    ${result.recommendations.map(rec => `
                        <div class="recommendation-item">
                            <div class="recommendation-image">
                                <img src="images/parfume.webp" alt="${rec.name}" onerror="this.src='images/parfume.webp'">
                            </div>
                            <div class="recommendation-info">
                                <div class="recommendation-name">${rec.name}</div>
                                <div class="recommendation-desc">${rec.desc}</div>
                            </div>
                            <a href="catalog.html?filter=${rec.brand}" class="action-button secondary small">Смотреть</a>
                        </div>
                    `).join('')}
                </div>
                <div class="discount-code">
                    <h4>Ваш промокод на скидку</h4>
                    <p>Используйте его при покупке рекомендованных ароматов</p>
                    <div class="code" id="promoCodeResult">${promoCode}</div>
                    <p class="discount-note">Скидка 10% действует 7 дней</p>
                </div>
                <div class="result-actions">
                    <a href="catalog.html" class="action-button primary"><i class="fas fa-shopping-bag"></i> Смотреть каталог</a>
                    <button class="action-button secondary" id="retakeTestBtn"><i class="fas fa-redo"></i> Пройти заново</button>
                    <button class="action-button secondary" id="saveResultsBtn"><i class="fas fa-download"></i> Сохранить результат</button>
                </div>
            </div>
        `;
        
        document.getElementById('retakeTestBtn').addEventListener('click', () => location.reload());
        document.getElementById('saveResultsBtn').addEventListener('click', () => {
            const resultText = `${promoCode}`;
            navigator.clipboard.writeText(resultText);
            showNotification('Результат скопирован!');
        });
        
        elements.resultPlaceholder.innerHTML = `
            <div class="final-result">
                <i class="fas fa-award"></i>
                <h4>${result.name}</h4>
                <p class="promo-code">Промокод: <strong>${promoCode}</strong></p>
            </div>
        `;
    }
    
    function generatePromoCodeFallback() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 8; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }
    
    // Глобальная функция для копирования
    window.copyPromoCodeToClipboard = function() {
        const codeElement = document.getElementById('promoCodeResult');
        if (codeElement) {
            navigator.clipboard.writeText(codeElement.textContent);
            showNotification('✅ Промокод скопирован!');
        }
    }
    
    function showNotification(msg) {
        const n = document.createElement('div');
        n.className = 'notification';
        n.innerHTML = `<div class="notification-content"><i class="fas fa-check-circle"></i><span>${msg}</span></div>`;
        document.body.appendChild(n);
        setTimeout(() => n.classList.add('show'), 10);
        setTimeout(() => { n.classList.remove('show'); setTimeout(() => n.remove(), 300); }, 3000);
    }
});