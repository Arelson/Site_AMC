import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_ROOT = path.resolve(__dirname, '..', '..', '..', 'uploads');
const AVATARS_DIR = path.join(UPLOADS_ROOT, 'images', 'avatars');
const EVENTS_DIR = path.join(UPLOADS_ROOT, 'events');
const ARTICLES_COVERS_DIR = path.join(UPLOADS_ROOT, 'articles', 'covers');

/**
 * Valida a assinatura real (magic bytes) do buffer de imagem.
 * Impede uploads falsificados que apenas alteram o cabeçalho Content-Type.
 */
export const hasValidImageSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // GIF: GIF87a ou GIF89a
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') return true;

  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') return true;

  return false;
};

/**
 * Remove um arquivo antigo de forma assíncrona e segura.
 * Garante que o alvo esteja estritamente dentro da pasta uploads/ (anti path-traversal).
 */
export const removeUploadSafe = async (relativeUrl) => {
  if (!relativeUrl || typeof relativeUrl !== 'string' || !relativeUrl.startsWith('/uploads/')) {
    return;
  }

  try {
    const cleanRel = relativeUrl.replace(/^\/+/, '');
    const targetPath = path.resolve(UPLOADS_ROOT, '..', cleanRel);
    const uploadsPrefix = UPLOADS_ROOT.endsWith(path.sep) ? UPLOADS_ROOT : UPLOADS_ROOT + path.sep;

    if (!targetPath.startsWith(uploadsPrefix)) {
      return;
    }

    await fs.unlink(targetPath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Erro ao remover arquivo antigo:', error.message);
    }
  }
};

/**
 * Processa e otimiza um avatar recebido em memória pelo Multer:
 * - Valida magic bytes reais da imagem;
 * - Corrige orientação EXIF e remove metadados sensíveis (GPS, câmera, etc.);
 * - Redimensiona para 400x400 (cover) e converte para WebP (qualidade 82);
 * - Grava de forma assíncrona em uploads/images/avatars/.
 */
export const processAvatarUpload = async (file) => {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    const err = new Error('Arquivo de imagem inválido.');
    err.status = 400;
    err.expose = true;
    throw err;
  }

  if (!hasValidImageSignature(file.buffer)) {
    const err = new Error('O arquivo enviado não é uma imagem válida (JPG, PNG, WEBP ou GIF).');
    err.status = 400;
    err.expose = true;
    throw err;
  }

  await fs.mkdir(AVATARS_DIR, { recursive: true });

  const filename = `avatar-${Date.now()}-${crypto.randomBytes(8).toString('hex')}.webp`;
  const outputPath = path.join(AVATARS_DIR, filename);

  try {
    await sharp(file.buffer, { limitInputPixels: 25_000_000 })
      .rotate()
      .resize(400, 400, { fit: 'cover', position: 'attention' })
      .webp({ quality: 82 })
      .toFile(outputPath);
  } catch {
    const err = new Error('Não foi possível processar a imagem enviada. Tente outro arquivo.');
    err.status = 400;
    err.expose = true;
    throw err;
  }

  return `/uploads/images/avatars/${filename}`;
};

/**
 * Processa e otimiza um banner de evento recebido em memória pelo Multer:
 * - Valida magic bytes reais da imagem;
 * - Corrige orientação EXIF e remove metadados;
 * - Redimensiona mantendo proporção (máx. 1400px de largura) e converte para WebP;
 * - Grava de forma assíncrona em uploads/events/.
 */
export const processEventBannerUpload = async (file) => {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    const err = new Error('Arquivo de imagem inválido.');
    err.status = 400;
    err.expose = true;
    throw err;
  }

  if (!hasValidImageSignature(file.buffer)) {
    const err = new Error('O arquivo enviado não é uma imagem válida (JPG, PNG, WEBP ou GIF).');
    err.status = 400;
    err.expose = true;
    throw err;
  }

  await fs.mkdir(EVENTS_DIR, { recursive: true });

  const filename = `event-${Date.now()}-${crypto.randomBytes(8).toString('hex')}.webp`;
  const outputPath = path.join(EVENTS_DIR, filename);

  try {
    await sharp(file.buffer, { limitInputPixels: 25_000_000 })
      .rotate()
      .resize({ width: 1400, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(outputPath);
  } catch {
    const err = new Error('Não foi possível processar a imagem de banner. Tente outro arquivo.');
    err.status = 400;
    err.expose = true;
    throw err;
  }

  return `/uploads/events/${filename}`;
};

/**
 * Processa e otimiza a imagem de capa/banner de um artigo científico:
 * - Aceita tanto arquivo em memória (file.buffer) quanto temporário em disco (file.path);
 * - Valida tamanho (máx. 8 MB) e magic bytes reais da imagem;
 * - Corrige orientação EXIF, remove metadados e converte para WebP (máx. 1200px);
 * - Remove o arquivo temporário em disco (se houver) ao finalizar.
 */
export const processArticleCoverUpload = async (file) => {
  const tempPath = file?.path || null;

  try {
    if (!file || (!Buffer.isBuffer(file.buffer) && !tempPath)) {
      const err = new Error('Arquivo de imagem inválido.');
      err.status = 400;
      err.expose = true;
      throw err;
    }

    if (file.size && file.size > 8 * 1024 * 1024) {
      const err = new Error('A imagem de banner deve ter no máximo 8 MB.');
      err.status = 400;
      err.expose = true;
      throw err;
    }

    const buffer = Buffer.isBuffer(file.buffer) ? file.buffer : await fs.readFile(tempPath);

    if (!hasValidImageSignature(buffer)) {
      const err = new Error('O arquivo enviado não é uma imagem válida (JPG, PNG, WEBP ou GIF).');
      err.status = 400;
      err.expose = true;
      throw err;
    }

    await fs.mkdir(ARTICLES_COVERS_DIR, { recursive: true });

    const filename = `cover-${Date.now()}-${crypto.randomBytes(8).toString('hex')}.webp`;
    const outputPath = path.join(ARTICLES_COVERS_DIR, filename);

    try {
      await sharp(buffer, { limitInputPixels: 25_000_000 })
        .rotate()
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(outputPath);
    } catch {
      const err = new Error('Não foi possível processar a imagem de banner. Tente outro arquivo.');
      err.status = 400;
      err.expose = true;
      throw err;
    }

    return `/uploads/articles/covers/${filename}`;
  } finally {
    if (tempPath) {
      await fs.unlink(tempPath).catch(() => {});
    }
  }
};
