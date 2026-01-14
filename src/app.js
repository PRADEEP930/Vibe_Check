const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import routes
const pollRoutes = require('./routes/polls');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Vibe Check Polling API'
  });
});

// API routes
app.use('/polls', pollRoutes);

// 404 handler - using middleware function instead of route pattern
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} does not exist`
  });
});

// Error handling middleware
app.use(errorHandler);

module.exports = app;