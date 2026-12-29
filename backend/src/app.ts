// Must be imported before the routers: patches Express 4 so a rejected
// promise inside an async handler is forwarded to the error middleware
// instead of crashing the process.
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import rateLimit from 'express-rate-limit';

import authRouter from './routes/auth';
import categoriesRouter from './routes/categories';
import subcategoriesRouter from './routes/subcategories';
import variantsRouter from './routes/variants';
import addonsRouter from './routes/addons';
import packagesRouter from './routes/packages';
import productsRouter from './routes/products';
import ordersRouter from './routes/orders';
import reportsRouter from './routes/reports';
import promotionsRouter from './routes/promotions';
import expensesRouter from './routes/expenses';
import usersRouter from './routes/users';
import shippingZonesRouter from './routes/shippingZones';
import settingsRouter from './routes/settings';

const app = express();

// CORS — restrict origins in production
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : true; // allow all in development when not set
app.use(cors({ origin: allowedOrigins, credentials: true }));

// Handle preflight requests explicitly (before rate limiters)
app.options('*', cors({ origin: allowedOrigins, credentials: true }));

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads
const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
app.use('/uploads', express.static(uploadDir));

// Rate limiting — strict for auth, relaxed for general API
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

// Swagger
const swaggerDocument = YAML.load(path.join(__dirname, '..', 'swagger.yaml')) as object;
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: 'Baba Abdullah Kitchen API',
  customCss: '.swagger-ui .topbar { background-color: #8B4513; }',
}));

// Routes
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/categories', apiLimiter, categoriesRouter);
app.use('/api/subcategories', apiLimiter, subcategoriesRouter);
app.use('/api/variants', apiLimiter, variantsRouter);
app.use('/api/addons', apiLimiter, addonsRouter);
app.use('/api/packages', apiLimiter, packagesRouter);
app.use('/api/products', apiLimiter, productsRouter);
app.use('/api/orders', apiLimiter, ordersRouter);
app.use('/api/reports', apiLimiter, reportsRouter);
app.use('/api/promotions', apiLimiter, promotionsRouter);
app.use('/api/expenses', apiLimiter, expensesRouter);
app.use('/api/users', apiLimiter, usersRouter);
app.use('/api/shipping-zones', apiLimiter, shippingZonesRouter);
app.use('/api/settings', apiLimiter, settingsRouter);

// Health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'baba-abdullah-kitchen-api' }));

// Global error handler — must stay last and keep all four arguments so
// Express recognises it as error middleware.
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);

  // Map common database failures to meaningful client errors rather than 500.
  let status = 500;
  let message = err?.message || 'Internal server error';

  switch (err?.code) {
    case 'ER_DUP_ENTRY':
      status = 409;
      message = 'Data dengan nilai unik yang sama sudah ada.';
      break;
    case 'ER_NO_REFERENCED_ROW':
    case 'ER_NO_REFERENCED_ROW_2':
      status = 400;
      message = 'Referensi tidak valid — data terkait tidak ditemukan.';
      break;
    case 'ER_ROW_IS_REFERENCED':
    case 'ER_ROW_IS_REFERENCED_2':
      status = 409;
      message = 'Data ini masih dipakai oleh data lain, tidak bisa dihapus.';
      break;
    case 'ER_NO_SUCH_TABLE':
      status = 500;
      message = 'Tabel database tidak ditemukan.';
      break;
  }

  // 4xx responses may echo the reason; 5xx should not leak internals.
  if (status === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error';
  }

  res.status(status).json({ error: message });
});

export default app;
