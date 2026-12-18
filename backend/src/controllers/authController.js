import bcrypt from 'bcrypt';
import prisma from '../database/prisma.js';
import { signToken } from '../utils/jwt.js';
import { processAvatarUpload, removeUploadSafe } from '../utils/fileUtils.js';
import { updateUserAccount } from '../services/accountService.js';
import {
  DUMMY_HASH,
  PASSWORD_MAX_LENGTH,
  hashPassword,
  isStrongPassword,
  isValidEmail,
  isSafeUrl,
  normalizeEmail,
} from '../utils/validators.js';

const WEAK_PASSWORD_MSG =
  'A senha deve ter no mínimo 8 caracteres, incluindo letras, números e símbolos.';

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

    const [existingUser, validCode] = await Promise.all([
      prisma.user.findUnique({ where: { email: emailNormalizado }, select: { id: true } }),
      prisma.inviteCode.findUnique({ where: { code: inviteCode.trim() } }),
    ]);

    if (existingUser) {
      return res.status(400).json({ error: 'Este email já está em uso.' });
    }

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
          select: { id: true, avatarUrl: true },
        });

        if (perfilExistente) {
          await tx.member.update({ where: { id: perfilExistente.id }, data: { userId: user.id } });
          if (perfilExistente.avatarUrl) {
            await tx.user.update({
              where: { id: user.id },
              data: { avatarUrl: perfilExistente.avatarUrl },
            });
          }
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
      select: { id: true, name: true, email: true, role: true, password: true, avatarUrl: true },
    });

    // Sempre executa um bcrypt.compare (mesmo sem usuário) para que o tempo de
    // resposta não revele se o e-mail existe.
    const isPasswordValid = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !isPasswordValid) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    return res.status(200).json({
      token: signToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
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
      select: { id: true, name: true, email: true, role: true, avatarUrl: true, createdAt: true },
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
  let novoAvatarUrl = null;

  try {
    const { name, cargo, cadeiraOcupacao, linkLattes, bio, patronoId, linkORCID } = req.body ?? {};

    if (!isSafeUrl(linkLattes) || !isSafeUrl(linkORCID)) {
      return res
        .status(400)
        .json({ error: 'Os links Lattes/ORCID devem começar com http:// ou https://.' });
    }

    const membroAtual = await prisma.member.findUnique({
      where: { userId: req.userId },
      select: { id: true, avatarUrl: true, user: { select: { avatarUrl: true } } },
    });

    let patronoIdFinal;
    if (patronoId !== undefined) {
      if (patronoId === '' || patronoId === null) {
        patronoIdFinal = null;
      } else {
        const idConvertido = Number(patronoId);
        if (!Number.isInteger(idConvertido) || (membroAtual && idConvertido === membroAtual.id)) {
          return res.status(400).json({ error: 'Patrono selecionado é inválido.' });
        }
        patronoIdFinal = idConvertido;
      }
    }

    if (req.file) {
      novoAvatarUrl = await processAvatarUpload(req.file);
    }

    const nomeLimpo = typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : undefined;

    const dados = {
      ...(nomeLimpo !== undefined ? { name: nomeLimpo } : {}),
      ...(cargo !== undefined ? { cargo: textoOpcional(cargo, 120) } : {}),
      ...(cadeiraOcupacao !== undefined
        ? { cadeiraOcupacao: textoOpcional(cadeiraOcupacao, 120) }
        : {}),
      ...(linkLattes !== undefined ? { linkLattes: textoOpcional(linkLattes, 300) } : {}),
      ...(linkORCID !== undefined ? { linkORCID: textoOpcional(linkORCID, 300) } : {}),
      ...(bio !== undefined ? { bio: textoOpcional(bio, 5000) } : {}),
      ...(patronoIdFinal !== undefined ? { patronoId: patronoIdFinal } : {}),
      ...(novoAvatarUrl ? { avatarUrl: novoAvatarUrl } : {}),
    };

    const userSync = {
      ...(nomeLimpo ? { name: nomeLimpo } : {}),
      ...(novoAvatarUrl ? { avatarUrl: novoAvatarUrl } : {}),
    };

    const updatedMember = await prisma.$transaction(async (tx) => {
      const member = await tx.member.upsert({
        where: { userId: req.userId },
        update: dados,
        create: { ...dados, userId: req.userId, name: nomeLimpo || 'Membro' },
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          patrono: { select: { id: true, name: true, cadeiraOcupacao: true } },
        },
      });

      if (Object.keys(userSync).length > 0) {
        await tx.user.update({ where: { id: req.userId }, data: userSync });
      }

      return member;
    });

    if (novoAvatarUrl) {
      const antigos = new Set(
        [membroAtual?.avatarUrl, membroAtual?.user?.avatarUrl].filter(
          (u) => u && u !== novoAvatarUrl,
        ),
      );
      for (const urlAntiga of antigos) removeUploadSafe(urlAntiga);
    }

    return res.status(200).json({
      message: 'Perfil atualizado com sucesso!',
      member: updatedMember,
    });
  } catch (error) {
    if (novoAvatarUrl) await removeUploadSafe(novoAvatarUrl);
    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }
    if (error.code === 'P2003') {
      return res.status(400).json({ error: 'Patrono selecionado não foi encontrado.' });
    }
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar o perfil.' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const member = await prisma.member.findUnique({
      where: { userId: req.userId },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true, role: true },
        },
        patrono: {
          select: { id: true, name: true, cadeiraOcupacao: true },
        },
      },
    });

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
    // Otimização: quando o formulário de perfil precisa apenas da lista de patronos,
    // filtra direto no banco e retorna somente os campos necessários.
    if (req.query.onlyPatronos === 'true') {
      const patronos = await prisma.member.findMany({
        where: {
          cargo: { in: ['Patrono', 'Patronesse'], mode: 'insensitive' },
        },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, cadeiraOcupacao: true, cargo: true },
      });
      return res.status(200).json(patronos);
    }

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

// Busca UM membro específico pelo ID (rota pública) com paginação independente de posts e artigos
export const getMemberById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const parsePosInt = (val, fallback, max) => {
      const n = Number.parseInt(val, 10);
      if (!Number.isInteger(n) || n < 1) return fallback;
      return max ? Math.min(n, max) : n;
    };

    const postsPage = parsePosInt(req.query.postsPage, 1);
    const postsLimit = parsePosInt(req.query.postsLimit, 6, 24);
    const articlesPage = parsePosInt(req.query.articlesPage, 1);
    const articlesLimit = parsePosInt(req.query.articlesLimit, 6, 24);

    const membro = await prisma.member.findUnique({
      where: { id },
      include: {
        patrono: { select: { id: true, name: true } },
        user: {
          // NUNCA incluir o usuário inteiro: ele contém o hash da senha.
          select: {
            avatarUrl: true,
          },
        },
      },
    });

    if (!membro) {
      return res.status(404).json({ error: 'Membro não encontrado.' });
    }

    let posts = [];
    let totalPosts = 0;
    let articles = [];
    let totalArticles = 0;

    if (membro.userId) {
      const postsWhere = { authorId: membro.userId, status: 'PUBLICADO' };
      const articlesWhere = { authorId: membro.userId, status: 'PUBLICADO' };

      [posts, totalPosts, articles, totalArticles] = await Promise.all([
        prisma.post.findMany({
          where: postsWhere,
          orderBy: { createdAt: 'desc' },
          skip: (postsPage - 1) * postsLimit,
          take: postsLimit,
          select: {
            id: true,
            title: true,
            banner: true,
            keywords: true,
            createdAt: true,
          },
        }),
        prisma.post.count({ where: postsWhere }),
        prisma.article.findMany({
          where: articlesWhere,
          orderBy: { createdAt: 'desc' },
          skip: (articlesPage - 1) * articlesLimit,
          take: articlesLimit,
          select: {
            id: true,
            title: true,
            abstract: true,
            coverImage: true,
            keywords: true,
            createdAt: true,
          },
        }),
        prisma.article.count({ where: articlesWhere }),
      ]);
    }

    const totalPaginasPosts = Math.ceil(totalPosts / postsLimit);
    const totalPaginasArtigos = Math.ceil(totalArticles / articlesLimit);

    return res.status(200).json({
      ...membro,
      user: membro.user
        ? {
            avatarUrl: membro.user.avatarUrl,
            posts,
            articles,
          }
        : null,
      postsPaginacao: {
        itens: posts,
        total: totalPosts,
        paginaAtual: postsPage,
        totalPaginas: totalPaginasPosts,
        limite: postsLimit,
      },
      artigosPaginacao: {
        itens: articles,
        total: totalArticles,
        paginaAtual: articlesPage,
        totalPaginas: totalPaginasArtigos,
        limite: articlesLimit,
      },
    });
  } catch (error) {
    console.error('Erro ao buscar perfil do membro:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar perfil.' });
  }
};

export const updateAccount = async (req, res) => {
  try {
    const updatedUser = await updateUserAccount({
      userId: req.userId,
      body: req.body,
      file: req.file,
    });

    return res.status(200).json({
      message: 'Conta atualizada com sucesso!',
      user: updatedUser,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error('Erro ao atualizar a conta:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar os dados.' });
  }
};
