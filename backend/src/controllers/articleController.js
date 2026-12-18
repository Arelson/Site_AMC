import prisma from "../database/prisma.js";
import { fromPath } from "pdf2pic";
import { logAction } from "../utils/logger.js";
import { canManage } from "../middlewares/authmiddleware.js";
import { processArticleCoverUpload, removeUploadSafe } from "../utils/fileUtils.js";
import { isSafeUrl } from "../utils/validators.js";
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PASTA_IMAGENS_AUTO = path.resolve(__dirname, "..", "..", "..", "uploads", "imagens");

const removerArquivoTemp = async (file) => {
  if (file?.path) {
    await fs.unlink(file.path).catch(() => {});
  }
};

/**
 * Fallback opcional: tenta extrair a primeira página do PDF via pdf2pic
 * caso o autor não tenha enviado um banner/capa personalizada.
 * Nunca interrompe o fluxo caso GraphicsMagick/Ghostscript não esteja disponível.
 */
const extrairCapaPdfFallback = async (caminhoFisicoPdf, filename) => {
  try {
    await fs.mkdir(PASTA_IMAGENS_AUTO, { recursive: true });
    const nomeBase = path.parse(filename).name;
    const conversor = fromPath(caminhoFisicoPdf, {
      density: 150,
      saveFilename: nomeBase,
      savePath: PASTA_IMAGENS_AUTO,
      format: "jpg",
      width: 800,
      height: 1131,
    });
    const resultado = await conversor(1);
    if (!resultado?.name) return null;

    const caminhoGerado = path.join(PASTA_IMAGENS_AUTO, resultado.name);
    const stats = await fs.stat(caminhoGerado).catch(() => null);
    if (!stats || stats.size === 0) {
      await fs.unlink(caminhoGerado).catch(() => {});
      return null;
    }

    return `/uploads/imagens/${resultado.name}`;
  } catch {
    return null;
  }
};

export const criarArtigo = async (req, res) => {
  const pdfFile = req.files?.pdf?.[0] || req.file || null;
  const bannerFile = req.files?.banner?.[0] || null;
  let coverSalva = null;
  let pdfSalvoUrl = null;

  try {
    const { title, abstract, keywords, bannerUrl } = req.body ?? {};
    const authorId = req.userId;

    if (!title || !String(title).trim()) {
      await Promise.all([removerArquivoTemp(pdfFile), removerArquivoTemp(bannerFile)]);
      return res.status(400).json({ error: "O título do artigo é obrigatório." });
    }

    if (!pdfFile) {
      await removerArquivoTemp(bannerFile);
      return res.status(400).json({ error: "O arquivo PDF é obrigatório." });
    }

    pdfSalvoUrl = `/uploads/articles/${pdfFile.filename}`;

    const urlInformada = String(bannerUrl || "").trim();
    if (!bannerFile && urlInformada && !isSafeUrl(urlInformada)) {
      await removeUploadSafe(pdfSalvoUrl);
      pdfSalvoUrl = null;
      return res.status(400).json({ error: "A URL do banner deve começar com http:// ou https://." });
    }

    let coverUrlDb = null;

    if (bannerFile) {
      coverSalva = await processArticleCoverUpload(bannerFile);
      coverUrlDb = coverSalva;
    } else if (urlInformada) {
      coverUrlDb = urlInformada;
    } else {
      coverSalva = await extrairCapaPdfFallback(pdfFile.path, pdfFile.filename);
      coverUrlDb = coverSalva;
    }

    const novoArtigo = await prisma.article.create({
      data: {
        title: String(title).trim(),
        abstract: abstract || "",
        keywords: keywords ? String(keywords).trim() : null,
        status: "PUBLICADO",
        pdfUrl: pdfSalvoUrl,
        coverImage: coverUrlDb,
        authorId,
      },
    });

    await logAction(authorId, "CREATE", "Article", novoArtigo.id, {
      title: novoArtigo.title,
      message: `Artigo científico "${novoArtigo.title}" publicado.`,
    });

    return res.status(201).json({
      mensagem: "Artigo publicado",
      artigo: novoArtigo,
    });
  } catch (error) {
    if (pdfSalvoUrl) await removeUploadSafe(pdfSalvoUrl);
    if (coverSalva) await removeUploadSafe(coverSalva);
    await removerArquivoTemp(bannerFile);

    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }

    console.error("Erro ao criar artigo:", error);
    return res.status(500).json({
      error: "Erro interno ao processar o artigo.",
    });
  }
};

export const listarArtigos = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || "";
    const limit = 9;
    const skip = (page - 1) * limit;

    const filtrosWhere = { status: "PUBLICADO" };

    if (search.trim()) {
      const termoFormatado = search.trim().split(/\s+/).join(" | ");

      filtrosWhere.OR = [
        { title: { search: termoFormatado } },
        { abstract: { search: termoFormatado } },
        { keywords: { search: termoFormatado } },
      ];
    }

    const [artigos, totalArtigos] = await Promise.all([
      prisma.article.findMany({
        where: filtrosWhere,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          author: {
            select: { name: true, avatarUrl: true },
          },
        },
      }),
      prisma.article.count({ where: filtrosWhere }),
    ]);

    return res.status(200).json({
      artigos, // Devolve a lista de artigos que o Feed do Frontend está esperando!
      totalPaginas: Math.ceil(totalArtigos / limit),
      paginaAtual: page,
    });
  } catch (e) {
    console.error("Erro na busca de artigos:", e);
    return res
      .status(500)
      .json({ error: "Error ao carregar o portal de artigos" });
  }
};

export const getArtigoById = async (req, res) => {
  try {
    const { id } = req.params;

    const artigo = await prisma.article.findUnique({
      where: { id: Number(id) },
      include: {
        author: { select: { name: true, avatarUrl: true } },
      },
    });

    if (!artigo || artigo.status !== "PUBLICADO") {
      return res.status(404).json({ error: "Artigo não encontrado" });
    }

    return res.status(200).json(artigo);
  } catch (err) {
    console.error("Erro ao buscar o artigo", err); // Erro de digitação "erro" corrigido aqui
    return res.status(500).json({ error: "Erro interno no sevidor" });
  }
};

export const updateArticle = async (req, res) => {
  const pdfFile = req.files?.pdf?.[0] || req.file || null;
  const bannerFile = req.files?.banner?.[0] || null;
  let novoPdfUrl = null;
  let novoBannerSalvo = null;

  try {
    const { id } = req.params;
    const { title, abstract, keywords, bannerUrl, removeBanner } = req.body ?? {};
    const querRemoverBanner = removeBanner === true || removeBanner === "true";

    // 1. Busca os dados antigos do banco antes de sobrescrever
    const artigoAntigo = await prisma.article.findUnique({
      where: { id: Number(id) },
    });

    if (!artigoAntigo) {
      await Promise.all([removerArquivoTemp(pdfFile), removerArquivoTemp(bannerFile)]);
      return res.status(404).json({ error: "Artigo não encontrado." });
    }

    // Somente o autor do artigo ou um administrador pode editar
    if (!canManage(req, artigoAntigo.authorId)) {
      await Promise.all([removerArquivoTemp(pdfFile), removerArquivoTemp(bannerFile)]);
      return res.status(403).json({ error: "Você não tem permissão para editar este artigo." });
    }

    let pdfUrlFinal = artigoAntigo.pdfUrl;
    let coverUrlFinal = artigoAntigo.coverImage;
    const arquivosParaRemover = [];

    if (pdfFile) {
      novoPdfUrl = `/uploads/articles/${pdfFile.filename}`;
      pdfUrlFinal = novoPdfUrl;
      if (artigoAntigo.pdfUrl) {
        arquivosParaRemover.push(artigoAntigo.pdfUrl);
      }
    }

    if (!title || !String(title).trim() || !pdfUrlFinal) {
      if (novoPdfUrl) await removeUploadSafe(novoPdfUrl);
      await removerArquivoTemp(bannerFile);
      return res.status(400).json({ error: "Título e documento PDF são obrigatórios." });
    }

    // 2. Resolução do banner/capa (upload > remoção > URL externa > fallback pdf2pic se PDF novo)
    if (bannerFile) {
      novoBannerSalvo = await processArticleCoverUpload(bannerFile);
      coverUrlFinal = novoBannerSalvo;
      if (artigoAntigo.coverImage && artigoAntigo.coverImage.startsWith("/uploads/")) {
        arquivosParaRemover.push(artigoAntigo.coverImage);
      }
    } else if (querRemoverBanner) {
      coverUrlFinal = null;
      if (artigoAntigo.coverImage && artigoAntigo.coverImage.startsWith("/uploads/")) {
        arquivosParaRemover.push(artigoAntigo.coverImage);
      }
    } else if (bannerUrl !== undefined) {
      const urlLimpa = String(bannerUrl || "").trim();
      if (urlLimpa === "") {
        coverUrlFinal = null;
        if (artigoAntigo.coverImage && artigoAntigo.coverImage.startsWith("/uploads/")) {
          arquivosParaRemover.push(artigoAntigo.coverImage);
        }
      } else if (urlLimpa !== artigoAntigo.coverImage) {
        if (!urlLimpa.startsWith("/uploads/") && !isSafeUrl(urlLimpa)) {
          if (novoPdfUrl) await removeUploadSafe(novoPdfUrl);
          return res.status(400).json({ error: "A URL do banner deve começar com http:// ou https://." });
        }
        coverUrlFinal = urlLimpa;
        if (artigoAntigo.coverImage && artigoAntigo.coverImage.startsWith("/uploads/")) {
          arquivosParaRemover.push(artigoAntigo.coverImage);
        }
      }
    } else if (
      pdfFile &&
      (!artigoAntigo.coverImage || artigoAntigo.coverImage.startsWith("/uploads/imagens/"))
    ) {
      const novaCapaAuto = await extrairCapaPdfFallback(pdfFile.path, pdfFile.filename);
      if (novaCapaAuto) {
        novoBannerSalvo = novaCapaAuto;
        coverUrlFinal = novaCapaAuto;
        if (artigoAntigo.coverImage && artigoAntigo.coverImage.startsWith("/uploads/")) {
          arquivosParaRemover.push(artigoAntigo.coverImage);
        }
      }
    }

    // 3. Atualiza o banco de dados
    const updatedArticle = await prisma.article.update({
      where: { id: Number(id) },
      data: {
        title: String(title).trim(),
        abstract: abstract ?? artigoAntigo.abstract,
        pdfUrl: pdfUrlFinal,
        coverImage: coverUrlFinal,
        keywords: keywords !== undefined ? (String(keywords).trim() || null) : artigoAntigo.keywords,
      },
    });

    for (const arq of arquivosParaRemover) {
      if (arq !== updatedArticle.pdfUrl && arq !== updatedArticle.coverImage) {
        removeUploadSafe(arq);
      }
    }

    const camposAlterados = [];
    if (updatedArticle.title !== artigoAntigo.title) camposAlterados.push("título");
    if (updatedArticle.abstract !== artigoAntigo.abstract) camposAlterados.push("resumo");
    if (updatedArticle.keywords !== artigoAntigo.keywords) camposAlterados.push("palavras-chave");
    if (updatedArticle.coverImage !== artigoAntigo.coverImage) camposAlterados.push("banner");
    if (pdfFile) camposAlterados.push("arquivo PDF");

    await logAction(req.userId, "UPDATE", "Article", updatedArticle.id, {
      title: updatedArticle.title,
      message: `Artigo "${updatedArticle.title}" atualizado${camposAlterados.length ? ` (${camposAlterados.join(", ")})` : ""}.`,
    });

    return res.status(200).json({
      message: "Artigo atualizado com sucesso",
      artigo: updatedArticle,
    });
  } catch (error) {
    if (novoPdfUrl) await removeUploadSafe(novoPdfUrl);
    if (novoBannerSalvo) await removeUploadSafe(novoBannerSalvo);
    await removerArquivoTemp(bannerFile);

    if (error.status === 400 && error.expose) {
      return res.status(400).json({ error: error.message });
    }

    console.error("Erro ao atualizar o artigo:", error);
    return res.status(500).json({ error: "Erro interno ao atualizar o artigo." });
  }
};

export const deleteArticle = async (req, res) => {
  try {
    const { id } = req.params;

    const artigoUrl = await prisma.article.findUnique({
      where: { id: Number(id) },
    });

    if (!artigoUrl) {
      return res.status(404).json({ error: "Artigo não encontrado." });
    }

    // Somente o autor do artigo ou um administrador pode excluir
    if (!canManage(req, artigoUrl.authorId)) {
      return res.status(403).json({ error: "Você não tem permissão para excluir este artigo." });
    }

    const artigo = await prisma.article.delete({
      where: { id: Number(id) },
    });

    await Promise.all([
      removeUploadSafe(artigoUrl.pdfUrl),
      removeUploadSafe(artigoUrl.coverImage),
    ]);

    await logAction(req.userId, "DELETE", "Article", artigo.id, {
      title: artigo.title,
      message: `Artigo "${artigo.title}" excluído permanentemente.`,
    });

    return res.status(200).json({ message: "Artigo deletado com sucesso" });
  } catch (error) {
    console.error("Erro ao deletar o artigo", error);
    return res.status(500).json({ error: "Erro interno ao deletar o artigo" });
  }
};
