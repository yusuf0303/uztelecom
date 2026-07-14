const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const apiRoutes = require('./routes/api');
const { initBot } = require('./bot/index');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());

// Serve uploaded selfies static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve React build files in production
app.use(express.static(path.join(__dirname, '../../frontend/dist')));

// API Routes
app.use('/api', apiRoutes);

// For SPA routing: Redirect any unknown requests to frontend index.html
app.get('*', (req, res, next) => {
  // If it starts with /api or is a file upload, don't serve React HTML
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../../frontend/dist', 'index.html'));
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Express API Server running on port ${PORT}`);
});

// Start Telegram Bot
initBot();
