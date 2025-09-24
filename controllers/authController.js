const UserModel = require('../models/userModel');
const jwt = require('jsonwebtoken');

class AuthController {
    /**
     * Обробляє логін користувача (адміна).
     */
    static async login(req, res) {
        try {
            const { email, password } = req.body;

            // 1. Перевіряємо, чи передані email та пароль
            if (!email || !password) {
                return res.status(400).json({ message: 'Email and password are required.' });
            }

            // 2. Знаходимо користувача в базі даних за email
            const user = await UserModel.findByEmail(email);
            if (!user) {
                // Важливо! Не кажіть "user not found", це небезпечно.
                return res.status(401).json({ message: 'Invalid credentials.' });
            }

            // 3. Перевіряємо пароль, порівнюючи хеш
            const isPasswordValid = await UserModel.verifyPassword(password, user.password_hash);
            if (!isPasswordValid) {
                return res.status(401).json({ message: 'Invalid credentials.' });
            }

            // 4. Якщо все вірно, створюємо JWT токен
            // Токен містить "payload" - дані, які ми хочемо в ньому зберігати
            const payload = {
                userId: user.id,
                email: user.email,
            };

            // Підписуємо токен нашим секретним ключем з .env
            // Встановлюємо термін дії токена, наприклад, 1 година
            const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

            // 5. Відправляємо токен клієнту
            res.status(200).json({
                message: 'Login successful!',
                token: token
            });

        } catch (error) {
            res.status(500).json({ message: 'Server error during login', error: error.message });
        }
    }
}

module.exports = AuthController;