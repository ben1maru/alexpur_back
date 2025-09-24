const jwt = require('jsonwebtoken');

/**
 * Middleware для перевірки JWT токена.
 * Він буде захищати маршрути, які вимагають автентифікації.
 */
const authenticateToken = (req, res, next) => {
 
    const authHeader = req.headers['authorization'];
  
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) {

        return res.status(401).json({ message: 'Authentication token is required.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or expired token.' });
        }

            req.user = user;

        next();
    });
};

module.exports = {
    authenticateToken,
};