const nodemailer = require('nodemailer');
require('dotenv').config();


const transporter = nodemailer.createTransport({
    service: 'gmail', // Можна використовувати інші сервіси
    auth: {
        user: process.env.EMAIL_USER, // Ваша email-адреса
        pass: process.env.EMAIL_PASS, // Ваш пароль або пароль додатка
    },
});

// Додайте ці змінні у ваш .env файл:
// EMAIL_USER=your.email@gmail.com
// EMAIL_PASS=your_gmail_app_password

// Перевірка конфігурації (опціонально, але корисно)
transporter.verify((error, success) => {
    if (error) {
        console.error('❌ Mailer configuration error:', error);
    } else {
        console.log('✅ Mailer is configured and ready to send emails.');
    }
});

module.exports = transporter;