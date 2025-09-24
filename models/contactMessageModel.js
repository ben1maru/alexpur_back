const { pool } = require('../config/db');

class ContactMessageModel {

    static async create(messageData) {
        const { name, email, message } = messageData;
        try {
            await pool.query(
                'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
                [name, email, message]
            );
        } catch (error) {
            console.error('Error creating contact message:', error);
            throw error;
        }
    }

  
    static async getAll() {
        try {
            const [rows] = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
            return rows;
        } catch (error) {
            console.error('Error fetching all contact messages:', error);
            throw error;
        }
    }
}

module.exports = ContactMessageModel;