const jwt = require('jsonwebtoken');

module.exports = function(req, res, next) {
    // Get token from header
    const token = req.header('x-auth-token');
    
    console.log('Auth middleware - Token received:', token ? 'Yes' : 'No');
    
    // Check if no token
    if (!token) {
        console.log('Auth middleware - No token');
        return res.status(401).json({ 
            success: false, 
            message: 'No token, authorization denied' 
        });
    }
    
    // Verify token
    try {
        const decoded = jwt.verify(token, 'mysecretkey12345'); // Same secret as authRoutes
        console.log('Auth middleware - Token valid for:', decoded.email);
        req.user = decoded;
        next();
    } catch (error) {
        console.log('Auth middleware - Invalid token:', error.message);
        res.status(401).json({ 
            success: false, 
            message: 'Token is not valid' 
        });
    }
};