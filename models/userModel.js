const { pool } = require('../config/db');
const bcrypt = require('bcrypt');

const saltRounds = 10; // Складність хешування

class UserModel {
    /**
     * Створює нового користувача (адміна) з хешованим паролем.
     * @param {string} email - Email користувача.
     * @param {string} plainPassword - Пароль у відкритому вигляді.
     * @returns {number} ID нового користувача.
     */
    static async create(email, plainPassword) {
        try {
            // Хешуємо пароль перед збереженням
            const passwordHash = await bcrypt.hash(plainPassword, saltRounds);
            
            const [result] = await pool.query(
                'INSERT INTO users (email, password_hash) VALUES (?, ?)',
                [email, passwordHash]
            );
            return result.insertId;
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    /**
     * Знаходить користувача за його email.
     * @param {string} email - Email для пошуку.
     * @returns {object|null} Об'єкт користувача або null, якщо не знайдено.
     */
    static async findByEmail(email) {
        try {
            const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
            return rows[0] || null; // Повертаємо перший знайдений запис або null
        } catch (error) {
            console.error(`Error finding user by email ${email}:`, error);
            throw error;
        }
    }

    /**
     * Перевіряє, чи співпадає наданий пароль з хешом у базі даних.
     * @param {string} plainPassword - Пароль, введений користувачем.
     * @param {string} passwordHash - Хеш пароля з бази даних.
     * @returns {Promise<boolean>} True, якщо паролі співпадають.
     */
    static async verifyPassword(plainPassword, passwordHash) {
        return bcrypt.compare(plainPassword, passwordHash);
    }
}

module.exports = UserModel;