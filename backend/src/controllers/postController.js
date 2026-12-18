import prisma from "../database/prisma.js";
import { logAction } from "../utils/logger.js";
import { canManage } from "../middlewares/authmiddleware.js";
import { removeUploadSafe } from "../utils/fileUtils.js";
import { isSafeUrl } from "../utils/validators.js";

export const createPost = async (req, res) => {
  try {
    const { titulo, corpo, banner, palavrasChave, bannerUrl } = req.body;
    const userId = req.userId;

    if (!titulo || !corpo || corpo === "<p></p>") {
      return res
        .status(400)
        .json({ error: "O título e o conteúdo são obrigatórios." });
    }

    const urlInformada = bannerUrl ? String(bannerUrl).trim() : "";
    const temArquivoBanner = Boolean(req.files?.banner?.length);

    if (!temArquivoBanner && urlInformada && !isSafeUrl(urlInformada)) {
      return res
        .status(400)
        .json({ error: "A URL do banner deve começar com http:// ou https://." });
    }

    let bannerPath = urlInformada || null;
    let pdfPath = null;

    if (req.files) {
      if (req.files.banner && req.files.banner.length > 0) {
        bannerPath = `/uploads/posts/${userId}/${req.files.banner[0].filename}`;
      }
      if (req.files.pdf && req.files.pdf.length > 0) {
        pdfPath = `/uploads/posts/${userId}/${req.files.pdf[0].filename}`;
      }
    }

    const newPost = await prisma.post.create({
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
      'Post',
      newPost.id,
      {
        title: newPost.title,
        message: `Postagem "${newPost.title}" publicada no blog.`,
      }
    )

    return res
      .status(201)
      .json({ message: "Postagem criada com sucesso!", post: newPost });
  } catch (error) {
    console.error("Erro ao criar postagem:", error);
    return res
      .status(500)
      .json({ error: "Erro interno ao salvar a postagem." });
  }
};

export const readPosts = async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      where: {
        authorId: req.userId,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    return res.status(200).json(posts);
  } catch (error) {
    console.error("Erro ao buscar as postagens:", error);
    return res.status(500).json({ error: "Erro ao buscar as postagens." });
  }
};

export const getPostById = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId)) {
      return res.status(400).json({ error: "ID de postagem inválido." });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            name: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!post) {
      return res.status(404).json({ error: "Postagem não encontrada" });
    }

    res.set("Vary", "Authorization");

    // Rascunhos/em revisão/bloqueados só aparecem para o autor ou administradores
    if (post.status !== "PUBLICADO") {
      res.set("Cache-Control", "private, no-store");
      if (!canManage(req, post.authorId)) {
        return res.status(404).json({ error: "Postagem não encontrada" });
      }
    }

    return res.status(200).json(post);
  } catch (error) {
    console.error("Erro ao buscar postagem:", error);
    return res.status(500).json({ error: "Erro ao buscar a postagem." });
  }
};

export const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;
    const { titulo, corpo, palavrasChave, bannerUrl, removeBanner } = req.body;
    const querRemoverBanner = removeBanner === true || removeBanner === "true";

    if (!titulo || !corpo) {
      return res
        .status(400)
        .json({ error: "O título e o conteúdo são obrigatórios." });
    }

    const postAtual = await prisma.post.findUnique({
      where: {
        id: Number(id),
      },
    });

    if (!postAtual) {
      return res.status(404).json({ error: "Postagem não encontrada." });
    }

    // Somente o autor ou um administrador pode editar
    if (!canManage(req, postAtual.authorId)) {
      return res.status(403).json({ error: "Você não tem permissão para editar esta postagem." });
    }

    // 1. Inicia os caminhos com o que já existe no banco
    let bannerPath = postAtual.banner;
    let pdfPath = postAtual.pdfUrl;
    const arquivosParaRemover = [];

    // 2. Se um NOVO ARQUIVO FÍSICO de banner for enviado
    if (req.files && req.files.banner && req.files.banner.length > 0) {
      if (postAtual.banner && postAtual.banner.startsWith("/uploads/")) {
        arquivosParaRemover.push(postAtual.banner);
      }
      bannerPath = `/uploads/posts/${userId}/${req.files.banner[0].filename}`;
    } else if (querRemoverBanner) {
      if (postAtual.banner && postAtual.banner.startsWith("/uploads/")) {
        arquivosParaRemover.push(postAtual.banner);
      }
      bannerPath = null;
    } else if (bannerUrl !== undefined) {
      const urlLimpa = String(bannerUrl || "").trim();
      if (urlLimpa === "") {
        if (postAtual.banner && postAtual.banner.startsWith("/uploads/")) {
          arquivosParaRemover.push(postAtual.banner);
        }
        bannerPath = null;
      } else if (urlLimpa !== postAtual.banner) {
        if (!urlLimpa.startsWith("/uploads/") && !isSafeUrl(urlLimpa)) {
          return res
            .status(400)
            .json({ error: "A URL do banner deve começar com http:// ou https://." });
        }
        if (postAtual.banner && postAtual.banner.startsWith("/uploads/")) {
          arquivosParaRemover.push(postAtual.banner);
        }
        bannerPath = urlLimpa;
      }
    }

    // 4. Se um NOVO PDF for enviado, apaga o velho e substitui pelo novo
    if (req.files && req.files.pdf && req.files.pdf.length > 0) {
      if (postAtual.pdfUrl) {
        arquivosParaRemover.push(postAtual.pdfUrl);
      }
      pdfPath = `/uploads/posts/${userId}/${req.files.pdf[0].filename}`;
    }

    // 5. Atualiza no banco de dados
    const updatedPost = await prisma.post.update({
      where: { id: Number(id) },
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
    if (updatedPost.title !== postAtual.title) camposAlterados.push('título');
    if (updatedPost.content !== postAtual.content) camposAlterados.push('conteúdo');
    if (updatedPost.banner !== postAtual.banner) camposAlterados.push('banner');
    if (updatedPost.pdfUrl !== postAtual.pdfUrl) camposAlterados.push('anexo PDF');
    if (updatedPost.keywords !== postAtual.keywords) camposAlterados.push('palavras-chave');

    // 6. Regista no Histórico de Ações do Administrador
    await logAction(req.userId, "UPDATE", "Post", updatedPost.id, {
      title: updatedPost.title,
      message: `Postagem "${updatedPost.title}" atualizada${camposAlterados.length ? ` (${camposAlterados.join(', ')})` : ''}.`,
    });

    return res
      .status(200)
      .json({ message: "Postagem atualizada!", post: updatedPost });
  } catch (error) {
    console.error("Erro ao atualizar postagem:", error);
    return res
      .status(500)
      .json({ error: "Erro interno ao atualizar a postagem." });
  }
};

export const deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    const postAtual = await prisma.post.findUnique({
      where: {
        id: Number(id),
      },
    });

    if (!postAtual) {
      return res.status(404).json({ error: "Postagem não encontrada." });
    }

    // Somente o autor ou um administrador pode excluir
    if (!canManage(req, postAtual.authorId)) {
      return res.status(403).json({ error: "Você não tem permissão para excluir esta postagem." });
    }

    await prisma.post.delete({
      where: { id: Number(id) },
    });

    await Promise.all([
      removeUploadSafe(postAtual.banner),
      removeUploadSafe(postAtual.pdfUrl),
    ]);

    await logAction(
      req.userId,
      'DELETE',
      'Post',
      postAtual.id,
      {
        title: postAtual.title,
        message: `Postagem "${postAtual.title}" excluída do blog.`,
      }
    )

    return res.status(200).json({ message: "Postagem deletada com sucesso!" });
  } catch (error) {
    console.error("Erro ao deletar postagem:", error);
    return res.status(500).json({ error: "Erro ao deletar a postagem." });
  }
};

export const getPublicFeed = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || ""; // Captura o que o usuário digitou na barra de busca

    const limit = 9; // Número de postagens por página
    const skip = (page - 1) * limit;

    // Filtro de Segurança Base: NUNCA mostrar rascunhos no feed público
    const filtrosWhere = {
      status: "PUBLICADO",
    };

    // Aplica a busca avançada do PostgreSQL (Full-Text Search)
    if (search.trim()) {
      // Transforma "redes neurais" em "redes | neurais" para o motor entender
      const termoFormatado = search.trim().split(/\s+/).join(" | ");

      // Pesquisa no Título OU no Conteúdo OU nas Palavras-chave simultaneamente
      filtrosWhere.OR = [
        { title: { search: termoFormatado } },
        { content: { search: termoFormatado } },
        { keywords: { search: termoFormatado } },
      ];
    }

    // Busca os posts aplicando os filtros e a paginação
    const posts = await prisma.post.findMany({
      where: filtrosWhere, // Aplica as regras de busca e status aqui
      skip: skip,
      take: limit,
      include: {
        author: {
          select: {
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc", // Ordena do mais recente para o mais antigo
      },
    });

    // Contagem total respeitando a busca (vital para a paginação não bugar quando pesquisar)
    const totalPosts = await prisma.post.count({ where: filtrosWhere });
    const totalPages = Math.ceil(totalPosts / limit);

    return res.status(200).json({
      posts,
      totalPaginas: totalPages,
      paginaAtual: page,
    });
  } catch (error) {
    console.error("Erro ao buscar o feed público:", error);
    return res.status(500).json({ error: "Erro ao carregar o feed do blog." });
  }
};


