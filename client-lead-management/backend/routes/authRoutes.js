const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
require('dotenv').config(); // Add this line

// Admin Login - Using Environment Variables
router.post('/login', (req, res) => {
    try {
        const { email, password } = req.body;
        
        console.log('Login attempt:', { email, password });
        
        // Get credentials from .env file
        const adminEmail = process.env.ADMIN_EMAIL || 'kamendra302@gmail.com';
        const adminPassword = process.env.ADMIN_PASSWORD || '@admin302';
        
        if (email === adminEmail && password === adminPassword) {
            
            const token = jwt.sign(
                { email: email, role: 'admin' },
                process.env.JWT_SECRET || 'mysecretkey12345',
                { expiresIn: '1d' }
            );
            
            console.log('✅ Login successful');
            
            return res.json({
                success: true,
                token: token,
                message: 'Login successful'
            });
        } else {
            console.log('❌ Invalid credentials');
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;
