import prisma from '../database/prisma.js';
import { verifyJwt } from '../utils/jwt.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
};

// Resolve o usuário a partir do token. O papel (role) é SEMPRE lido do banco,
// assim um admin rebaixado ou um usuário removido perde acesso imediatamente.
const resolveUser = async (token) => {
  const decoded = verifyJwt(token);
  return prisma.user.findUnique({
    where: { id: Number(decoded.id) },
    select: { id: true, role: true },
  });
};

export const verifyToken = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }

  try {
    const user = await resolveUser(token);
    if (!user) {
      return res.status(401).json({ error: 'Token inválido ou expirado' });
    }
    req.userId = user.id;
    req.userRole = user.role;
    return next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
};

// Autenticação opcional: rotas públicas que mostram mais dados ao dono/admin
export const optionalAuth = async (req, res, next) => {
  const token = extractToken(req);
  if (token) {
    try {
      const user = await resolveUser(token);
      if (user) {
        req.userId = user.id;
        req.userRole = user.role;
      }
    } catch {
      // token inválido em rota pública: segue como visitante
    }
  }
  return next();
};

export const isAdmin = (req, res, next) => {
  if (req.userRole !== 'ADMIN') {
    return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
  }
  next();
};

// Dono do recurso ou administrador
export const canManage = (req, ownerId) =>
  req.userRole === 'ADMIN' || Number(req.userId) === Number(ownerId);
