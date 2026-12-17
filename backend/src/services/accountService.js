import bcrypt from 'bcrypt';
import prisma from '../database/prisma.js';
import { processAvatarUpload, removeUploadSafe } from '../utils/fileUtils.js';
import {
  hashPassword,
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
} from '../utils/validators.js';

const WEAK_PASSWORD_MSG =
  'A senha deve ter no mínimo 8 caracteres, incluindo letras, números e símbolos.';

class AccountError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Atualiza a conta do usuário autenticado (ADMIN ou MEMBER) com:
 * - Leitura única e enxuta no banco (User + vínculo Member em 1 query);
 * - Validação completa antes de gravar imagem ou tocar no banco;
 * - Exigência da senha atual ao definir uma nova senha (padrão OWASP);
 * - Upload otimizado em WebP 400x400 via buffer em memória (zero lixo em disco);
 * - Escrita atômica (nested write sincronizando User e Member na mesma transação);
 * - Remoção assíncrona do avatar anterior somente após commit bem-sucedido.
 */
export const updateUserAccount = async ({ userId, body = {}, file = null }) => {
  const { name, email, password, currentPassword, removeAvatar } = body;

  const querRemoverAvatar = removeAvatar === true || removeAvatar === 'true';
  const querTrocarSenha = typeof password === 'string' && password.trim() !== '';

  // 1. Uma única consulta enxuta (só busca hash da senha se o usuário for alterá-la)
  const userAtual = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      password: querTrocarSenha,
      member: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
    },
  });

  if (!userAtual) {
    throw new AccountError(404, 'Usuário não encontrado.');
  }

  const userData = {};
  const memberData = {};

  // 2. Validações de texto antes de qualquer I/O de disco ou escrita no banco
  if (typeof name === 'string' && name.trim()) {
    const nomeLimpo = name.trim().slice(0, 120);
    if (nomeLimpo !== userAtual.name) {
      userData.name = nomeLimpo;
      memberData.name = nomeLimpo;
    }
  }

  if (typeof email === 'string' && email.trim()) {
    const novoEmail = normalizeEmail(email);
    if (novoEmail !== userAtual.email) {
      if (!isValidEmail(novoEmail)) {
        throw new AccountError(400, 'Informe um endereço de e-mail válido.');
      }
      userData.email = novoEmail;
      memberData.email = novoEmail;
    }
  }

  if (querTrocarSenha) {
    if (!isStrongPassword(password)) {
      throw new AccountError(400, WEAK_PASSWORD_MSG);
    }
    if (typeof currentPassword !== 'string' || !currentPassword) {
      throw new AccountError(400, 'Informe sua senha atual para definir uma nova senha.');
    }
    const senhaAtualCorreta = await bcrypt.compare(currentPassword, userAtual.password);
    if (!senhaAtualCorreta) {
      throw new AccountError(400, 'A senha atual informada está incorreta.');
    }
    userData.password = await hashPassword(password);
  }

  // 3. Processamento do avatar (somente após todas as validações acima passarem)
  let novoAvatarUrl = null;
  let deveRemoverAvatarAntigo = false;

  if (file) {
    novoAvatarUrl = await processAvatarUpload(file);
    userData.avatarUrl = novoAvatarUrl;
    memberData.avatarUrl = novoAvatarUrl;
    deveRemoverAvatarAntigo = true;
  } else if (querRemoverAvatar && (userAtual.avatarUrl || userAtual.member?.avatarUrl)) {
    userData.avatarUrl = null;
    memberData.avatarUrl = null;
    deveRemoverAvatarAntigo = true;
  }

  if (Object.keys(userData).length === 0) {
    throw new AccountError(400, 'Nenhuma alteração foi detectada para salvar.');
  }

  // 4. Escrita atômica: atualiza User e sincroniza Member na mesma operação
  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...userData,
        ...(userAtual.member && Object.keys(memberData).length > 0
          ? { member: { update: memberData } }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
      },
    });

    // 5. Limpeza assíncrona do avatar anterior (não bloqueia a resposta HTTP)
    if (deveRemoverAvatarAntigo) {
      const avataresAntigos = new Set(
        [userAtual.avatarUrl, userAtual.member?.avatarUrl].filter(
          (url) => url && url !== novoAvatarUrl,
        ),
      );
      for (const urlAntiga of avataresAntigos) {
        removeUploadSafe(urlAntiga);
      }
    }

    return updatedUser;
  } catch (error) {
    // Rollback do arquivo gravado caso o banco falhe (ex.: e-mail duplicado P2002)
    if (novoAvatarUrl) {
      await removeUploadSafe(novoAvatarUrl);
    }

    if (error.code === 'P2002') {
      throw new AccountError(409, 'Este e-mail já está sendo utilizado por outra conta.');
    }

    throw error;
  }
};
