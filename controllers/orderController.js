const OrderModel = require('../models/orderModel');

// Проста допоміжна функція для перевірки email
const isEmailValid = (email) => {
    const emailRegex = /\S+@\S+\.\S+/;
    return emailRegex.test(email);
};

class OrderController {
    static async getAllOrders(req, res) {
    try {
        const orders = await OrderModel.getAll();
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching orders' });
    }
}
     static async updateOrderStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;

            // Перевірка, чи передано новий статус
            if (!status) {
                return res.status(400).json({ message: 'Nový stav je povinný.' }); // Новий статус є обов'язковим.
            }
            
            const affectedRows = await OrderModel.updateStatus(parseInt(id), status);

            if (affectedRows > 0) {
                res.status(200).json({ message: 'Stav objednávky byl úspěšně aktualizován.' }); // Статус замовлення успішно оновлено.
            } else {
                res.status(404).json({ message: 'Objednávka nebyla nalezena.' }); // Замовлення не знайдено.
            }
        } catch (error) {
            res.status(500).json({ message: 'Chyba při aktualizaci stavu objednávky.', error: error.message }); // Помилка при оновленні статусу замовлення.
        }
    }
    /**
     * Створює нове замовлення на основі даних з тіла запиту,
     * попередньо провівши просту валідацію.
     */
    static async createOrder(req, res) {
        try {
            const { customer, items, totalAmount, paymentMethod, shipping } = req.body;

       
            if (!customer || !items || !totalAmount || !paymentMethod || !shipping) {
                return res.status(400).json({ message: 'Chybějící data objednávky.' });
            }
            if (!customer.name || !customer.email || !customer.phone) {
                return res.status(400).json({ message: 'Jméno, e-mail a telefon jsou povinné.' });
            }
            if (!isEmailValid(customer.email)) {
                return res.status(400).json({ message: 'Zadejte platnou e-mailovou adresu.' });
            }
            if (!Array.isArray(items) || items.length === 0) {
                return res.status(400).json({ message: 'Nákupní košík nesmí být prázdný.' });
            }
            if (!shipping.address || !shipping.city || !shipping.zip || !shipping.country) {
                return res.status(400).json({ message: 'Všechna pole adresy doručení jsou povinná.' });
            }

            const newOrder = await OrderModel.create({
                customer,
                items,
                totalAmount,
                paymentMethod,
                shipping
            });

            res.status(201).json({ 
                message: 'Order created successfully!', 
                orderId: newOrder.orderId,
                orderNumber: newOrder.orderNumber 
            });

        } catch (error) {
            res.status(500).json({ message: 'Error creating order', error: error.message });
        }
    }
}


module.exports = OrderController;