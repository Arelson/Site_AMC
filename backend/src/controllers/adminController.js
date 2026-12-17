import crypto from 'crypto';
import prisma from '../database/prisma.js';
import { logAction } from '../utils/logger.js';
import { processAvatarUpload, removeUploadSafe } from '../utils/fileUtils.js';
import { updateUserAccount } from '../services/accountService.js';
import { isSafeUrl } from '../utils/validators.js';

export const generateInviteCode = async (req, res) => {
  try {
    const role = req.body?.role ?? 'MEMBER';
    if (!['MEMBER', 'ADMIN'].includes(role)) {
      return res.status(400).json({ error: 'Papel inválido. Use MEMBER ou ADMIN.' });
    }

    // 8 bytes aleatórios criptograficamente seguros (64 bits de entropia)
    const randomCode = crypto.randomBytes(8).toString('hex').toUpperCase();

    const newInvite = await prisma.inviteCode.create({
      data: {
        code: randomCode,
        role: role,
        isUsed: false
      }
    })

    const papelLabel = role === 'ADMIN' ? 'Administrador' : 'Membro';
    await logAction(
      req.userId,
      'CREATE',
      'InviteCode',
      newInvite.id,
      {
        title: `Convite para ${papelLabel}`,
        message: `Código de convite gerado com perfil de ${papelLabel}.`,
      }
    )


    return res.status(201).json(newInvite);
  } catch (error) {
    console.error('Erro ao gerar convite:', error);
    return res.status(500).json({ error: 'Erro ao gerar código de convite.'});
  }
}

export const getInvites = async (req, res) => {
  try {
    const invites = await prisma.inviteCode.findMany({
      orderBy: { createdAt: 'desc' } 
    });

    res.json(invites);
  } catch (error) {
    res.status(500).json({
      error: 'Erro ao buscar os códigos de convite'
    });
  }
}

export const deleteInvite = async (req, res) => {
  try {
    const conviteRemovido = await prisma.inviteCode.delete({
      where: { id: Number(req.params.id) }
    });

    const papelLabel = conviteRemovido.role === 'ADMIN' ? 'Administrador' : 'Membro';
    await logAction(
      req.userId,
      'DELETE',
      'InviteCode',
      conviteRemovido.id,
      {
        title: `Convite #${conviteRemovido.id}`,
        message: `Código de convite (${papelLabel}) excluído.`,
      }
    )

    return res.status(200).json({ message: 'Código excluído com sucesso!' })
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erro ao excluir o código' });    
  }
}

export const updateUser = async (req, res) => {
  try {
    const updatedUser = await updateUserAccount({
      userId: req.userId,
      body: req.body,
      file: req.file,
    });

    return res.status(200).json({
      message: "Conta atualizada com sucesso!",
      user: updatedUser,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error("Erro ao atualizar a conta:", error);
    return res
      .status(500)
      .json({ error: "Erro interno ao atualizar os dados." });
  }
}

// 1. Lista todos os posts de todos os usuários
export const getAllPostsAdmin = async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      include: {
        // Traz o nome e email do autor para o admin saber de quem é o post
        author: { 
          select: { id: true, name: true, email: true } 
        } 
      },
      orderBy: { createdAt: 'desc' }
    });
    
    return res.status(200).json(posts);
  } catch (error) {
    console.error('Erro ao buscar todos os posts:', error);
    return res.status(500).json({ error: 'Erro ao buscar as publicações.' });
  }
};

// 2. Altera o status do post (ex: para BLOQUEADO ou REVISAO)
export const updatePostStatusAdmin = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // O frontend vai enviar qual o novo status

  // Validação simples de segurança
  const statusPermitidos = ['PUBLICADO', 'RASCUNHO', 'REVISAO', 'BLOQUEADO'];
  if (!statusPermitidos.includes(status)) {
    return res.status(400).json({ error: 'Status inválido fornecido.' });
  }

  try {
    const postAnterior = await prisma.post.findUnique({
      where: { id: Number(id) },
      select: { status: true, title: true }
    });

    const postAtualizado = await prisma.post.update({
      where: { id: Number(id) },
      data: { status }
    });

    await logAction(
      req.userId,
      'UPDATE',
      'Post',
      postAtualizado.id,
      {
        title: postAtualizado.title,
        message: postAnterior
          ? `Status da postagem "${postAtualizado.title}" alterado de ${postAnterior.status} para ${status}.`
          : `Status da postagem "${postAtualizado.title}" alterado para ${status}.`,
      }
    )

    return res.status(200).json({ 
      message: `Status atualizado para ${status} com sucesso!`, 
      post: postAtualizado 
    });
  } catch (error) {
    console.error('Erro ao atualizar status do post:', error);
    return res.status(500).json({ error: 'Erro ao atualizar a publicação.' });
  }
};

// 3. Exclui um post indevido definitivamente (se necessário)
export const deletePostAdmin = async (req, res) => {
  const { id } = req.params;

  try {
    const postExcluido = await prisma.post.delete({
      where: { id: Number(id) }
    });

    await logAction(
      req.userId,
      'DELETE',
      'Post',
      postExcluido.id,
      {
        title: postExcluido.title,
        message: `Postagem "${postExcluido.title}" excluída pela administração.`,
      }
    )
    
    return res.status(200).json({ message: 'Publicação excluída com sucesso!' });
  } catch (error) {
    console.error('Erro ao excluir post:', error);
    return res.status(500).json({ error: 'Erro ao excluir a publicação.' });
  }
};

export const criarMembroAdmin = async (req, res) => {
  let avatarUrlDb = null;

  try {
    const { name, cargo, cadeiraOcupacao, linkLattes, linkORCID, bio, patrono, patronoId, email } = req.body ?? {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: "O nome do membro é obrigatório." });
    }
    if (!isSafeUrl(linkLattes) || !isSafeUrl(linkORCID)) {
      return res.status(400).json({ error: "Os links Lattes/ORCID devem começar com http:// ou https://." });
    }

    const rawPatrono = patronoId !== undefined ? patronoId : patrono;
    let patronoIdFinal = null;
    if (rawPatrono !== undefined && rawPatrono !== '' && rawPatrono !== null) {
      const parsed = Number(rawPatrono);
      if (!Number.isInteger(parsed)) {
        return res.status(400).json({ error: "Patrono selecionado é inválido." });
      }
      patronoIdFinal = parsed;
    }

    if (req.file) {
      avatarUrlDb = await processAvatarUpload(req.file);
    }

    const novoMembro = await prisma.member.create({
      data: {
        name: String(name).trim().slice(0, 120),
        cargo: cargo || null,
        cadeiraOcupacao: cadeiraOcupacao || null,
        linkLattes: linkLattes || null,
        linkORCID: linkORCID || null,
        bio: bio || null,
        patronoId: patronoIdFinal,
        email: email || null,
        avatarUrl: avatarUrlDb,
      },
    });

    await logAction(
      req.userId,
      'CREATE',
      'Member',
      novoMembro.id,
      {
        title: novoMembro.name,
        message: `Membro "${novoMembro.name}" cadastrado${novoMembro.cargo ? ` como ${novoMembro.cargo}` : ''}.`,
      }
    )

    return res.status(201).json(novoMembro);
  } catch (error) {
    if (avatarUrlDb) await removeUploadSafe(avatarUrlDb);
    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }
    console.error("Erro ao criar membro pelo admin:", error);
    return res.status(500).json({ error: "Erro interno ao cadastrar membro." });
  }
};

export const atualizarMembroAdmin = async (req, res) => {
  let novoAvatarUrl = null;

  try {
    const { id } = req.params;
    const {
      name,
      cargo,
      cadeiraOcupacao,
      linkLattes,
      linkORCID,
      bio,
      patrono,
      patronoId,
      email,
    } = req.body ?? {};

    const membroId = Number(id);
    if (!Number.isInteger(membroId)) {
      return res.status(400).json({ error: 'ID de membro inválido.' });
    }

    if (!isSafeUrl(linkLattes) || !isSafeUrl(linkORCID)) {
      return res.status(400).json({ error: 'Os links Lattes/ORCID devem começar com http:// ou https://.' });
    }

    const membroAntigo = await prisma.member.findUnique({
      where: { id: membroId },
      select: {
        id: true,
        name: true,
        cargo: true,
        cadeiraOcupacao: true,
        linkLattes: true,
        linkORCID: true,
        bio: true,
        patronoId: true,
        avatarUrl: true,
        email: true,
        userId: true,
        user: { select: { avatarUrl: true } },
      },
    });

    if (!membroAntigo) {
      return res.status(404).json({ error: 'Membro não encontrado.' });
    }

    // Aceita tanto `patrono` quanto `patronoId` do frontend
    const valorPatrono = patronoId !== undefined ? patronoId : patrono;
    let patronoIdFinal = membroAntigo.patronoId;

    if (valorPatrono !== undefined) {
      if (valorPatrono === '' || valorPatrono === null) {
        patronoIdFinal = null;
      } else {
        const idConvertido = Number(valorPatrono);
        if (!Number.isInteger(idConvertido) || idConvertido === membroId) {
          return res.status(400).json({ error: 'Patrono selecionado é inválido.' });
        }
        patronoIdFinal = idConvertido;
      }
    }

    let avatarUrlFinal = membroAntigo.avatarUrl;
    let deletarFotoVelha = false;

    if (req.file) {
      novoAvatarUrl = await processAvatarUpload(req.file);
      avatarUrlFinal = novoAvatarUrl;
      deletarFotoVelha = true;
    }

    const membroAtualizado = await prisma.member.update({
      where: { id: membroId },
      data: {
        name: name ? String(name).trim().slice(0, 120) : membroAntigo.name,
        cargo: cargo || null,
        cadeiraOcupacao: cadeiraOcupacao || null,
        linkLattes: linkLattes || null,
        linkORCID: linkORCID || null,
        bio: bio || null,
        patronoId: patronoIdFinal,
        avatarUrl: avatarUrlFinal,
        email: email || membroAntigo.email,
        ...(deletarFotoVelha && membroAntigo.userId
          ? { user: { update: { avatarUrl: avatarUrlFinal } } }
          : {}),
      },
    });

    // Limpeza assíncrona das fotos antigas sem bloquear a resposta
    if (deletarFotoVelha) {
      const antigas = new Set(
        [membroAntigo.avatarUrl, membroAntigo.user?.avatarUrl].filter(
          (u) => u && u !== 'default.png' && u !== novoAvatarUrl,
        ),
      );
      for (const urlAntiga of antigas) removeUploadSafe(urlAntiga);
    }

    const camposAlterados = [];
    if (membroAtualizado.name !== membroAntigo.name) camposAlterados.push('nome');
    if (membroAtualizado.cargo !== membroAntigo.cargo) camposAlterados.push('cargo');
    if (membroAtualizado.cadeiraOcupacao !== membroAntigo.cadeiraOcupacao) camposAlterados.push('cadeira');
    if (membroAtualizado.bio !== membroAntigo.bio) camposAlterados.push('biografia');
    if (membroAtualizado.email !== membroAntigo.email) camposAlterados.push('e-mail');
    if (membroAtualizado.patronoId !== membroAntigo.patronoId) camposAlterados.push('patrono');
    if (membroAtualizado.linkLattes !== membroAntigo.linkLattes || membroAtualizado.linkORCID !== membroAntigo.linkORCID) camposAlterados.push('links acadêmicos');
    if (deletarFotoVelha) camposAlterados.push('foto');

    await logAction(
      req.userId,
      'UPDATE',
      'Member',
      membroAtualizado.id,
      {
        title: membroAtualizado.name,
        message: `Perfil do membro "${membroAtualizado.name}" atualizado${camposAlterados.length ? ` (${camposAlterados.join(', ')})` : ''}.`,
      }
    );

    return res.status(200).json({
      message: 'Membro atualizado com sucesso!',
      membro: membroAtualizado,
    });
  } catch (error) {
    if (novoAvatarUrl) await removeUploadSafe(novoAvatarUrl);
    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }
    console.error('Erro ao atualizar membro pelo admin:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar membro.' });
  }
};

export const deleteMember = async (req, res) => {
  const { id } = req.params;
  try {
    const member = await prisma.member.delete({
      where: { id: Number(id) },
    });

    if (member.avatarUrl && member.avatarUrl !== 'default.png') {
      removeUploadSafe(member.avatarUrl);
    }

    await logAction(
      req.userId,
      'DELETE',
      'Member',
      member.id,
      {
        title: member.name,
        message: `Membro "${member.name}" removido do quadro da academia.`,
      }
    )

    return res.status(200).json({mensagem: "Membro deletado com sucesso!"})
  } catch (error) {
    console.error("Erro ao deletar membro", error);
    return res.status(500).json({error:"Erro no servidor"})
  }
}

export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
      },
    });
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    return res.status(200).json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno do servidor" });
  }
};
