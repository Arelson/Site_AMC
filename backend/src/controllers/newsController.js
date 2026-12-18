import prisma from "../database/prisma.js";
import { logAction } from "../utils/logger.js";
import { removeUploadSafe } from "../utils/fileUtils.js";
import { isSafeUrl } from "../utils/validators.js";

export const createNews = async (req, res) => {
  try {
    // 1. Recebe também o bannerUrl (caso o admin tenha colado um link)
    const { titulo, corpo, palavrasChave, bannerUrl } = req.body;
    const userId = req.userId;

    if (!titulo || !corpo || corpo === "<p></p>") {
      return res
        .status(400)
        .json({ error: "O título e o conteúdo da notícia são obrigatórios." });
    }

    // 2. Começa assumindo a URL digitada (se houver) ou null (se for apenas texto do Tiptap)
    const urlInformada = bannerUrl ? String(bannerUrl).trim() : "";
    const temArquivoBanner = Boolean(req.files?.banner?.length);

    if (!temArquivoBanner && urlInformada && !isSafeUrl(urlInformada)) {
      return res
        .status(400)
        .json({ error: "A URL do banner deve começar com http:// ou https://." });
    }

    let bannerPath = urlInformada || null;
    let pdfPath = null;

    // 3. Se o admin subiu um arquivo físico, o arquivo tem prioridade e sobrescreve
    if (req.files) {
      if (req.files.banner && req.files.banner.length > 0) {
        bannerPath = `/uploads/news/${req.files.banner[0].filename}`;
      }
      if (req.files.pdf && req.files.pdf.length > 0) {
        pdfPath = `/uploads/news/${req.files.pdf[0].filename}`;
      }
    }

    const novaNoticia = await prisma.news.create({
      data: {
        title: titulo,
        content: corpo,
        banner: bannerPath,
        pdfUrl: pdfPath,
        keywords: palavrasChave || null,
        status: "PUBLICADO",
        authorId: userId,
      },
    });

    await logAction(
      req.userId,
      'CREATE',
      'News',
      novaNoticia.id,
      {
        title: novaNoticia.title,
        message: `Notícia "${novaNoticia.title}" publicada no portal.`,
      }
    )

    return res.status(201).json({
      message: "Notícia criada com sucesso!",
      news: novaNoticia,
    });
  } catch (error) {
    console.error("Erro ao criar notícia no banco:", error);
    return res.status(500).json({ error: "Erro interno ao salvar a notícia." });
  }
};

export const deleteNews = async (req, res) => {
  try {
    const { id } = req.params;
    const newsId = Number(id);

    if (isNaN(newsId)) {
      return res.status(400).json({ error: "ID de notícia inválido." });
    }

    // 1. Busca a notícia antes para pegar os caminhos dos arquivos
    const noticia = await prisma.news.findUnique({ where: { id: newsId } });

    if (!noticia) {
      return res
        .status(404)
        .json({ error: "Notícia não encontrada ou já excluída." });
    }

    // 2. Exclui o registro do banco de dados
    await prisma.news.delete({
      where: { id: newsId },
    });

    // 3. Faxina física: apaga a foto e o PDF do HD do servidor
    await Promise.all([
      removeUploadSafe(noticia.banner),
      removeUploadSafe(noticia.pdfUrl),
    ]);

    await logAction(
      req.userId,
      'DELETE',
      'News',
      noticia.id,
      {
        title: noticia.title,
        message: `Notícia "${noticia.title}" excluída permanentemente.`,
      }
    )

    return res.status(200).json({
      message: "Notícia excluída permanentemente do portal da AMC.",
    });
  } catch (error) {
    console.error("Erro ao deletar notícia:", error);
    return res
      .status(500)
      .json({ error: "Falha interna ao tentar deletar o registro." });
  }
};

export const updateNews = async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, corpo, palavrasChave, bannerUrl, removeBanner } = req.body;
    const querRemoverBanner = removeBanner === true || removeBanner === "true";
    const newsId = Number(id);

    if (isNaN(newsId)) return res.status(400).json({ error: "ID inválido." });
    if (!titulo || !corpo || corpo === "<p></p>") {
      return res
        .status(400)
        .json({ error: "O título e o conteúdo não podem ficar vazios." });
    }

    // 1. Busca a notícia antiga para resgatar os arquivos atuais
    const noticiaAntiga = await prisma.news.findUnique({
      where: { id: newsId },
    });
    if (!noticiaAntiga) {
      return res.status(404).json({ error: "Notícia não encontrada." });
    }

    // Inicia os caminhos com o que já existe no banco
    let bannerPath = noticiaAntiga.banner;
    let pdfPath = noticiaAntiga.pdfUrl;
    const arquivosParaRemover = [];

    // 2. Se um NOVO banner for enviado, apaga o velho e substitui pelo novo
    if (req.files && req.files.banner && req.files.banner.length > 0) {
      if (noticiaAntiga.banner && noticiaAntiga.banner.startsWith("/uploads/")) {
        arquivosParaRemover.push(noticiaAntiga.banner);
      }
      bannerPath = `/uploads/news/${req.files.banner[0].filename}`;
    } else if (querRemoverBanner) {
      if (noticiaAntiga.banner && noticiaAntiga.banner.startsWith("/uploads/")) {
        arquivosParaRemover.push(noticiaAntiga.banner);
      }
      bannerPath = null;
    } else if (bannerUrl !== undefined) {
      const urlLimpa = String(bannerUrl || "").trim();
      if (urlLimpa === "") {
        if (noticiaAntiga.banner && noticiaAntiga.banner.startsWith("/uploads/")) {
          arquivosParaRemover.push(noticiaAntiga.banner);
        }
        bannerPath = null;
      } else if (urlLimpa !== noticiaAntiga.banner) {
        if (!urlLimpa.startsWith("/uploads/") && !isSafeUrl(urlLimpa)) {
          return res
            .status(400)
            .json({ error: "A URL do banner deve começar com http:// ou https://." });
        }
        if (noticiaAntiga.banner && noticiaAntiga.banner.startsWith("/uploads/")) {
          arquivosParaRemover.push(noticiaAntiga.banner);
        }
        bannerPath = urlLimpa;
      }
    }

    // 3. Se um NOVO PDF for enviado, apaga o velho e substitui pelo novo
    if (req.files && req.files.pdf && req.files.pdf.length > 0) {
      if (noticiaAntiga.pdfUrl) arquivosParaRemover.push(noticiaAntiga.pdfUrl);
      pdfPath = `/uploads/news/${req.files.pdf[0].filename}`;
    }

    // 4. Atualiza no Prisma
    const noticiaAtualizada = await prisma.news.update({
      where: { id: newsId },
      data: {
        title: titulo,
        content: corpo,
        banner: bannerPath,
        pdfUrl: pdfPath,
        keywords: palavrasChave || null,
      },
    });

    for (const arq of arquivosParaRemover) {
      removeUploadSafe(arq);
    }

    const camposAlterados = [];
    if (noticiaAtualizada.title !== noticiaAntiga.title) camposAlterados.push('título');
    if (noticiaAtualizada.content !== noticiaAntiga.content) camposAlterados.push('conteúdo');
    if (noticiaAtualizada.banner !== noticiaAntiga.banner) camposAlterados.push('banner');
    if (noticiaAtualizada.pdfUrl !== noticiaAntiga.pdfUrl) camposAlterados.push('anexo PDF');
    if (noticiaAtualizada.keywords !== noticiaAntiga.keywords) camposAlterados.push('palavras-chave');

    await logAction(req.userId, "UPDATE", "News", noticiaAtualizada.id, {
      title: noticiaAtualizada.title,
      message: `Notícia "${noticiaAtualizada.title}" atualizada${camposAlterados.length ? ` (${camposAlterados.join(', ')})` : ''}.`,
    });

    return res.status(200).json({
      message: "Notícia atualizada com sucesso!",
      news: noticiaAtualizada,
    });
  } catch (error) {
    console.error("Erro ao atualizar notícia:", error);
    return res
      .status(500)
      .json({ error: "Erro interno do servidor ao processar a atualização." });
  }
};

export const getPublicPortalNews = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || "";
    const category = req.query.category || "TODAS";

    const limit = 9;
    const skip = (page - 1) * limit;

    const dataLimite = new Date();
    dataLimite.setFullYear(dataLimite.getFullYear() - 2);

    const filtrosWhere = {
      createdAt: { gte: dataLimite },
      status: "PUBLICADO",
    };

    if (search.trim()) {
      const termoFormatado = search.trim().split(/\s+/).join(" | ");
      filtrosWhere.OR = [
        { title: { search: termoFormatado } },
        { content: { search: termoFormatado } },
        { keywords: { search: termoFormatado } },
      ];
    }

    if (category !== "TODAS") {
      filtrosWhere.keywords = {
        contains: category,
        mode: "insensitive",
      };
    }

    const noticias = await prisma.news.findMany({
      where: filtrosWhere,
      skip: skip,
      take: limit,
      include: {
        author: { select: { name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const totalNoticias = await prisma.news.count({ where: filtrosWhere });
    const totalPaginas = Math.ceil(totalNoticias / limit);

    return res.status(200).json({
      posts: noticias,
      totalPaginas,
      paginaAtual: page,
    });
  } catch (error) {
    console.error("Erro ao carregar feed público de notícias:", error);
    return res
      .status(500)
      .json({ error: "Erro ao carregar o portal de notícias." });
  }
};

export const getAdminNews = async (req, res) => {
  try {
    const dataLimite = new Date();
    dataLimite.setFullYear(dataLimite.getFullYear() - 2);

    const noticiasAdmin = await prisma.news.findMany({
      where: { createdAt: { gte: dataLimite } },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(noticiasAdmin);
  } catch (error) {
    console.error("Erro na listagem da gestão de notícias:", error);
    return res
      .status(500)
      .json({ error: "Erro interno ao processar a lista de gestão." });
  }
};

export const getNewsById = async (req, res) => {
  try {
    const { id } = req.params;
    const noticia = await prisma.news.findUnique({
      where: { id: Number(id) },
      include: { author: { select: { name: true, avatarUrl: true } } },
    });

    if (!noticia) {
      return res
        .status(404)
        .json({ error: "A notícia solicitada não foi encontrada." });
    }

    // Notícias em rascunho/ocultas só são visíveis para administradores
    if (noticia.status !== "PUBLICADO" && req.userRole !== "ADMIN") {
      return res
        .status(404)
        .json({ error: "A notícia solicitada não foi encontrada." });
    }

    return res.status(200).json(noticia);
  } catch (error) {
    console.error("Erro ao buscar notícia por ID:", error);
    return res
      .status(500)
      .json({ error: "Erro interno ao processar a requisição." });
  }
};

export const updateStatusNews = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const statusValidos = ["PUBLICADO", "RASCUNHO", "OCULTO"];
    if (!statusValidos.includes(status)) {
      return res.status(400).json({ error: "Status inválido para notícia." });
    }

    const noticiaExiste = await prisma.news.findUnique({
      where: { id: Number(id) },
    });

    if (!noticiaExiste) {
      return res
        .status(404)
        .json({ error: "Notícia não encontrada no banco de dados." });
    }

    const noticiaAtualizada = await prisma.news.update({
      where: { id: Number(id) },
      data: { status },
    });

    await logAction(
      req.userId,
      'UPDATE',
      'News',
      noticiaAtualizada.id,
      {
        title: noticiaAtualizada.title,
        message: `Status da notícia "${noticiaAtualizada.title}" alterado de ${noticiaExiste.status} para ${noticiaAtualizada.status}.`,
      }
    );

    return res.status(200).json({
      message: "Status atualizado com sucesso!",
      noticia: noticiaAtualizada,
    });
  } catch (error) {
    console.error("Erro ao atualizar status da notícia:", error);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
};
