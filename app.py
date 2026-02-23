from flask import Flask, send_from_directory, request, jsonify, render_template, redirect, url_for, session, make_response
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from bleach import clean
from yookassa import Configuration, Payment
import smtplib
import os, json, secrets, string, sqlite3, re, logging, uuid
from functools import wraps
from dotenv import load_dotenv

# Загружаем переменные окружения
load_dotenv()

# Настройка логирования
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[logging.FileHandler('app.log'), logging.StreamHandler()]
)
logger = logging.getLogger(__name__)

app = Flask(__name__, static_folder='frontend', template_folder='templates')
app.secret_key = os.getenv('SECRET_KEY', secrets.token_hex(32))
app.permanent_session_lifetime = timedelta(hours=1)
CORS(app)

FRONTEND_FOLDER = 'frontend'

# НАСТРОЙКИ ЮKASSA (ТЕСТОВЫЙ РЕЖИМ) 
YOOKASSA_SHOP_ID = "1348109"
YOOKASSA_SECRET_KEY = "test_2k7Pg3uPd2fpBoSpBnZ3R11cYQVoAanxX1xT3ta5E5I"
Configuration.configure(YOOKASSA_SHOP_ID, YOOKASSA_SECRET_KEY)

# НАСТРОЙКИ ПОЧТЫ 
EMAIL = os.getenv('EMAIL', 'mohlaroi.sabirova@yandex.ru')
PASSWORD = os.getenv('EMAIL_PASSWORD', 'lcdxulddehnhdajs')
TO_EMAIL = 'mohlaroi.sabirova@yandex.ru'

logger.info("Сервер запущен")

# ФИЛЬТРАЦИЯ ДАННЫХ
def sanitize_input(data):
    if isinstance(data, str):
        return clean(data, tags=[], attributes={}, strip=True)
    elif isinstance(data, dict):
        return {k: sanitize_input(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [sanitize_input(item) for item in data]
    return data

def validate_email(email):
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

#БАЗА ДАННЫХ 
def init_db():
    conn = sqlite3.connect('database.db')
    cur = conn.cursor()
    cur.execute('''CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, brand TEXT, price INTEGER, image TEXT,
        category TEXT, volume TEXT, description TEXT,
        top_notes TEXT, heart_notes TEXT, base_notes TEXT)''')
    cur.execute('''CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT, phone TEXT, email TEXT, address TEXT,
        items TEXT, total INTEGER, status TEXT, 
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ip_address TEXT, user_agent TEXT)''')
    cur.execute('''CREATE TABLE IF NOT EXISTS admin (
        id INTEGER PRIMARY KEY,
        password_hash TEXT,
        login_attempts INTEGER DEFAULT 0,
        last_login_attempt TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)''')
    
    cur.execute("PRAGMA table_info(admin)")
    columns = [column[1] for column in cur.fetchall()]
    if 'login_attempts' not in columns:
        cur.execute("ALTER TABLE admin ADD COLUMN login_attempts INTEGER DEFAULT 0")
    if 'last_login_attempt' not in columns:
        cur.execute("ALTER TABLE admin ADD COLUMN last_login_attempt TIMESTAMP")
    
    cur.execute("SELECT * FROM admin WHERE id=1")
    if not cur.fetchone():
        hashed = generate_password_hash("Admin2024!")
        cur.execute("INSERT INTO admin (id, password_hash, login_attempts) VALUES (1, ?, 0)", (hashed,))
    conn.commit()
    conn.close()
    print("✅ База данных инициализирована")

init_db()

# ПРОМОКОДЫ
PROMO_FILE = 'promocodes.json'
def load_promo():
    if os.path.exists(PROMO_FILE):
        with open(PROMO_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {}

def save_promo(p):
    with open(PROMO_FILE, 'w', encoding='utf-8') as f:
        json.dump(p, f, ensure_ascii=False, indent=2)

def create_promo(discount=10, days=7):
    promos = load_promo()
    while True:
        code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
        if code not in promos:
            break
    promos[code] = {
        'discount': discount,
        'valid_until': (datetime.now() + timedelta(days=days)).isoformat(),
        'used': False,
        'used_by': None,
        'created_at': datetime.now().isoformat()
    }
    save_promo(promos)
    return code

def apply_promo(code, email=None):
    promos = load_promo()
    if code not in promos:
        return {'valid': False, 'error': 'Промокод не найден'}
    p = promos[code]
    if datetime.now() > datetime.fromisoformat(p['valid_until']):
        return {'valid': False, 'error': 'Срок действия истек'}
    if p.get('used', False):
        return {'valid': False, 'error': 'Промокод уже использован'}
    p['used'] = True
    p['used_by'] = email or 'anonymous'
    p['used_at'] = datetime.now().isoformat()
    save_promo(promos)
    return {'valid': True, 'discount': p['discount'], 'code': code}

#ОТПРАВКА ПИСЕМ 
def send_mail(subject, html):
    try:
        msg = MIMEMultipart('alternative')
        msg['From'], msg['To'], msg['Subject'] = EMAIL, TO_EMAIL, subject
        msg.attach(MIMEText(html, 'html', 'utf-8'))
        s = smtplib.SMTP('smtp.yandex.ru', 587)
        s.starttls()
        s.login(EMAIL, PASSWORD)
        s.send_message(msg)
        s.quit()
        return True
    except Exception as e:
        logger.error(f"Ошибка отправки письма: {e}")
        return False

def email_template(title, color, fields):
    html = ''.join(f'<p><strong>{l}:</strong> {v}</p>' for l, v in fields)
    return f'''<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
    <body style="font-family:Arial;margin:0;padding:20px;background:#f0f0f0">
    <div style="max-width:500px;margin:0 auto;background:#fff;border-radius:10px">
    <div style="background:{color};color:#fff;padding:20px;text-align:center"><h2>{title}</h2></div>
    <div style="padding:20px">{html}</div>
    <div style="background:#f8f8f8;padding:15px;text-align:center;font-size:12px">
    Дом Парфюмерии | {datetime.now().strftime('%d.%m.%Y %H:%M')}</div></div></body></html>'''

#ДЕКОРАТОР ДЛЯ АДМИНКИ
def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not session.get('admin'):
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated_function

# МАРШРУТЫ
@app.route('/')
def index():
    resp = make_response(send_from_directory('frontend', 'index.html'))
    resp.headers['X-Content-Type-Options'] = 'nosniff'
    resp.headers['X-Frame-Options'] = 'DENY'
    resp.headers['X-XSS-Protection'] = '1; mode=block'
    return resp

@app.route('/<path:filename>')
def serve_frontend(filename):
    return send_from_directory('frontend', filename)

@app.route('/api/products')
def get_products():
    conn = sqlite3.connect('database.db')
    conn.row_factory = sqlite3.Row
    products = conn.execute("SELECT * FROM products").fetchall()
    conn.close()
    result = []
    for p in products:
        badge = None
        if p['category'] and 'new' in p['category']:
            badge = 'Новинка'
        elif p['category'] and 'bestseller' in p['category']:
            badge = 'Хит'
        elif p['category'] and 'sale' in p['category']:
            badge = 'Распродажа'
        result.append({
            'id': p['id'], 'name': p['name'], 'brand': p['brand'], 'price': p['price'],
            'image': p['image'], 'category': p['category'], 'volume': p['volume'],
            'description': p['description'] or '', 'top_notes': p['top_notes'] or '',
            'heart_notes': p['heart_notes'] or '', 'base_notes': p['base_notes'] or '',
            'badge': badge
        })
    return jsonify(result)

@app.route('/api/products', methods=['POST'])
@admin_required
def add_product():
    data = sanitize_input(request.json)
    conn = sqlite3.connect('database.db')
    conn.execute('''INSERT INTO products (name,brand,price,image,category,volume,description,top_notes,heart_notes,base_notes)
        VALUES (?,?,?,?,?,?,?,?,?,?)''',
        (data.get('name'), data.get('brand'), data.get('price'), data.get('image'),
         data.get('category'), data.get('volume'), data.get('description'),
         data.get('top_notes'), data.get('heart_notes'), data.get('base_notes')))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})

@app.route('/api/products/<int:id>', methods=['DELETE'])
@admin_required
def del_product(id):
    conn = sqlite3.connect('database.db')
    conn.execute("DELETE FROM products WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})

@app.route('/api/products/<int:id>', methods=['PUT'])
@admin_required
def upd_product(id):
    data = sanitize_input(request.json)
    conn = sqlite3.connect('database.db')
    conn.execute('UPDATE products SET name=?,brand=?,price=?,image=?,volume=?,description=? WHERE id=?',
        (data.get('name'), data.get('brand'), data.get('price'), data.get('image'),
         data.get('volume'), data.get('description'), id))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})

@app.route('/api/orders', methods=['GET'])
@admin_required
def get_orders():
    conn = sqlite3.connect('database.db')
    conn.row_factory = sqlite3.Row
    orders = conn.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()
    conn.close()
    return jsonify([{'id':o['id'],'customer_name':o['customer_name'],'phone':o['phone'],
        'email':o['email'],'address':o['address'],'items':json.loads(o['items']) if o['items'] else [],
        'total':o['total'],'status':o['status'],'created_at':o['created_at']} for o in orders])

@app.route('/send-order', methods=['POST'])
def send_order():
    try:
        data = sanitize_input(request.json)
        if not data.get('name') or not data.get('phone') or not data.get('email'):
            return jsonify({'success': False, 'error': 'Заполните все поля'})
        if not validate_email(data.get('email')):
            return jsonify({'success': False, 'error': 'Неверный email'})
        
        items_html = ''.join(f'<tr><td>{i.get("name")}</td><td>{i.get("quantity")}</td><td>{i.get("price")} ₽</td></tr>' for i in data.get('items', []))
        total = data.get('total', 0)
        html = email_template('🛍 НОВЫЙ ЗАКАЗ', '#2c3e50', [
            ('Имя', data.get('name')), ('Телефон', data.get('phone')), ('Email', data.get('email')),
            ('Адрес', data.get('address')), ('Оплата', data.get('payment')), ('Сумма', f'{total} ₽')
        ]).replace('</div></div>', f'<h3>Товары:</h3><table border="1"><tr><th>Товар</th><th>Кол-во</th><th>Цена</th><tr>{items_html}</tr></div></div>')
        
        conn = sqlite3.connect('database.db')
        cursor = conn.cursor()
        cursor.execute('INSERT INTO orders (customer_name,phone,email,address,items,total,status,ip_address,user_agent) VALUES (?,?,?,?,?,?,?,?,?)',
            (data.get('name'), data.get('phone'), data.get('email'), data.get('address'),
             json.dumps(data.get('items'), ensure_ascii=False), total, 'new',
             request.remote_addr, request.headers.get('User-Agent')))
        order_id = cursor.lastrowid
        conn.commit()
        conn.close()
        send_mail(f"Заказ от {data.get('name')}", html)
        return jsonify({'success': True, 'order_id': order_id})
    except Exception as e:
        logger.error(f"Ошибка в send-order: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/send-message', methods=['POST'])
def send_message():
    data = sanitize_input(request.json)
    if not data.get('name') or not data.get('email') or not data.get('message'):
        return jsonify({'success': False, 'error': 'Заполните обязательные поля'})
    if not validate_email(data.get('email')):
        return jsonify({'success': False, 'error': 'Неверный email'})
    
    send_mail(f"Сообщение от {data.get('name')}", email_template('📬 Новое сообщение', '#1e3550', [
        ('Имя', data.get('name')), ('Email', data.get('email')),
        ('Телефон', data.get('phone') or 'Не указан'), ('Тема', data.get('subject') or 'Без темы'),
        ('Сообщение', data.get('message'))]))
    return jsonify({'success': True})

@app.route('/send-wholesale', methods=['POST'])
def send_wholesale():
    data = sanitize_input(request.json)
    if not data.get('company') or not data.get('phone'):
        return jsonify({'success': False, 'error': 'Заполните обязательные поля'})
    
    send_mail(f"Оптовая заявка от {data.get('company')}", email_template('🏭 Заявка оптовика', '#1e3550', [
        ('Компания', data.get('company')), ('Город', data.get('city')),
        ('Телефон', data.get('phone')), ('Email', data.get('email')),
        ('Категория', data.get('category') or 'Не указана'),
        ('Объем закупки', data.get('volume') or 'Не указан'),
        ('Доп. информация', data.get('message') or 'Нет')]))
    return jsonify({'success': True})

@app.route('/check-promocode', methods=['POST'])
def check_promo():
    code = request.json.get('code', '').strip().upper()
    return jsonify(apply_promo(code))

@app.route('/apply-promocode', methods=['POST'])
def apply_promo_order():
    data = request.json
    code = data.get('code', '').strip().upper()
    email = data.get('email', None)
    return jsonify(apply_promo(code, email))

@app.route('/generate-promocode', methods=['POST'])
def generate_promo():
    data = request.json or {}
    code = create_promo(data.get('discount', 10), data.get('days_valid', 7))
    return jsonify({'success': True, 'code': code})

# ПЛАТЕЖИ ЮKASSA 
@app.route('/create-payment', methods=['POST'])
def create_payment():
    try:
        data = request.json
        order_id = data.get('order_id')
        amount = float(data.get('amount'))
        
        idempotence_key = str(uuid.uuid4())
        
        payment = Payment.create({
            "amount": {
                "value": str(amount),
                "currency": "RUB"
            },
            "confirmation": {
                "type": "redirect",
                "return_url": f"https://dom-parfumerii.ru/payment-result?order_id={order_id}"
            },
            "capture": True,
            "description": f"Заказ #{order_id} в Доме Парфюмерии",
            "metadata": {
                "order_id": str(order_id)
            }
        }, idempotence_key)
        
        return jsonify({
            'success': True,
            'payment_url': payment.confirmation.confirmation_url,
            'payment_id': payment.id
        })
    except Exception as e:
        logger.error(f"Ошибка создания платежа: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/payment-result', methods=['GET'])
def payment_result():
    return send_from_directory('frontend', 'payment-result.html')

@app.route('/check-payment/<payment_id>', methods=['GET'])
def check_payment(payment_id):
    try:
        payment = Payment.find_one(payment_id)
        return jsonify({
            'status': payment.status,
            'paid': payment.paid
        })
    except Exception as e:
        logger.error(f"Ошибка проверки платежа: {e}")
        return jsonify({'status': 'error', 'error': str(e)})

@app.route('/yookassa-webhook', methods=['POST'])
def yookassa_webhook():
    try:
        event = request.json
        if event.get('event') == 'payment.succeeded':
            payment_id = event['object']['id']
            order_id = event['object']['metadata'].get('order_id')
            conn = sqlite3.connect('database.db')
            conn.execute("UPDATE orders SET status = 'paid' WHERE id = ?", (order_id,))
            conn.commit()
            conn.close()
            logger.info(f"Платеж {payment_id} для заказа {order_id} успешен")
        return jsonify({'status': 'ok'}), 200
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return jsonify({'status': 'error'}), 500

#АДМИН-ПАНЕЛЬ С ЗАЩИТОЙ ОТ БРУТФОРСА 
@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        password = request.form.get('password', '')
        
        conn = sqlite3.connect('database.db')
        conn.row_factory = sqlite3.Row
        admin = conn.execute("SELECT * FROM admin WHERE id=1").fetchone()
        
        if admin is None:
            conn.close()
            return render_template('admin_login.html', error='Ошибка системы')
        
        attempts = admin['login_attempts'] if admin['login_attempts'] is not None else 0
        last_attempt = admin['last_login_attempt']
        
        if attempts >= 5 and last_attempt:
            try:
                last_time = datetime.fromisoformat(last_attempt)
                block_until = last_time + timedelta(minutes=15)
                if datetime.now() < block_until:
                    remaining = int((block_until - datetime.now()).total_seconds() / 60) + 1
                    conn.close()
                    error_msg = f'Доступ заблокирован на {remaining} минут(ы). Неправильных попыток: {attempts}'
                    return render_template('admin_login.html', error=error_msg)
                else:

                    conn.execute("UPDATE admin SET login_attempts = 0, last_login_attempt = NULL WHERE id=1")
                    conn.commit()
                    attempts = 0
            except Exception as e:
                print(f"Ошибка при проверке блокировки: {e}")
        

        if check_password_hash(admin['password_hash'], password):

            conn.execute("UPDATE admin SET login_attempts = 0, last_login_attempt = NULL WHERE id=1")
            conn.commit()
            session['admin'] = True
            session.permanent = True
            conn.close()
            return redirect(url_for('admin_panel'))
        else:

            new_attempts = attempts + 1
            now_iso = datetime.now().isoformat()
            conn.execute("UPDATE admin SET login_attempts = ?, last_login_attempt = ? WHERE id=1", 
                        (new_attempts, now_iso))
            conn.commit()
            conn.close()
            
            remaining = 5 - new_attempts
            if remaining > 0:
                error_msg = f'Неверный пароль. Осталось попыток: {remaining}'
            else:
                error_msg = f'Неверный пароль. Доступ ЗАБЛОКИРОВАН на 15 минут. (Попыток: {new_attempts})'
            return render_template('admin_login.html', error=error_msg)
    
    return render_template('admin_login.html')

@app.route('/admin/logout')
def admin_logout():
    session.pop('admin', None)
    return redirect(url_for('index'))

@app.route('/admin/panel')
@admin_required
def admin_panel():
    return render_template('admin_panel.html')

# ЮРИДИЧЕСКИЕ СТРАНИЦЫ
@app.route('/privacy')
def privacy_page():
    return send_from_directory(os.path.join(FRONTEND_FOLDER, 'legal'), 'privacy-policy.html')

@app.route('/offer')
def offer_page():
    return send_from_directory(os.path.join(FRONTEND_FOLDER, 'legal'), 'offer.html')

@app.route('/certificates')
def certificates_page():
    return send_from_directory(os.path.join(FRONTEND_FOLDER, 'legal'), 'certificates.html')

@app.route('/documents/<path:filename>')
def documents(filename):
    return send_from_directory(os.path.join(FRONTEND_FOLDER, 'legal'), filename)
    
@app.route('/admin/check')
def admin_check():
    conn = sqlite3.connect('database.db')
    conn.row_factory = sqlite3.Row
    admin = conn.execute("SELECT login_attempts, last_login_attempt FROM admin WHERE id=1").fetchone()
    conn.close()
    return f"Попыток: {admin['login_attempts']}, Время: {admin['last_login_attempt']}"
    
@app.route('/admin/debug')
def admin_debug():
    conn = sqlite3.connect('database.db')
    conn.row_factory = sqlite3.Row
    admin = conn.execute("SELECT * FROM admin WHERE id=1").fetchone()
    conn.close()
    return f"""
    <h1>Отладка админки</h1>
    <p>login_attempts: {admin['login_attempts']}</p>
    <p>last_login_attempt: {admin['last_login_attempt']}</p>
    <p><a href='/admin/login'>Вернуться к входу</a></p>
    """

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    print("🚀 Сервер запущен!")
    print(f"🌐 http://localhost:{port}")
    print("🔐 Админка: /admin/login (пароль: Admin2024!)")
    print("🛡️ Защита от брутфорса: 5 попыток, затем блокировка на 15 минут")
    app.run(host='0.0.0.0', port=port, debug=False)