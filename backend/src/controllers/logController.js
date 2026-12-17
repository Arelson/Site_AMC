import prisma from "../database/prisma.js";
import { cleanOldLogs, LOG_RETENTION_DAYS } from "../utils/logger.js";

const ACOES_VALIDAS = ["CREATE", "UPDATE", "DELETE", "EXPORT"];

// Resolve o link para o item criado/alterado a partir da entidade e do entityId.
// Itens excluídos (DELETE) não recebem link porque não existem mais.
const resolverLinkItem = (log) => {
  if (log.action === "DELETE") return null;

  const id = log.entityId;
  switch (log.entity) {
    case "News":
      return id ? `/noticia/${id}` : null;
    case "Post":
      return id ? `/post/${id}` : null;
    case "Article":
      return id ? `/artigo/${id}` : null;
    case "Event":
    case "EventRegistration":
      return id ? `/eventos/${id}` : null;
    case "Member":
      return id ? `/members/${id}` : null;
    case "PublicDocument":
    case "docs":
      return "/docs/";
    case "SobreAcademia":
    case "MembroDiretoria":
    case "DocumentoSobre":
      return "/sobre/";
    default:
      return null;
  }
};

export const getActionsLog = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const action = typeof req.query.action === "string" ? req.query.action.trim().toUpperCase() : "";
    const entity = typeof req.query.entity === "string" ? req.query.entity.trim() : "";

    const baseWhere = req.userRole === "ADMIN" ? {} : { userId: req.userId };
    const where = { ...baseWhere };

    if (action && ACOES_VALIDAS.includes(action)) {
      where.action = action;
    }

    if (entity) {
      // Compatibilidade entre logs antigos ('docs') e novos ('PublicDocument')
      if (entity === "PublicDocument" || entity === "docs") {
        where.entity = { in: ["PublicDocument", "docs"] };
      } else {
        where.entity = entity;
      }
    }

    const skip = (page - 1) * limit;

    const [logs, totalLogs, contagemPorAcao] = await Promise.all([
      prisma.actionLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          user: {
            select: { name: true, email: true, avatarUrl: true, role: true },
          },
        },
      }),
      prisma.actionLog.count({ where }),
      prisma.actionLog.groupBy({
        by: ["action"],
        where: baseWhere,
        _count: { _all: true },
      }),
    ]);

    const resumo = { total: 0, CREATE: 0, UPDATE: 0, DELETE: 0, EXPORT: 0 };
    for (const item of contagemPorAcao) {
      const qtd = item._count._all;
      resumo.total += qtd;
      if (item.action in resumo) {
        resumo[item.action] = qtd;
      }
    }

    const totalPaginas = Math.max(1, Math.ceil(totalLogs / limit));
    const logsFormatados = logs.map((log) => ({
      ...log,
      targetUrl: resolverLinkItem(log),
    }));

    return res.status(200).json({
      logs: logsFormatados,
      paginaAtual: page,
      totalPaginas,
      totalLogs,
      limite: limit,
      retencaoDias: LOG_RETENTION_DAYS,
      resumo,
    });
  } catch (error) {
    console.error("Erro na busca dos logs:", error);
    return res.status(500).json({ error: "Erro ao buscar o histórico de atividades." });
  }
};

export const cleanupLogs = async (req, res) => {
  try {
    const { deletedCount, retentionDays, cutoffDate } = await cleanOldLogs(LOG_RETENTION_DAYS);

    return res.status(200).json({
      message:
        deletedCount > 0
          ? `${deletedCount} registro(s) com mais de ${retentionDays} dias foram removidos.`
          : `Nenhum registro com mais de ${retentionDays} dias encontrado para limpeza.`,
      deletedCount,
      retentionDays,
      cutoffDate,
    });
  } catch (error) {
    console.error("Erro ao limpar logs antigos:", error);
    return res.status(500).json({ error: "Erro ao executar a limpeza de logs." });
  }
};
