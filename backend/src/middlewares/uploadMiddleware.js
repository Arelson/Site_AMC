import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsRoot = path.resolve(__dirname, '..', '..', '..', 'uploads');

// A extensão do arquivo é definida pelo tipo MIME aceito (lista fechada),
// nunca pelo nome enviado pelo cliente. SVG/HTML ficam de fora de propósito (XSS).
const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PDF_MIMES = ['application/pdf'];

const badFile = (message) => {
  const err = new Error(message);
  err.status = 400;
  err.expose = true;
  return err;
};

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const randomName = (prefix, mimetype) =>
  `${prefix}-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${MIME_EXT[mimetype]}`;

const makeFilter = (allowed, message) => (req, file, cb) => {
  if (allowed.includes(file.mimetype)) return cb(null, true);
  return cb(badFile(message));
};

const makeStorage = (resolveDir, prefix) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      try {
        cb(null, ensureDir(resolveDir(req)));
      } catch (error) {
        cb(error);
      }
    },
    filename: (req, file, cb) => cb(null, randomName(prefix, file.mimetype)),
  });

const MB = 1024 * 1024;

// --- Artigos (PDF) ---
export const uploadPdf = multer({
  storage: makeStorage(() => path.join(uploadsRoot, 'articles'), 'artigo'),
  fileFilter: makeFilter(PDF_MIMES, 'Apenas arquivos .pdf são permitidos.'),
  limits: { fileSize: 10 * MB },
});

// --- Avatares (mantidos em memória para validação de magic bytes e otimização WebP via sharp) ---
export const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  fileFilter: makeFilter(IMAGE_MIMES, 'Envie uma imagem JPG, PNG, WEBP ou GIF.'),
  limits: { fileSize: 5 * MB, files: 1 },
});

// --- Notícias (banner + PDF) ---
export const uploadNews = multer({
  storage: makeStorage(() => path.join(uploadsRoot, 'news'), 'news'),
  fileFilter: makeFilter([...IMAGE_MIMES, ...PDF_MIMES], 'Formato inválido. Envie imagens ou arquivos PDF.'),
  limits: { fileSize: 10 * MB },
});

// --- Posts do blog (banner + PDF), separados por usuário ---
export const uploadPost = multer({
  storage: makeStorage((req) => {
    if (!req.userId) throw badFile('Usuário não autenticado.');
    return path.join(uploadsRoot, 'posts', String(Number(req.userId)));
  }, 'post'),
  fileFilter: makeFilter([...IMAGE_MIMES, ...PDF_MIMES], 'Formato inválido. Envie imagens ou arquivos PDF.'),
  limits: { fileSize: 10 * MB },
});

// --- Documentos institucionais (PDF) ---
export const uploadDocument = multer({
  storage: makeStorage(() => path.join(uploadsRoot, 'documents'), 'doc'),
  fileFilter: makeFilter(PDF_MIMES, 'Apenas PDF são permitidos.'),
  limits: { fileSize: 15 * MB },
});
