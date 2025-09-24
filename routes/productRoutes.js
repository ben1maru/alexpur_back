const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/productController');
const { authenticateToken } = require('../middleware/authMiddleware');

// --- Публічні маршрути ---

// Спочатку загальний список
router.get('/', ProductController.getProductsAndFilters);

// Потім статичний маршрут '/options'
router.get('/options', ProductController.getOptions); // Захищати його не потрібно, бо опції потрібні для публічної фільтрації

// І тільки в кінці динамічний маршрут '/:id'
router.get('/:id', ProductController.getProductById);


// --- Адмін маршрути ---
router.post('/', authenticateToken, ProductController.createProduct);
router.put('/:id', authenticateToken, ProductController.updateProduct);
router.delete('/:id', authenticateToken, ProductController.deleteProduct);

module.exports = router;