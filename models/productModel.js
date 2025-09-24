const { pool } = require('../config/db');

class ProductModel {
    /**
     * Отримує всі товари, приєднуючи до кожного головне зображення.
     */
    static async getAll(filters = {}) {
        try {
            let params = [];
            let whereClauses = [];
            let joins = '';

            let sql = `
                SELECT DISTINCT
                    p.*, 
                    pi.image_url AS imageUrl 
                FROM 
                    products p
                LEFT JOIN 
                    product_images pi ON p.id = pi.product_id AND pi.sort_order = 0
            `;

            if (filters.sizes && filters.sizes.length > 0) {
                joins += ` JOIN product_sizes ps ON p.id = ps.product_id JOIN sizes s ON ps.size_id = s.id`;
                whereClauses.push(`s.name IN (?)`);
                params.push(filters.sizes);
            }

            if (filters.covers && filters.covers.length > 0) {
                joins += ` JOIN product_covers pc ON p.id = pc.product_id JOIN covers c ON pc.cover_id = c.id`;
                whereClauses.push(`c.name IN (?)`);
                params.push(filters.covers);
            }

            sql += joins;

            if (filters.price) {
                whereClauses.push('p.price <= ?');
                params.push(filters.price);
            }
            
            if (whereClauses.length > 0) {
                sql += ` WHERE ${whereClauses.join(' AND ')}`;
            }

            const [rows] = await pool.query(sql, params);
            return rows;
        } catch (error) {
            console.error('Error fetching filtered products:', error);
            throw error;
        }
    }

static async getById(id) {
    try {
        const [productRows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
        if (productRows.length === 0) return null;
        const product = productRows[0];

        const [imagesRows] = await pool.query('SELECT image_url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC', [id]);
        product.images = imagesRows.map(row => row.image_url);

        const [sizesRows] = await pool.query(
            `SELECT s.id, s.name FROM sizes s JOIN product_sizes ps ON s.id = ps.size_id WHERE ps.product_id = ?`,
            [id]
        );
        product.sizes = sizesRows;

        const [coversRows] = await pool.query(
            `SELECT c.id, c.name FROM covers c JOIN product_covers pc ON c.id = pc.cover_id WHERE pc.product_id = ?`,
            [id]
        );
        product.covers = coversRows;

        return product;
    } catch (error) {
        console.error(`Error fetching product with id ${id}:`, error);
        throw error;
    }
}
    static async getAllSizes() {
        const [rows] = await pool.query('SELECT id, name FROM sizes ORDER BY name ASC');
        return rows;
    }

    static async getAllCovers() {
        const [rows] = await pool.query('SELECT id, name FROM covers ORDER BY name ASC');
        return rows;
    }
    static async create(productData) {
        const { name, subtitle, description_html, price, product_code, delivery_time, tag, images, sizes, covers } = productData;
        
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [productResult] = await connection.query(
                `INSERT INTO products (name, subtitle, description_html, price, product_code, delivery_time, tag) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [name, subtitle, description_html, price, product_code, delivery_time, tag]
            );
            const newProductId = productResult.insertId;

            if (images && images.length > 0) {
                for (const [index, imageUrl] of images.entries()) {
                    await connection.query(
                        `INSERT INTO product_images (product_id, image_url, sort_order) VALUES (?, ?, ?)`,
                        [newProductId, imageUrl, index]
                    );
                }
            }
            
            if (sizes && sizes.length > 0) {
                for (const sizeId of sizes) {
                    await connection.query('INSERT INTO product_sizes (product_id, size_id) VALUES (?, ?)', [newProductId, sizeId]);
                }
            }

            if (covers && covers.length > 0) {
                for (const coverId of covers) {
                    await connection.query('INSERT INTO product_covers (product_id, cover_id) VALUES (?, ?)', [newProductId, coverId]);
                }
            }

            await connection.commit();
            return newProductId;

        } catch (error) {
            await connection.rollback();
            console.error('Error creating product:', error);
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * ОНОВЛЕНИЙ МЕТОД: Оновлює товар та його зв'язки.
     */
    static async update(id, productData) {
        const { name, subtitle, description_html, price, product_code, delivery_time, tag, images, sizes, covers } = productData;
        
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // 1. Оновлюємо основні дані товару
            await connection.query(
                `UPDATE products SET name = ?, subtitle = ?, description_html = ?, price = ?, 
                 product_code = ?, delivery_time = ?, tag = ? WHERE id = ?`,
                [name, subtitle, description_html, price, product_code, delivery_time, tag, id]
            );
            
            // 2. Оновлюємо зображення (видаляємо старі, додаємо нові)
            await connection.query('DELETE FROM product_images WHERE product_id = ?', [id]);
            if (images && images.length > 0) {
                for (const [index, imageUrl] of images.entries()) {
                    await connection.query('INSERT INTO product_images (product_id, image_url, sort_order) VALUES (?, ?, ?)', [id, imageUrl, index]);
                }
            }
            
            // 3. Оновлюємо розміри
            await connection.query('DELETE FROM product_sizes WHERE product_id = ?', [id]);
            if (sizes && sizes.length > 0) {
                for (const sizeId of sizes) {
                    await connection.query('INSERT INTO product_sizes (product_id, size_id) VALUES (?, ?)', [id, sizeId]);
                }
            }
            
            // 4. Оновлюємо покриття
            await connection.query('DELETE FROM product_covers WHERE product_id = ?', [id]);
            if (covers && covers.length > 0) {
                for (const coverId of covers) {
                    await connection.query('INSERT INTO product_covers (product_id, cover_id) VALUES (?, ?)', [id, coverId]);
                }
            }

            await connection.commit();
            return 1; // Повертаємо 1, щоб позначити успіх

        } catch (error) {
            await connection.rollback();
            console.error(`Error updating product with id ${id}:`, error);
            throw error;
        } finally {
            connection.release();
        }
    }
    /**
     * Видаляє товар за його ID.
     * @param {number} id - ID товару для видалення.
     * @returns {number} Кількість видалених рядків (має бути 1).
     */
    static async delete(id) {
        try {
            // Завдяки 'ON DELETE CASCADE' у схемі БД, пов'язані записи
            // в `product_images`, `product_sizes`, `product_covers` видаляться автоматично.
            const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
            return result.affectedRows;
        } catch (error)
        {
            console.error(`Error deleting product with id ${id}:`, error);
            throw error;
        }
    }
    /**
     * Отримує один товар за його ID разом з усіма пов'язаними даними.
     * @param {number} id - ID товару.
     */
    static async getById(id) {
        try {
            // 1. Отримуємо основну інформацію про товар
            const [productRows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
            if (productRows.length === 0) {
                return null; // Товар не знайдено
            }
            const product = productRows[0];

            // 2. Отримуємо всі зображення для цього товару
            const [imagesRows] = await pool.query('SELECT image_url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC', [id]);
            product.images = imagesRows.map(row => row.image_url);

            // 3. Отримуємо всі доступні розміри
            const [sizesRows] = await pool.query(
                `SELECT s.name FROM sizes s
                 JOIN product_sizes ps ON s.id = ps.size_id
                 WHERE ps.product_id = ?`,
                [id]
            );
            product.sizes = sizesRows.map(row => row.name);

            // 4. Отримуємо всі доступні покриття
            const [coversRows] = await pool.query(
                `SELECT c.name FROM covers c
                 JOIN product_covers pc ON c.id = pc.cover_id
                 WHERE pc.product_id = ?`,
                [id]
            );
            product.covers = coversRows.map(row => row.name);

            return product;
        } catch (error) {
            console.error(`Error fetching product with id ${id}:`, error);
            throw error;
        }
    }
}

module.exports = ProductModel;