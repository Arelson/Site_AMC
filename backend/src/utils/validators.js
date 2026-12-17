import bcrypt from 'bcrypt';

export const BCRYPT_ROUNDS = 12;
// bcrypt só considera os primeiros 72 bytes da senha
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_REGEX = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

// Hash fictício usado para igualar o tempo de resposta quando o e-mail não existe
export const DUMMY_HASH = bcrypt.hashSync('senha-ficticia-para-timing', BCRYPT_ROUNDS);

export const isStrongPassword = (password) =>
  typeof password === 'string' &&
  password.length <= PASSWORD_MAX_LENGTH &&
  PASSWORD_REGEX.test(password);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

export const isValidEmail = (email) =>
  typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email);

// Aceita apenas http(s) — bloqueia "javascript:" e similares em links de perfil
export const isSafeUrl = (value) => {
  if (value === undefined || value === null || value === '') return true;
  try {
    const { protocol } = new URL(String(value));
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidCpf = (raw) => {
  const cpf = String(raw || '').replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digito = (len) => {
    let soma = 0;
    for (let i = 0; i < len; i++) soma += Number(cpf[i]) * (len + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
};

export const formatCpf = (cpf) => {
  const d = String(cpf || '').replace(/\D/g, '');
  return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : cpf;
};
