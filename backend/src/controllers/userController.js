import prisma from '../database/prisma.js';

export const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true
      }
    })
    return res.status(200).json(users);
  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    return res.status(500).json({ error: 'Erro ao buscar a lista de usuários' });
  }
}

export const getUserById = async (req, res) => {
  const id = Number(req.params.id);
  // Cada usuário só consulta o próprio registro (admin pode consultar qualquer um)
  if (!Number.isInteger(id) || (req.userRole !== 'ADMIN' && id !== req.userId)) {
    return res.status(403).json({ error: 'Acesso negado.' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        avatarUrl: true,
      }
    })

    return res.status(200).json(user);
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    return res
      .status(500)
      .json({ error: "Erro ao buscar a foto do Usuario" });
  }
}
