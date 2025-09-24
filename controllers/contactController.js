const ContactMessageModel = require('../models/contactMessageModel');

class ContactController {
  

    static async submitMessage(req, res) {
        try {
            const { name, email, message } = req.body;

            if (!name || !email || !message) {
                return res.status(400).json({ message: 'All fields are required.' });
            }

            await ContactMessageModel.create({ name, email, message });

            res.status(201).json({ message: 'Message sent successfully!' });

        } catch (error) {
            res.status(500).json({ message: 'Error sending message', error: error.message });
        }
    }


    static async getAllMessages(req, res) {
        try {
            const messages = await ContactMessageModel.getAll();
            res.status(200).json(messages);
        } catch (error) {
            res.status(500).json({ message: 'Error fetching messages', error: error.message });
        }
    }
}

module.exports = ContactController;