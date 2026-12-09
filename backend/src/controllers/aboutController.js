import prisma from '../database/prisma.js'; // Ajuste para o caminho real do seu prisma client
import { logAction } from '../utils/logger.js'; // Ajuste para o caminho real do seu logAction

const DIRETORIAS_VALIDAS = [
  'DIRETORIA_EXECUTIVA',
  'DIRETORIA_TECNICA',
  'CONSELHO_FISCAL',
  'RELACOES_INSTITUCIONAIS',
];

// ============================================================================
// 1. BUSCAR DADOS COMPLETOS DA PÁGINA "SOBRE" (Público)
// ============================================================================
export const getAboutData = async (req, res) => {
  try {
    const [sobre, diretorias, documentos] = await Promise.all([
      prisma.sobreAcademia.findUnique({
        where: { id: 1 },
      }),
      prisma.membroDiretoria.findMany({
        orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
        include: {
          member: {
            select: {
              id: true,
              name: true,
              cargo: true,
              cadeiraOcupacao: true,
              avatarUrl: true,
              linkLattes: true,
              user: {
                select: {
                  avatarUrl: true,
                },
              },
            },
          },
        },
      }),
      prisma.documentoSobre.findMany({
        orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
        include: {
          document: true,
        },
      }),
    ]);

    return res.status(200).json({
      sobre: sobre || {
        id: 1,
        ataOrigem: '',
        missao: '',
        visao: '',
        gestaoAtual: '',
      },
      diretorias,
      documentos,
    });
  } catch (error) {
    console.error('Erro ao carregar dados da página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar informações institucionais.' });
  }
};

// ============================================================================
// 2. ATUALIZAR TEXTOS INSTITUCIONAIS: ATA, MISSÃO, VISÃO E GESTÃO (Admin)
// ============================================================================
export const upsertAboutTexts = async (req, res) => {
  try {
    const { ataOrigem, missao, visao, valores, gestaoAtual } = req.body;

    if (!ataOrigem?.trim() || !missao?.trim() || !visao?.trim() || !valores.trim()) {
      return res.status(400).json({
        error: 'Os textos de Ata de Origem, Missão, Visão e Valores são obrigatórios.',
      });
    }

    const dados = {
      ataOrigem: ataOrigem.trim(),
      missao: missao.trim(),
      visao: visao.trim(),
      valores: valores.trim(),
      gestaoAtual: gestaoAtual ? gestaoAtual.trim() : null,
    };

    const sobreAtualizado = await prisma.sobreAcademia.upsert({
      where: { id: 1 },
      update: dados,
      create: {
        id: 1,
        ...dados,
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'SobreAcademia',
      1,
      { gestaoAtual: sobreAtualizado.gestaoAtual }
    );

    return res.status(200).json({
      message: 'Informações institucionais atualizadas com sucesso!',
      sobre: sobreAtualizado,
    });
  } catch (error) {
    console.error('Erro ao salvar textos da página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar textos institucionais.' });
  }
};

// ============================================================================
// 3. ADICIONAR INTEGRANTE EM UMA DIRETORIA / CONSELHO (Admin)
// ============================================================================
export const addBoardMember = async (req, res) => {
  try {
    const { diretoria, memberId, cargo, ordem } = req.body;

    if (!DIRETORIAS_VALIDAS.includes(diretoria)) {
      return res.status(400).json({ error: 'Tipo de diretoria inválido.' });
    }

    const memberIdNum = Number(memberId);
    if (!memberIdNum || Number.isNaN(memberIdNum)) {
      return res.status(400).json({ error: 'Selecione um membro válido.' });
    }

    if (!cargo || !cargo.trim()) {
      return res.status(400).json({ error: 'O cargo na diretoria é obrigatório.' });
    }

    const novoIntegrante = await prisma.membroDiretoria.create({
      data: {
        diretoria,
        memberId: memberIdNum,
        cargo: cargo.trim(),
        ordem: ordem !== undefined && ordem !== '' ? Number(ordem) : 0,
      },
      include: {
        member: {
          select: {
            id: true,
            name: true,
            cargo: true,
            cadeiraOcupacao: true,
            avatarUrl: true,
            user: { select: { avatarUrl: true } },
          },
        },
      },
    });

    await logAction(
      req.userId,
      'CREATE',
      'MembroDiretoria',
      novoIntegrante.id,
      { diretoria, memberName: novoIntegrante.member.name, cargo: novoIntegrante.cargo }
    );

    return res.status(201).json({
      message: 'Integrante adicionado à diretoria com sucesso!',
      integrante: novoIntegrante,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Este membro já está cadastrado nesta diretoria.',
      });
    }
    if (error.code === 'P2003') {
      return res.status(404).json({ error: 'Membro não encontrado.' });
    }
    console.error('Erro ao adicionar integrante na diretoria:', error);
    return res.status(500).json({ error: 'Erro interno ao adicionar integrante.' });
  }
};

// ============================================================================
// 4. EDITAR CARGO OU ORDEM DE INTEGRANTE DA DIRETORIA (Admin)
// ============================================================================
export const updateBoardMember = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const { diretoria, cargo, ordem } = req.body;
    const data = {};

    if (diretoria !== undefined) {
      if (!DIRETORIAS_VALIDAS.includes(diretoria)) {
        return res.status(400).json({ error: 'Tipo de diretoria inválido.' });
      }
      data.diretoria = diretoria;
    }

    if (cargo !== undefined) {
      if (!cargo.trim()) {
        return res.status(400).json({ error: 'O cargo não pode ficar vazio.' });
      }
      data.cargo = cargo.trim();
    }

    if (ordem !== undefined && ordem !== '') {
      data.ordem = Number(ordem);
    }

    const atualizado = await prisma.membroDiretoria.update({
      where: { id },
      data,
      include: {
        member: {
          select: {
            id: true,
            name: true,
            cargo: true,
            cadeiraOcupacao: true,
            avatarUrl: true,
            user: { select: { avatarUrl: true } },
          },
        },
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'MembroDiretoria',
      id,
      { diretoria: atualizado.diretoria, cargo: atualizado.cargo, ordem: atualizado.ordem }
    );

    return res.status(200).json({
      message: 'Integrante atualizado com sucesso!',
      integrante: atualizado,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Integrante não encontrado na diretoria.' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Este membro já está cadastrado na diretoria selecionada.',
      });
    }
    console.error('Erro ao atualizar integrante da diretoria:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar integrante.' });
  }
};

// ============================================================================
// 5. REMOVER INTEGRANTE DA DIRETORIA (Admin)
// ============================================================================
export const removeBoardMember = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const registro = await prisma.membroDiretoria.findUnique({
      where: { id },
      include: { member: { select: { name: true } } },
    });

    if (!registro) {
      return res.status(404).json({ error: 'Integrante não encontrado na diretoria.' });
    }

    await prisma.membroDiretoria.delete({
      where: { id },
    });

    await logAction(
      req.userId,
      'DELETE',
      'MembroDiretoria',
      id,
      { diretoria: registro.diretoria, memberName: registro.member.name }
    );

    return res.status(200).json({ message: 'Integrante removido da diretoria com sucesso!' });
  } catch (error) {
    console.error('Erro ao remover integrante da diretoria:', error);
    return res.status(500).json({ error: 'Erro interno ao remover integrante.' });
  }
};

// ============================================================================
// 6. VINCULAR DOCUMENTO PÚBLICO À PÁGINA "SOBRE" (Admin)
// ============================================================================
export const addAboutDocument = async (req, res) => {
  try {
    const { documentId, tituloExibicao, ordem } = req.body;

    const docIdNum = Number(documentId);
    if (!docIdNum || Number.isNaN(docIdNum)) {
      return res.status(400).json({ error: 'Selecione um documento público válido.' });
    }

    const vinculo = await prisma.documentoSobre.create({
      data: {
        documentId: docIdNum,
        tituloExibicao: tituloExibicao ? tituloExibicao.trim() : null,
        ordem: ordem !== undefined && ordem !== '' ? Number(ordem) : 0,
      },
      include: {
        document: true,
      },
    });

    await logAction(
      req.userId,
      'CREATE',
      'DocumentoSobre',
      vinculo.id,
      { documentId: docIdNum, title: vinculo.document.title }
    );

    return res.status(201).json({
      message: 'Documento vinculado à página Sobre com sucesso!',
      documentoVinculado: vinculo,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Este documento já está anexado na página Sobre.',
      });
    }
    if (error.code === 'P2003') {
      return res.status(404).json({ error: 'Documento público não encontrado.' });
    }
    console.error('Erro ao vincular documento na página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao vincular documento.' });
  }
};

// ============================================================================
// 7. ATUALIZAR TÍTULO DE EXIBIÇÃO OU ORDEM DO DOCUMENTO VINCULADO (Admin)
// ============================================================================
export const updateAboutDocument = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const { tituloExibicao, ordem } = req.body;
    const data = {};

    if (tituloExibicao !== undefined) {
      data.tituloExibicao = tituloExibicao ? tituloExibicao.trim() : null;
    }

    if (ordem !== undefined && ordem !== '') {
      data.ordem = Number(ordem);
    }

    const atualizado = await prisma.documentoSobre.update({
      where: { id },
      data,
      include: {
        document: true,
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'DocumentoSobre',
      id,
      { tituloExibicao: atualizado.tituloExibicao, ordem: atualizado.ordem }
    );

    return res.status(200).json({
      message: 'Vínculo do documento atualizado com sucesso!',
      documentoVinculado: atualizado,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Documento vinculado não encontrado.' });
    }
    console.error('Erro ao atualizar vínculo do documento:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar documento.' });
  }
};

// ============================================================================
// 8. DESVINCULAR DOCUMENTO DA PÁGINA "SOBRE" (Admin)
// ============================================================================
export const removeAboutDocument = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const registro = await prisma.documentoSobre.findUnique({
      where: { id },
      include: { document: { select: { title: true } } },
    });

    if (!registro) {
      return res.status(404).json({ error: 'Documento vinculado não encontrado.' });
    }

    await prisma.documentoSobre.delete({
      where: { id },
    });

    await logAction(
      req.userId,
      'DELETE',
      'DocumentoSobre',
      id,
      { title: registro.document.title }
    );

    return res.status(200).json({
      message: 'Documento removido da página Sobre (o arquivo original permanece no acervo público).',
    });
  } catch (error) {
    console.error('Erro ao desvincular documento da página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao remover vínculo do documento.' });
  }
};import prisma from '../database/prisma.js'; // Ajuste para o caminho real do seu prisma client
import { logAction } from '../utils/logger.js'; // Ajuste para o caminho real do seu logAction

const DIRETORIAS_VALIDAS = [
  'DIRETORIA_EXECUTIVA',
  'DIRETORIA_TECNICA',
  'CONSELHO_FISCAL',
  'RELACOES_INSTITUCIONAIS',
];

// ============================================================================
// 1. BUSCAR DADOS COMPLETOS DA PÁGINA "SOBRE" (Público)
// ============================================================================
export const getAboutData = async (req, res) => {
  try {
    const [sobre, diretorias, documentos] = await Promise.all([
      prisma.sobreAcademia.findUnique({
        where: { id: 1 },
      }),
      prisma.membroDiretoria.findMany({
        orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
        include: {
          member: {
            select: {
              id: true,
              name: true,
              cargo: true,
              cadeiraOcupacao: true,
              avatarUrl: true,
              linkLattes: true,
              user: {
                select: {
                  avatarUrl: true,
                },
              },
            },
          },
        },
      }),
      prisma.documentoSobre.findMany({
        orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
        include: {
          document: true,
        },
      }),
    ]);

    return res.status(200).json({
      sobre: sobre || {
        id: 1,
        ataOrigem: '',
        missao: '',
        visao: '',
        gestaoAtual: '',
      },
      diretorias,
      documentos,
    });
  } catch (error) {
    console.error('Erro ao carregar dados da página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao buscar informações institucionais.' });
  }
};

// ============================================================================
// 2. ATUALIZAR TEXTOS INSTITUCIONAIS: ATA, MISSÃO, VISÃO E GESTÃO (Admin)
// ============================================================================
export const upsertAboutTexts = async (req, res) => {
  try {
    const { ataOrigem, missao, visao, valores, gestaoAtual } = req.body;

    if (!ataOrigem?.trim() || !missao?.trim() || !visao?.trim() || !valores.trim()) {
      return res.status(400).json({
        error: 'Os textos de Ata de Origem, Missão, Visão e Valores são obrigatórios.',
      });
    }

    const dados = {
      ataOrigem: ataOrigem.trim(),
      missao: missao.trim(),
      visao: visao.trim(),
      valores: valores.trim(),
      gestaoAtual: gestaoAtual ? gestaoAtual.trim() : null,
    };

    const sobreAtualizado = await prisma.sobreAcademia.upsert({
      where: { id: 1 },
      update: dados,
      create: {
        id: 1,
        ...dados,
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'SobreAcademia',
      1,
      { gestaoAtual: sobreAtualizado.gestaoAtual }
    );

    return res.status(200).json({
      message: 'Informações institucionais atualizadas com sucesso!',
      sobre: sobreAtualizado,
    });
  } catch (error) {
    console.error('Erro ao salvar textos da página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar textos institucionais.' });
  }
};

// ============================================================================
// 3. ADICIONAR INTEGRANTE EM UMA DIRETORIA / CONSELHO (Admin)
// ============================================================================
export const addBoardMember = async (req, res) => {
  try {
    const { diretoria, memberId, cargo, ordem } = req.body;

    if (!DIRETORIAS_VALIDAS.includes(diretoria)) {
      return res.status(400).json({ error: 'Tipo de diretoria inválido.' });
    }

    const memberIdNum = Number(memberId);
    if (!memberIdNum || Number.isNaN(memberIdNum)) {
      return res.status(400).json({ error: 'Selecione um membro válido.' });
    }

    if (!cargo || !cargo.trim()) {
      return res.status(400).json({ error: 'O cargo na diretoria é obrigatório.' });
    }

    const novoIntegrante = await prisma.membroDiretoria.create({
      data: {
        diretoria,
        memberId: memberIdNum,
        cargo: cargo.trim(),
        ordem: ordem !== undefined && ordem !== '' ? Number(ordem) : 0,
      },
      include: {
        member: {
          select: {
            id: true,
            name: true,
            cargo: true,
            cadeiraOcupacao: true,
            avatarUrl: true,
            user: { select: { avatarUrl: true } },
          },
        },
      },
    });

    await logAction(
      req.userId,
      'CREATE',
      'MembroDiretoria',
      novoIntegrante.id,
      { diretoria, memberName: novoIntegrante.member.name, cargo: novoIntegrante.cargo }
    );

    return res.status(201).json({
      message: 'Integrante adicionado à diretoria com sucesso!',
      integrante: novoIntegrante,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Este membro já está cadastrado nesta diretoria.',
      });
    }
    if (error.code === 'P2003') {
      return res.status(404).json({ error: 'Membro não encontrado.' });
    }
    console.error('Erro ao adicionar integrante na diretoria:', error);
    return res.status(500).json({ error: 'Erro interno ao adicionar integrante.' });
  }
};

// ============================================================================
// 4. EDITAR CARGO OU ORDEM DE INTEGRANTE DA DIRETORIA (Admin)
// ============================================================================
export const updateBoardMember = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const { diretoria, cargo, ordem } = req.body;
    const data = {};

    if (diretoria !== undefined) {
      if (!DIRETORIAS_VALIDAS.includes(diretoria)) {
        return res.status(400).json({ error: 'Tipo de diretoria inválido.' });
      }
      data.diretoria = diretoria;
    }

    if (cargo !== undefined) {
      if (!cargo.trim()) {
        return res.status(400).json({ error: 'O cargo não pode ficar vazio.' });
      }
      data.cargo = cargo.trim();
    }

    if (ordem !== undefined && ordem !== '') {
      data.ordem = Number(ordem);
    }

    const atualizado = await prisma.membroDiretoria.update({
      where: { id },
      data,
      include: {
        member: {
          select: {
            id: true,
            name: true,
            cargo: true,
            cadeiraOcupacao: true,
            avatarUrl: true,
            user: { select: { avatarUrl: true } },
          },
        },
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'MembroDiretoria',
      id,
      { diretoria: atualizado.diretoria, cargo: atualizado.cargo, ordem: atualizado.ordem }
    );

    return res.status(200).json({
      message: 'Integrante atualizado com sucesso!',
      integrante: atualizado,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Integrante não encontrado na diretoria.' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Este membro já está cadastrado na diretoria selecionada.',
      });
    }
    console.error('Erro ao atualizar integrante da diretoria:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar integrante.' });
  }
};

// ============================================================================
// 5. REMOVER INTEGRANTE DA DIRETORIA (Admin)
// ============================================================================
export const removeBoardMember = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const registro = await prisma.membroDiretoria.findUnique({
      where: { id },
      include: { member: { select: { name: true } } },
    });

    if (!registro) {
      return res.status(404).json({ error: 'Integrante não encontrado na diretoria.' });
    }

    await prisma.membroDiretoria.delete({
      where: { id },
    });

    await logAction(
      req.userId,
      'DELETE',
      'MembroDiretoria',
      id,
      { diretoria: registro.diretoria, memberName: registro.member.name }
    );

    return res.status(200).json({ message: 'Integrante removido da diretoria com sucesso!' });
  } catch (error) {
    console.error('Erro ao remover integrante da diretoria:', error);
    return res.status(500).json({ error: 'Erro interno ao remover integrante.' });
  }
};

// ============================================================================
// 6. VINCULAR DOCUMENTO PÚBLICO À PÁGINA "SOBRE" (Admin)
// ============================================================================
export const addAboutDocument = async (req, res) => {
  try {
    const { documentId, tituloExibicao, ordem } = req.body;

    const docIdNum = Number(documentId);
    if (!docIdNum || Number.isNaN(docIdNum)) {
      return res.status(400).json({ error: 'Selecione um documento público válido.' });
    }

    const vinculo = await prisma.documentoSobre.create({
      data: {
        documentId: docIdNum,
        tituloExibicao: tituloExibicao ? tituloExibicao.trim() : null,
        ordem: ordem !== undefined && ordem !== '' ? Number(ordem) : 0,
      },
      include: {
        document: true,
      },
    });

    await logAction(
      req.userId,
      'CREATE',
      'DocumentoSobre',
      vinculo.id,
      { documentId: docIdNum, title: vinculo.document.title }
    );

    return res.status(201).json({
      message: 'Documento vinculado à página Sobre com sucesso!',
      documentoVinculado: vinculo,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Este documento já está anexado na página Sobre.',
      });
    }
    if (error.code === 'P2003') {
      return res.status(404).json({ error: 'Documento público não encontrado.' });
    }
    console.error('Erro ao vincular documento na página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao vincular documento.' });
  }
};

// ============================================================================
// 7. ATUALIZAR TÍTULO DE EXIBIÇÃO OU ORDEM DO DOCUMENTO VINCULADO (Admin)
// ============================================================================
export const updateAboutDocument = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const { tituloExibicao, ordem } = req.body;
    const data = {};

    if (tituloExibicao !== undefined) {
      data.tituloExibicao = tituloExibicao ? tituloExibicao.trim() : null;
    }

    if (ordem !== undefined && ordem !== '') {
      data.ordem = Number(ordem);
    }

    const atualizado = await prisma.documentoSobre.update({
      where: { id },
      data,
      include: {
        document: true,
      },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'DocumentoSobre',
      id,
      { tituloExibicao: atualizado.tituloExibicao, ordem: atualizado.ordem }
    );

    return res.status(200).json({
      message: 'Vínculo do documento atualizado com sucesso!',
      documentoVinculado: atualizado,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Documento vinculado não encontrado.' });
    }
    console.error('Erro ao atualizar vínculo do documento:', error);
    return res.status(500).json({ error: 'Erro interno ao atualizar documento.' });
  }
};

// ============================================================================
// 8. DESVINCULAR DOCUMENTO DA PÁGINA "SOBRE" (Admin)
// ============================================================================
export const removeAboutDocument = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }

    const registro = await prisma.documentoSobre.findUnique({
      where: { id },
      include: { document: { select: { title: true } } },
    });

    if (!registro) {
      return res.status(404).json({ error: 'Documento vinculado não encontrado.' });
    }

    await prisma.documentoSobre.delete({
      where: { id },
    });

    await logAction(
      req.userId,
      'DELETE',
      'DocumentoSobre',
      id,
      { title: registro.document.title }
    );

    return res.status(200).json({
      message: 'Documento removido da página Sobre (o arquivo original permanece no acervo público).',
    });
  } catch (error) {
    console.error('Erro ao desvincular documento da página Sobre:', error);
    return res.status(500).json({ error: 'Erro interno ao remover vínculo do documento.' });
  }
};