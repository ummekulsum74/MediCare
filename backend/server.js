require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDatabase = require('./config/db');
const apiRoutes = require('./routes');

const app = express();
app.disable('x-powered-by');
const allowedOrigins = new Set(
  (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((origin) => origin.trim()),
);
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
}));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'MediCare API' }));
app.use('/api', apiRoutes);
app.use((_req, res) => res.status(404).json({ message: 'The requested endpoint was not found.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors).map((item) => item.message).join(' ') });
  }
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid resource identifier.' });
  if (error.code === 11000) return res.status(409).json({ message: 'A record with that value already exists.' });
  return res.status(error.status || 500).json({
    message: error.status ? error.message : 'Something went wrong. Please try again.',
  });
});

const port = Number(process.env.PORT) || 5000;
connectDatabase()
  .then(() => app.listen(port, () => console.log(`MediCare API listening on http://localhost:${port}`)))
  .catch((error) => {
    console.error('Unable to start the API:', error);
    process.exitCode = 1;
  });
