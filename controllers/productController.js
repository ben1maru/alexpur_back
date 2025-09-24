const ProductModel = require('../models/productModel');

class ProductController {
    /**
     * Отримує всі товари та відправляє їх клієнту.
     */
    static async getAllProducts(req, res) {
        try {
            const products = await ProductModel.getAll();
            res.status(200).json(products);
        } catch (error) {
            res.status(500).json({ message: 'Error fetching products', error: error.message });
        }
    }

    /**
     * Отримує один товар за ID з URL та відправляє його клієнту.
     */
  static async getProductById(req, res) {
        try {
            const { id } = req.params;
            console.log(`[Controller] Received request for product ID: ${id}`); // ДОДАЄМО ЛОГ
            const product = await ProductModel.getById(parseInt(id));
            if (product) {
                res.status(200).json(product);
            } else {
                res.status(404).json({ message: 'Product not found' });
            }
        } catch (error) {
            res.status(500).json({ message: 'Error fetching product', error: error.message });
        }
    }

    /**
     * Створює новий товар.
     * Цей метод буде захищено middleware для перевірки адміна.
     */
    static async createProduct(req, res) {
        try {
            // Тут може бути валідація даних req.body
            const productData = req.body;
            const newProductId = await ProductModel.create(productData);
            res.status(201).json({ message: 'Product created successfully', productId: newProductId });
        } catch (error) {
            res.status(500).json({ message: 'Error creating product', error: error.message });
        }
    }
  static async getOptions(req, res) {
        try {
            const [sizes, covers] = await Promise.all([
                ProductModel.getAllSizes(),
                ProductModel.getAllCovers(),
            ]);
            res.status(200).json({ sizes, covers });
        } catch (error) {
            res.status(500).json({ message: 'Error fetching options' });
        }
    }
    /**
     * Оновлює існуючий товар.
     * Цей метод буде захищено middleware.
     */
    static async updateProduct(req, res) {
        try {
            const { id } = req.params;
            const productData = req.body;
            const affectedRows = await ProductModel.update(parseInt(id), productData);

            if (affectedRows > 0) {
                res.status(200).json({ message: 'Product updated successfully' });
            } else {
                res.status(404).json({ message: 'Product not found or data is the same' });
            }
        } catch (error) {
            res.status(500).json({ message: 'Error updating product', error: error.message });
        }
    }
 static async getProductsAndFilters(req, res) {
        try {
            // Отримуємо фільтри з параметрів запиту (req.query)
            const filters = {
                price: req.query.price ? parseFloat(req.query.price) : null,
                // Якщо прийшли розміри/покриття у вигляді рядка "size1,size2", перетворюємо їх на масив
                sizes: req.query.sizes ? req.query.sizes.split(',') : [],
                covers: req.query.covers ? req.query.covers.split(',') : [],
            };

            const [products, allSizes, allCovers] = await Promise.all([
                // Передаємо об'єкт з фільтрами в модель
                ProductModel.getAll(filters),
                ProductModel.getAllSizes(),
                ProductModel.getAllCovers(),
            ]);

            res.status(200).json({
                products,
                filters: {
                    sizes: allSizes,
                    covers: allCovers
                }
            });
        } catch (error) {
            res.status(500).json({ message: 'Error fetching products and filters', error: error.message });
        }
    }
    /**
     * Видаляє товар.
     * Цей метод буде захищено middleware.
     */
    static async deleteProduct(req, res) {
        try {
            const { id } = req.params;
            const affectedRows = await ProductModel.delete(parseInt(id));

            if (affectedRows > 0) {
                res.status(200).json({ message: 'Product deleted successfully' });
            } else {
                res.status(404).json({ message: 'Product not found' });
            }
        } catch (error) {
            res.status(500).json({ message: 'Error deleting product', error: error.message });
        }
    }
}

module.exports = ProductController;