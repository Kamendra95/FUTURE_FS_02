const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load .env file
dotenv.config();

const authRoutes = require('./routes/authRoutes');
const leadRoutes = require('./routes/leadRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection - SIMPLE VERSION
mongoose.connect('mongodb://127.0.0.1:27017/crm')
    .then(() => console.log('✅ MongoDB Connected Successfully!'))
    .catch(err => {
        console.error('❌ MongoDB Connection Failed:', err.message);
        console.log('💡 Solution: Make sure MongoDB is running (check Services)');
    });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);

// Test route
app.get('/', (req, res) => {
    res.json({ message: '🚀 CRM API is running' });
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
});