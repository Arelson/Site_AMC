import prisma from "../database/prisma.js";

// Retenção padrão de 30 dias (limpeza mensal automática).
// Pode ser ajustada via LOG_RETENTION_DAYS no .env.
export const LOG_RETENTION_DAYS = Math.max(
  1,
  Number(process.env.LOG_RETENTION_DAYS) || 30,
);

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
let cleanupTimer = null;

export const logAction = async (
  userId,
  action,
  entity,
  entityId = null,
  details = null,
) => {
  try {
    const parsedEntityId =
      entityId !== null && entityId !== undefined && !Number.isNaN(Number(entityId))
        ? Number(entityId)
        : null;

    await prisma.actionLog.create({
      data: {
        userId: Number(userId),
        action,
        entity,
        entityId: parsedEntityId,
        details,
      },
    });
  } catch (error) {
    console.error("Erro ao registrar log de ação:", error);
  }
};

/**
 * Remove registros de log anteriores à janela mensal (padrão: 30 dias).
 */
export const cleanOldLogs = async (retentionDays = LOG_RETENTION_DAYS) => {
  const days = Math.max(1, Number(retentionDays) || LOG_RETENTION_DAYS);
  const cutoffDate = new Date(Date.now() - days * ONE_DAY_MS);

  const { count } = await prisma.actionLog.deleteMany({
    where: {
      createdAt: { lt: cutoffDate },
    },
  });

  return { deletedCount: count, cutoffDate, retentionDays: days };
};

/**
 * Inicia a rotina de limpeza mensal automática.
 * Verifica uma vez ao subir o servidor e depois a cada 24 horas (evita o limite
 * de 24,8 dias do setInterval no Node.js e sobrevive a reinícios do processo).
 */
export const startLogCleanupJob = () => {
  if (cleanupTimer) return cleanupTimer;

  const executarLimpeza = async () => {
    try {
      const { deletedCount } = await cleanOldLogs(LOG_RETENTION_DAYS);
      if (deletedCount > 0) {
        console.info(
          `Limpeza mensal de logs: ${deletedCount} registro(s) com mais de ${LOG_RETENTION_DAYS} dias removido(s).`,
        );
      }
    } catch (error) {
      console.error("Erro na limpeza automática de logs:", error.message);
    }
  };

  executarLimpeza();
  cleanupTimer = setInterval(executarLimpeza, ONE_DAY_MS);
  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  return cleanupTimer;
};
