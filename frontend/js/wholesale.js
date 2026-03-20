// wholesale.js - обработка страницы "Оптовикам"

document.addEventListener('DOMContentLoaded', function() {
    
    // FAQ аккордеон - открытие/закрытие вопросов
    const faqQuestions = document.querySelectorAll('.faq-question');
    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            const answer = this.nextElementSibling;
            const isActive = this.classList.contains('active');
            // Закрываем все вопросы
            document.querySelectorAll('.faq-question.active').forEach(q => {
                q.classList.remove('active');
                q.nextElementSibling.classList.remove('active');
            });
            // Открываем текущий, если не был активен
            if (!isActive) {
                this.classList.add('active');
                answer.classList.add('active');
            }
        });
    });
    
    // Отправка формы для оптовиков на сервер
    const wholesaleForm = document.getElementById('wholesaleForm');
    if (wholesaleForm) {
        wholesaleForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const submitBtn = this.querySelector('.submit-btn');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Отправка...';
            submitBtn.disabled = true;
            
            const company = document.getElementById('company').value.trim();
            const city = document.getElementById('city').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const volume = document.getElementById('volume').value;
            const agreement = document.getElementById('agreement').checked;
            
            if (!company || !city || !phone || !volume || !agreement) {
                alert('Заполните все обязательные поля');
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
                return;
            }
            
            const formData = {
                company, city, phone,
                email: document.getElementById('email').value.trim(),
                category: document.getElementById('category').value,
                volume,
                message: document.getElementById('message').value.trim()
            };
            
            try {
                const response = await fetch('/send-wholesale', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });
                const result = await response.json();
                
                if (result.success) {
                    const successMsg = document.createElement('div');
                    successMsg.className = 'form-success';
                    successMsg.innerHTML = `<i class="fas fa-check-circle"></i><div><strong>Спасибо за заявку!</strong><p>Свяжемся в течение 2 часов</p></div>`;
                    wholesaleForm.parentNode.insertBefore(successMsg, wholesaleForm);
                    wholesaleForm.style.display = 'none';
                    successMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setTimeout(() => {
                        wholesaleForm.style.display = 'block';
                        successMsg.remove();
                        wholesaleForm.reset();
                    }, 5000);
                } else {
                    alert('Ошибка: ' + (result.error || 'Неизвестная ошибка'));
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Ошибка соединения. Запустите сервер: python3 app.py');
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
    
    // Плавный скролл к якорям
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#' || href.startsWith('#!')) return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                window.scrollTo({ top: target.offsetTop - 100, behavior: 'smooth' });
            }
        });
    });
    
    // Маска для телефона (+7 (XXX) XXX-XX-XX)
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            let x = e.target.value.replace(/\D/g, '').match(/(\d{0,1})(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})/);
            if (x) {
                e.target.value = !x[2] ? x[1] : '+' + x[1] + ' (' + x[2] + ') ' + x[3] + (x[4] ? '-' + x[4] : '') + (x[5] ? '-' + x[5] : '');
            }
        });
    }
});