const { pool } = require('../config/db');

class CustomerModel {
    /**
     * Знаходить клієнта за email. Якщо не знаходить, створює нового.
     * @param {object} customerData - Дані клієнта { name, email, phone }.
     * @returns {number} ID існуючого або нового клієнта.
     */
    static async findOrCreate(customerData) {
        const { name, email, phone } = customerData;
        try {
            // Перевіряємо, чи існує клієнт з таким email
            const [existingCustomers] = await pool.query('SELECT id FROM customers WHERE email = ?', [email]);

            if (existingCustomers.length > 0) {
                // Клієнт знайдений, повертаємо його ID
                return existingCustomers[0].id;
            } else {
                // Клієнт не знайдений, створюємо нового
                const [result] = await pool.query(
                    'INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)',
                    [name, email, phone]
                );
                return result.insertId;
            }
        } catch (error) {
            console.error('Error finding or creating customer:', error);
            throw error;
        }
    }
}

module.exports = CustomerModel;