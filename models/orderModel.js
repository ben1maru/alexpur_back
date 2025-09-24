const { pool } = require('../config/db');
const transporter = require('../config/mailer'); // Імпортуємо наш мейлер
const CustomerModel = require('./customerModel');

class OrderModel {
    static async create(orderData) {
        const { customer, items, totalAmount, paymentMethod, shipping } = orderData;
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const customerId = await CustomerModel.findOrCreate(customer);
            const orderNumber = `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Date.now().toString().slice(-5)}`;

            const [orderResult] = await connection.query(
                `INSERT INTO orders (customer_id, order_number, total_amount, payment_method, shipping_address, shipping_city, shipping_zip, shipping_country, customer_details_json) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [customerId, orderNumber, totalAmount, paymentMethod, shipping.address, shipping.city, shipping.zip, shipping.country, JSON.stringify(customer)]
            );
            const newOrderId = orderResult.insertId;

            for (const item of items) {
                let sizeId = null;
                let coverId = null;

                if (item.selected_size_name) {
                    const [[sizeRow]] = await connection.query('SELECT id FROM sizes WHERE name = ?', [item.selected_size_name]);
                    if (sizeRow) sizeId = sizeRow.id;
                }

                if (item.selected_cover_name) {
                    const [[coverRow]] = await connection.query('SELECT id FROM covers WHERE name = ?', [item.selected_cover_name]);
                    if (coverRow) coverId = coverRow.id;
                }

                await connection.query(
                    `INSERT INTO order_items (order_id, product_id, quantity, price_per_item, selected_size_id, selected_cover_id) 
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [newOrderId, item.id, item.quantity, item.price, sizeId, coverId]
                );
            }

            await connection.commit();
            await this.sendOrderConfirmationEmail(customer.email, orderNumber, items, totalAmount);

            return { orderId: newOrderId, orderNumber };
        } catch (error) {
            await connection.rollback();
            console.error('Error creating order:', error);
            throw error;
        } finally {
            connection.release();
        }
    }
   static async updateStatus(orderId, newStatus) {
        try {
            // Отримуємо email клієнта та номер замовлення ДО оновлення
            const [[order]] = await pool.query(
                `SELECT c.email, o.order_number FROM orders o 
                 JOIN customers c ON o.customer_id = c.id
                 WHERE o.id = ?`,
                [orderId]
            );

            // Оновлюємо статус в базі даних
            const [result] = await pool.query('UPDATE orders SET status = ? WHERE id = ?', [newStatus, orderId]);

            // Якщо оновлення відбулося (знайдено замовлення) і є дані для email
            if (result.affectedRows > 0 && order) {
                await this.sendStatusUpdateEmail(order.email, order.order_number, newStatus);
            }

            return result.affectedRows;

        } catch (error) {
            console.error(`Error updating status for order ${orderId}:`, error);
            throw error;
        }
    }
    /**
     * Оновлює статус замовлення і відправляє email-повідомлення.
     * @param {number} orderId - ID замовлення.
     * @param {string} newStatus - Новий статус ('paid', 'shipped', etc.).
     */
    static async updateStatus(orderId, newStatus) {
        try {
            await pool.query('UPDATE orders SET status = ? WHERE id = ?', [newStatus, orderId]);
            
            // Отримуємо email клієнта та номер замовлення для відправки повідомлення
            const [[order]] = await pool.query(
                `SELECT c.email, o.order_number FROM orders o 
                 JOIN customers c ON o.customer_id = c.id
                 WHERE o.id = ?`,
                [orderId]
            );

            if (order) {
                await this.sendStatusUpdateEmail(order.email, order.order_number, newStatus);
            }
        } catch (error) {
            console.error(`Error updating status for order ${orderId}:`, error);
            throw error;
        }
    }
static async getAll() {
    try {
        const [orders] = await pool.query(`
            SELECT o.*, c.name as customer_name, c.email as customer_email 
            FROM orders o 
            JOIN customers c ON o.customer_id = c.id 
            ORDER BY o.order_date DESC
        `);

        const itemPromises = orders.map(order => 
            pool.query(`
                SELECT 
                    oi.quantity, 
                    oi.price_per_item, 
                    p.name as product_name,
                    s.name as size_name,      
                    cv.name as cover_name    
                FROM order_items oi 
                JOIN products p ON oi.product_id = p.id
                LEFT JOIN sizes s ON oi.selected_size_id = s.id     
                LEFT JOIN covers cv ON oi.selected_cover_id = cv.id 
                WHERE oi.order_id = ?`, 
                [order.id]
            )
        );

        const itemResults = await Promise.all(itemPromises);

        orders.forEach((order, index) => {
            order.items = itemResults[index][0];
        });
        
        return orders;
    } catch (error) {
        console.error('Error fetching all orders:', error);
        throw error;
    }
}
    static async sendOrderConfirmationEmail(customerEmail, orderNumber, items, totalAmount) {
        const mailOptions = {
            from: `"AlexPur" <${process.env.EMAIL_USER}>`,
            to: customerEmail,
            subject: `Potvrzení objednávky č. ${orderNumber}`,
            html: `
                <h1>Děkujeme za vaši objednávku!</h1>
                <p>Dobrý den,</p>
                <p>vaše objednávka číslo <strong>${orderNumber}</strong> byla úspěšně přijata a je zpracovávána.</p>
                <h3>Souhrn objednávky:</h3>
                <ul>
                    ${items.map(item => `<li>${item.name} - ${item.quantity} ks - ${item.price.toLocaleString()} Kč</li>`).join('')}
                </ul>
                <p><strong>Celková částka: ${totalAmount.toLocaleString()} Kč</strong></p>
                <p>S pozdravem,<br>Tým Purtex</p>
            `,
        };

        try {
            await transporter.sendMail(mailOptions);
            console.log(`Order confirmation email sent to ${customerEmail}`);
        } catch (error) {
            console.error(`Error sending confirmation email:`, error);
        }
    }

    /**
     * Відправляє email про зміну статусу замовлення.
     */
    static async sendStatusUpdateEmail(customerEmail, orderNumber, newStatus) {
        const statusTranslations = {
            paid: 'byla zaplacena',
            shipped: 'byla odeslána',
            completed: 'je kompletní',
            cancelled: 'byla zrušena'
        };
        const statusText = statusTranslations[newStatus] || `byl aktualizován na: ${newStatus}`;

        const mailOptions = {
            from: `"Purtex Shop" <${process.env.EMAIL_USER}>`,
            to: customerEmail,
            subject: `Aktualizace stavu objednávky č. ${orderNumber}`,
            html: `
                <h1>Stav vaší objednávky byl aktualizován</h1>
                <p>Dobrý den,</p>
                <p>stav vaší objednávky číslo <strong>${orderNumber}</strong> ${statusText}.</p>
                <p>S pozdravem,<br>Tým Purtex</p>
            `,
        };
        try {
            await transporter.sendMail(mailOptions);
            console.log(`Status update email for order ${orderNumber} sent to ${customerEmail}`);
        } catch (error) {
            console.error(`Error sending status update email:`, error);
        }
    }
}

module.exports = OrderModel;