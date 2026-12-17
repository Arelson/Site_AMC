import crypto from 'crypto';

/**
 * Criptografia de dados sensíveis em repouso (AES-256-GCM).
 *
 * Formato armazenado: enc:v1:<iv>:<authTag>:<dados>   (partes em base64)
 * A chave vem de DATA_ENCRYPTION_KEY (64 caracteres hexadecimais = 32 bytes).
 * Gere uma com:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 */
const PREFIX = 'enc:v1:';

const getKey = () => {
  const hex = process.env.DATA_ENCRYPTION_KEY;
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error(
      'DATA_ENCRYPTION_KEY ausente ou inválida (use 64 caracteres hexadecimais / 32 bytes).',
    );
  }
  return Buffer.from(hex, 'hex');
};

export const isEncrypted = (value) => typeof value === 'string' && value.startsWith(PREFIX);

export const encrypt = (plain) => {
  if (plain === null || plain === undefined || plain === '') return plain;
  const text = String(plain);
  if (isEncrypted(text)) return text;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return PREFIX + [iv, tag, data].map((b) => b.toString('base64')).join(':');
};

/**
 * Descriptografa. Valores legados (texto puro, sem prefixo) são devolvidos como estão,
 * o que permite migrar os dados antigos gradualmente (veja scripts/encrypt-existing-data.js).
 */
export const decrypt = (stored) => {
  if (!isEncrypted(stored)) return stored;

  const [ivB64, tagB64, dataB64] = stored.slice(PREFIX.length).split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
};
