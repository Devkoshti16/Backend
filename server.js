import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { loginHandler, verifyHandler, authenticate } from './api/auth.js';
import {
  getProducts, createProduct, updateProduct,
  deleteProduct,
} from './api/products.js';
const app = express();
const PORT = process.env.PORT || 5001;
// ---------------------------------------------------------------
// CORS — Allow frontend origins
// ---------------------------------------------------------------
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://jiteshpetrochemicals.vercel.app',
  process.env.FRONTEND_URL,
].filter(Boolean);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. Postman, curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
// ---------------------------------------------------------------
// Body Parsers (support base64 images up to 5MB)
// ---------------------------------------------------------------
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
// ---------------------------------------------------------------
// Health Check
// ---------------------------------------------------------------
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Jitesh Petrochemicals Backend API is running ✓',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});
// ---------------------------------------------------------------
// Auth Routes
// ---------------------------------------------------------------
app.post('/api/auth/login', loginHandler);
app.get('/api/auth/verify', verifyHandler);
// ---------------------------------------------------------------
// Product Routes
// Public:
//   GET  /api/products           → all products
//   GET  /api/products/:id       → single product
//
// Protected (JWT required):
//   POST   /api/products         → create product
//   PUT    /api/products/:id     → update product
//   DELETE /api/products/:id     → delete product
// ---------------------------------------------------------------
app.get('/api/products', getProducts);
app.get('/api/products/:id', getProducts);
app.post('/api/products', authenticate, createProduct);
app.put('/api/products/:id', authenticate, updateProduct);
app.delete('/api/products/:id', authenticate, deleteProduct);
// ---------------------------------------------------------------
// 404 Handler
// ---------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
});
// ---------------------------------------------------------------
// Global Error Handler
// ---------------------------------------------------------------
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
});
// ---------------------------------------------------------------
// Start Server
// ---------------------------------------------------------------
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║   Jitesh Petrochemicals Backend API      ║');
  console.log(`║   Running on: http://localhost:${PORT}     ║`);
  console.log('╚══════════════════════════════════════════╝');
  console.log('');
  console.log('Routes:');
  console.log('  GET  /                    → Health check');
  console.log('  POST /api/auth/login      → Admin login');
  console.log('  GET  /api/auth/verify     → Token verify');
  console.log('  GET  /api/products        → All products');
  console.log('  GET  /api/products/:id    → Single product');
  console.log('  POST /api/products        → Create (auth)');
  console.log('  PUT  /api/products/:id    → Update (auth)');
  console.log('  DEL  /api/products/:id    → Delete (auth)');
  console.log('');
});
