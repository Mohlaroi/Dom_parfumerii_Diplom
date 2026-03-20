// contacts.js - отправка формы обратной связи и FAQ аккордеон

document.addEventListener('DOMContentLoaded', function() {
    
    // FAQ аккордеон - открытие/закрытие вопросов
    const faqQuestions = document.querySelectorAll('.faq-question');
    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            this.classList.toggle('active');
            const answer = this.nextElementSibling;
            answer.classList.toggle('active');
            // Закрываем остальные вопросы
            faqQuestions.forEach(q => {
                if (q !== this && q.classList.contains('active')) {
                    q.classList.remove('active');
                    q.nextElementSibling.classList.remove('active');
                }
            });
        });
    });
    
    // Отправка формы обратной связи на сервер
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const submitBtn = this.querySelector('.submit-btn');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Отправка...';
            submitBtn.disabled = true;
            
            const name = document.getElementById('name')?.value || '';
            const email = document.getElementById('email')?.value || '';
            const phone = document.getElementById('phone')?.value || '';
            const subjectSelect = document.getElementById('subject');
            const subject = subjectSelect ? subjectSelect.options[subjectSelect.selectedIndex]?.text || subjectSelect.value : '';
            const message = document.getElementById('message')?.value || '';
            
            if (!name || !email || !message) {
                alert('Заполните обязательные поля');
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
                return;
            }
            
            try {
                const response = await fetch('/send-message', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, phone, subject, message })
                });
                const result = await response.json();
                
                if (result.success) {
                    const successMessage = document.getElementById('formSuccess');
                    if (successMessage) {
                        successMessage.style.display = 'flex';
                        contactForm.reset();
                        successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        setTimeout(() => successMessage.style.display = 'none', 5000);
                    } else {
                        alert('Сообщение отправлено!');
                        contactForm.reset();
                    }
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
});