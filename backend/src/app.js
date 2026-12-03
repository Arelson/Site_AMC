import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postVlogRoutes from './routes/postVlogRoutes.js';
import inviteRoutes from './routes/inviteRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import articleRoutes from './routes/articleRoutes.js';
import logRoutes from './routes/logRoutes.js';
import PublicDocsRoutes from './routes/PublicDocsRoutes.js';
import path from 'path';
import aboutRoutes from './routes/aboutRoutes.js'
import {fileURLToPath} from 'url'


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const origin = process.env.CORS_LINK

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

app.use(express.json());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use('/uploads', express.static(path.resolve(__dirname, '..', '..', 'uploads')))

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postVlogRoutes);
app.use('/api/invites', inviteRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/article', articleRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/docs', PublicDocsRoutes);
app.use('/api/about', aboutRoutes);

export default app;