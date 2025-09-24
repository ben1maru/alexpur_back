const mysql = require('mysql2/promise');
require('dotenv').config();

// Створюємо пул з'єднань, який буде використовуватися у всьому додатку.
// Пул ефективно керує з'єднаннями, пере-використовуючи їх, що значно підвищує продуктивність.
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Функція для перевірки з'єднання
async function checkConnection() {
    try {
        await pool.query('SELECT 1');
        console.log('✅ Database connection successful.');
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        // Завершуємо процес, якщо не можемо підключитися до БД
        process.exit(1);
    }
}

// Експортуємо пул, щоб використовувати його в моделях
module.exports = {
    pool,
    checkConnection
};