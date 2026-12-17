import bcrypt from 'bcrypt';
import prisma from '../database/prisma.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { signToken } from '../utils/jwt.js';
import {
  DUMMY_HASH,
  PASSWORD_MAX_LENGTH,
  hashPassword,
  isStrongPassword,
  isValidEmail,
  isSafeUrl,
  normalizeEmail,
} from '../utils/validators.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WEAK_PASSWORD_MSG =
  'A senha deve ter no mínimo 8 caracteres, incluindo letras, números e símbolos.';

const apagarAvatar = (urlRelativa) => {
  if (!urlRelativa || !urlRelativa.startsWith('/uploads/')) return;
  try {
    const alvo = path.resolve(__dirname, '..', '..', '..', urlRelativa.replace(/^\//, ''));
    if (fs.existsSync(alvo)) fs.unlinkSync(alvo);
  } catch (error) {
    console.error('Erro ao remover avatar antigo:', error.message);
  }
};

export const register = async (req, res) => {
  try {
    const { name, email, password, inviteCode } = req.body ?? {};

    if (![name, email, password, inviteCode].every((v) => typeof v === 'string' && v.trim())) {
      return res.status(400).json({
        error: 'Nome, e-mail, senha e código de convite são obrigatórios.',
      });
    }

    const emailNormalizado = normalizeEmail(email);
    const nomeLimpo = name.trim();

    if (nomeLimpo.length > 120) {
      return res.status(400).json({ error: 'Nome muito longo.' });
    }
    if (!isValidEmail(emailNormalizado)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: WEAK_PASSWORD_MSG });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: emailNormalizado } });
    if (existingUser) {
      return res.status(400).json({ error: 'Este email já está em uso.' });
    }

    const validCode = await prisma.inviteCode.findUnique({
      where: { code: inviteCode.trim() },
    });
    if (!validCode || validCode.isUsed) {
      return res.status(400).json({ error: 'Código de convite inválido ou já utilizado.' });
    }

    // Qualquer valor diferente de ADMIN vira MEMBER (nunca confia em texto livre)
    const role = validCode.role === 'ADMIN' ? 'ADMIN' : 'MEMBER';
    const hashedPassword = await hashPassword(password);

    const newUser = await prisma.$transaction(async (tx) => {
      // "Queima" o convite de forma atômica: se duas requisições disputarem
      // o mesmo código, só uma consegue (count === 1).
      const queimado = await tx.inviteCode.updateMany({
        where: { id: validCode.id, isUsed: false },
        data: { isUsed: true },
      });
      if (queimado.count !== 1) {
        throw new Error('INVITE_USED');
      }

      const user = await tx.user.create({
        data: { name: nomeLimpo, email: emailNormalizado, password: hashedPassword, role },
      });

      if (role === 'MEMBER') {
        const perfilExistente = await tx.member.findFirst({
          where: { email: { equals: emailNormalizado, mode: 'insensitive' }, userId: null },
        });

        if (perfilExistente) {
          await tx.member.update({ where: { id: perfilExistente.id }, data: { userId: user.id } });
        } else {
          await tx.member.create({
            data: { name: nomeLimpo, email: emailNormalizado, userId: user.id },
          });
        }
      }

      return user;
    });

    return res.status(201).json({
      name: newUser.name,
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });
  } catch (error) {
    if (error.message === 'INVITE_USED') {
      return res.status(400).json({ error: 'Código de convite inválido ou já utilizado.' });
    }
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Este email já está em uso.' });
    }
    console.error('Erro no cadastro:', error);
    return res.status(500).json({ error: 'Erro interno do servidor.' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
    }
    if (password.length > PASSWORD_MAX_LENGTH * 2) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizeEmail(email), mode: 'insensitive' } },
    });

    // Sempre executa um bcrypt.compare (mesmo sem usuário) para que o tempo de
    // resposta não revele se o e-mail existe.
    const isPasswordValid = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !isPasswordValid) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    return res.status(200).json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('Erro no login:', error);
    return res.status(500).json({ error: 'Erro interno do servidor.' });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true, role: true, createdAt: true, name: true },
    });
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    return res.status(200).json(user);
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

const textoOpcional = (valor, max) => {
  if (valor === undefined) return undefined;
  if (valor === null || valor === '') return null;
  return String(valor).trim().slice(0, max);
};

export const updateProfile = async (req, res) => {
  try {
    const { name, cargo, cadeiraOcupacao, linkLattes, bio, patronoId, linkORCID } = req.body ?? {};

    if (!isSafeUrl(linkLattes) || !isSafeUrl(linkORCID)) {
      return res.status(400).json({ error: 'Os links Lattes/ORCID devem começar com http:// ou https://.' });
    }

    const membroAtual = await prisma.member.findUnique({ where: { userId: req.userId } });

    let patronoIdFinal;
    if (patronoId !== undefined) {
      if (patronoId === '' || patronoId === null) {
        patronoIdFinal = null;
      } else {
        const idConvertido = Number(patronoId);
        if (Number.isNaN(idConvertido) || (membroAtual && idConvertido === membroAtual.id)) {
          return res.status(400).json({ error: 'Patrono selecionado é inválido.' });
        }
        patronoIdFinal = idConvertido;
      }
    }

    const dados = {
      name: name ? String(name).trim().slice(0, 120) : undefined,
      cargo: textoOpcional(cargo, 120),
      cadeiraOcupacao: textoOpcional(cadeiraOcupacao, 120),
      linkLattes: textoOpcional(linkLattes, 300),
      linkORCID: textoOpcional(linkORCID, 300),
      bio: textoOpcional(bio, 5000),
      patronoId: patronoIdFinal,
    };

    const updatedMember = await prisma.member.upsert({
      where: { userId: req.userId },
      update: dados,
      create: { ...dados, userId: req.userId, name: dados.name || 'Membro' },
    });

    return res.status(200).json({
      message: 'Perfil atualizado com sucesso!',
      member: updatedMember,
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar o perfil.' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const member = await prisma.member.findUnique({ where: { userId: req.userId } });

    if (!member) {
      return res.status(404).json({ error: 'Perfil de membro não encontrado.' });
    }

    return res.status(200).json(member);
  } catch (error) {
    console.error('Erro ao buscar perfil:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar o perfil.' });
  }
};

export const getAllMembers = async (req, res) => {
  try {
    const membros = await prisma.member.findMany({
      orderBy: { name: 'asc' },
      include: { user: { select: { avatarUrl: true } } },
    });
    return res.status(200).json(membros);
  } catch (error) {
    console.error('Erro ao buscar equipe:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar membros.' });
  }
};

// Busca UM membro específico pelo ID (rota pública)
export const getMemberById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const membro = await prisma.member.findUnique({
      where: { id },
      include: {
        user: {
          // NUNCA incluir o usuário inteiro: ele contém o hash da senha.
          select: {
            avatarUrl: true,
            posts: { where: { status: 'PUBLICADO' }, orderBy: { createdAt: 'desc' } },
          },
        },
      },
    });

    if (!membro) {
      return res.status(404).json({ error: 'Membro não encontrado.' });
    }

    return res.status(200).json(membro);
  } catch (error) {
    console.error('Erro ao buscar perfil do membro:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar perfil.' });
  }
};

export const updateAccount = async (req, res) => {
  try {
    const userId = req.userId;
    const { name, email, password } = req.body ?? {};

    const userAtual = await prisma.user.findUnique({ where: { id: userId } });
    if (!userAtual) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    const dataToUpdate = {};

    if (typeof name === 'string' && name.trim()) {
      dataToUpdate.name = name.trim().slice(0, 120);
    }

    if (typeof email === 'string' && email.trim()) {
      const novoEmail = normalizeEmail(email);
      if (novoEmail !== userAtual.email) {
        if (!isValidEmail(novoEmail)) {
          return res.status(400).json({ error: 'E-mail inválido.' });
        }
        const emailEmUso = await prisma.user.findUnique({ where: { email: novoEmail } });
        if (emailEmUso) return res.status(400).json({ error: 'Este e-mail já está sendo usado.' });
        dataToUpdate.email = novoEmail;
      }
    }

    if (typeof password === 'string' && password.trim()) {
      if (!isStrongPassword(password)) {
        return res.status(400).json({ error: WEAK_PASSWORD_MSG });
      }
      dataToUpdate.password = await hashPassword(password);
    }

    if (req.file) {
      dataToUpdate.avatarUrl = `/uploads/images/avatars/${req.file.filename}`;
    }

    if (Object.keys(dataToUpdate).length === 0) {
      return res.status(400).json({ error: 'Nenhum dado novo foi enviado.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
    });

    if (req.file) apagarAvatar(userAtual.avatarUrl);

    if (dataToUpdate.name || dataToUpdate.email) {
      const membro = await prisma.member.findUnique({ where: { userId } });
      if (membro) {
        await prisma.member.update({
          where: { userId },
          data: {
            name: dataToUpdate.name || membro.name,
            email: dataToUpdate.email || membro.email,
          },
        });
      }
    }

    return res.status(200).json({ message: 'Conta atualizada com sucesso!', user: updatedUser });
  } catch (error) {
    console.error('Erro ao atualizar a conta:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar os dados.' });
  }
};
