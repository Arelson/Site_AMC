import jwt from 'jsonwebtoken';

const ALGORITHM = 'HS256';

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET ausente ou fraco (mínimo de 32 caracteres).');
  }
  return secret;
};

export const assertJwtConfigured = () => {
  getSecret();
};

export const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, getSecret(), {
    algorithm: ALGORITHM,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });

// Fixa o algoritmo para impedir ataques de "alg confusion" / "alg: none"
export const verifyJwt = (token) =>
  jwt.verify(token, getSecret(), { algorithms: [ALGORITHM] });
