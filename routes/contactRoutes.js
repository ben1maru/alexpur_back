const express = require('express');
const router = express.Router();
const ContactController = require('../controllers/contactController');
const { authenticateToken } = require('../middleware/authMiddleware');

router.post('/', ContactController.submitMessage);
router.get('/', authenticateToken, ContactController.getAllMessages);

module.exports = router;