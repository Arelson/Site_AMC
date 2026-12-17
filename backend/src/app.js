import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postVlogRoutes from './routes/postVlogRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import articleRoutes from './routes/articleRoutes.js';
import logRoutes from './routes/logRoutes.js';
import PublicDocsRoutes from './routes/PublicDocsRoutes.js';
import aboutRoutes from './routes/aboutRoutes.js';
import ojsRoutes from './routes/ojsRoutes.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isTest = process.env.NODE_ENV === 'test';

// Atrás de proxy reverso (Nginx, etc.) informe quantos proxies: TRUST_PROXY=1
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

// Cabeçalhos de segurança (HSTS, nosniff, frameguard, remove X-Powered-By, ...)
// CORP "cross-origin" é necessário porque o front (outra origem) carrega /uploads
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS: lista de origens permitidas separadas por vírgula (CORS_LINK)
const allowedOrigins = (process.env.CORS_LINK || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

const limiter = (windowMs, limit, extra = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => isTest,
    message: { error: 'Muitas requisições. Tente novamente em alguns minutos.' },
    ...extra,
  });

const MIN = 60 * 1000;

app.use('/api', limiter(15 * MIN, 600));
// Força bruta de senha: só conta tentativas que falharam
app.use('/api/auth/login', limiter(15 * MIN, 10, { skipSuccessfulRequests: true }));
app.use('/api/auth/register', limiter(60 * MIN, 10));
app.post('/api/events/:id/register', limiter(60 * MIN, 20));

// Limite de corpo reduzido (antes: 50mb)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

app.use(
  '/uploads',
  express.static(path.resolve(__dirname, '..', '..', 'uploads'), { dotfiles: 'deny', index: false }),
);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postVlogRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/article', articleRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/docs', PublicDocsRoutes);
app.use('/api/about', aboutRoutes);
app.use('/api/ojs', ojsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
