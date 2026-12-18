// Integração com o PKP OJS (Open Journal Systems) via REST API v1.

const CACHE_MS = 5 * 60 * 1000;
let cacheArtigos = { at: 0, data: null };
let cacheRevistas = { at: 0, data: null };

// "teste-revista/pt_BR" -> "teste-revista" (o locale não faz parte do contexto da API)
const getConfig = () => {
  const base = (process.env.OJS_BASE_URL || "").replace(/\/+$/, "");
  const journal = (process.env.OJS_JOURNAL_PATH || "").split("/").filter(Boolean)[0] || "";
  const token = process.env.OJS_API_TOKEN || "";
  // URL pública da revista (pode diferir da URL interna usada pela API)
  const publicBase = (process.env.OJS_PUBLIC_URL || base).replace(/\/+$/, "");
  return { base, journal, token, publicBase };
};

const journalUrl = (publicBase, urlPath) => `${publicBase}/index.php/${urlPath}`;
const journalLoginUrl = (urlBase) => `${String(urlBase || "").replace(/\/+$/, "")}/login`;

const toPublicUrl = (url, cfg) => {
  if (!url || typeof url !== "string") return null;
  if (cfg.base && cfg.publicBase && cfg.base !== cfg.publicBase && url.startsWith(cfg.base)) {
    return `${cfg.publicBase}${url.slice(cfg.base.length)}`;
  }
  return url;
};

// Campos localizados do OJS vêm como { pt_BR: "...", en: "..." }
const pickLocale = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return (
    value.pt_BR ||
    value.pt ||
    value.en ||
    value.en_US ||
    Object.values(value).find((v) => v !== null && v !== undefined && v !== "") ||
    ""
  );
};

const stripHtml = (html) =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const fetchOjsJson = async (url, token) => {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const resp = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    const err = new Error(`OJS respondeu ${resp.status}`);
    err.status = resp.status;
    throw err;
  }
  return resp.json();
};

// Extrai a URL de imagem de objetos localizados do OJS (journalThumbnail, homepageImage, etc.)
const extrairImagemContexto = (ctx, cfg) => {
  const candidatos = [
    ctx?.journalThumbnail,
    ctx?.homepageImage,
    ctx?.pageHeaderLogoImage,
  ];

  for (const campo of candidatos) {
    const loc = pickLocale(campo);
    if (!loc) continue;
    if (typeof loc === "string") {
      if (loc.startsWith("http://") || loc.startsWith("https://")) {
        return toPublicUrl(loc, cfg);
      }
      if (ctx?.id) {
        return `${cfg.publicBase}/public/journals/${ctx.id}/${loc}`;
      }
    }
    if (typeof loc === "object") {
      if (loc.url) return toPublicUrl(loc.url, cfg);
      if (loc.uploadName && ctx?.id) {
        return `${cfg.publicBase}/public/journals/${ctx.id}/${loc.uploadName}`;
      }
    }
  }

  return null;
};

// Fallback: busca a capa da edição mais recente publicada da revista
const buscarCapaUltimaEdicao = async (urlPath, cfg) => {
  try {
    const url = `${cfg.base}/index.php/${urlPath}/api/v1/issues?isPublished=true&count=1&orderBy=datePublished&orderDirection=DESC`;
    const json = await fetchOjsJson(url, cfg.token);
    const edicao = json?.items?.[0];
    if (!edicao) return null;

    const coverUrl = pickLocale(edicao.coverImageUrl) || pickLocale(edicao.coverImage?.url);
    return toPublicUrl(coverUrl, cfg);
  } catch {
    return null;
  }
};

// Normaliza um contexto (revista) do OJS, buscando detalhes/capa se não vierem no resumo
const enriquecerRevista = async (ctx, cfg) => {
  const urlPath = ctx.urlPath || cfg.journal;
  let detalhe = ctx;
  let coverImage = extrairImagemContexto(detalhe, cfg);

  // A listagem resumida /contexts do OJS pode omitir campos de mídia; tenta buscar o detalhe
  if (!coverImage && ctx.id) {
    try {
      const detailUrl = `${cfg.base}/index.php/${urlPath}/api/v1/contexts/${ctx.id}`;
      detalhe = await fetchOjsJson(detailUrl, cfg.token);
      coverImage = extrairImagemContexto(detalhe, cfg);
    } catch {
      // segue para o fallback da última edição
    }
  }

  // Se a revista não configurou miniatura própria, tenta usar a capa da edição atual
  if (!coverImage && urlPath) {
    coverImage = await buscarCapaUltimaEdicao(urlPath, cfg);
  }

  const nome = pickLocale(detalhe.name) || pickLocale(ctx.name) || urlPath;
  const sigla = pickLocale(detalhe.acronym) || pickLocale(ctx.acronym) || "";
  const descricao = stripHtml(pickLocale(detalhe.description) || pickLocale(ctx.description));
  const urlFinal = toPublicUrl(detalhe.url || ctx.url, cfg) || journalUrl(cfg.publicBase, urlPath);

  return {
    id: detalhe.id ?? ctx.id ?? urlPath,
    urlPath,
    name: nome,
    acronym: sigla,
    description: descricao,
    coverImage: coverImage || null,
    url: urlFinal,
    loginUrl: journalLoginUrl(urlFinal),
  };
};

export const buscarRevistasOjs = async () => {
  const cfg = getConfig();
  if (!cfg.base) {
    throw new Error("OJS não configurado (OJS_BASE_URL)");
  }

  if (cacheRevistas.data && Date.now() - cacheRevistas.at < CACHE_MS) {
    return cacheRevistas.data;
  }

  // 1. Tenta listar todos os periódicos (contexts) habilitados no OJS
  const endpoints = [`${cfg.base}/index.php/index/api/v1/contexts?isEnabled=true&count=100`];
  if (cfg.journal) {
    endpoints.push(`${cfg.base}/index.php/${cfg.journal}/api/v1/contexts?isEnabled=true&count=100`);
  }

  let itens = null;
  let ultimoErro = null;

  for (const endpoint of endpoints) {
    try {
      const json = await fetchOjsJson(endpoint, cfg.token);
      if (Array.isArray(json?.items)) {
        itens = json.items.filter((c) => c.enabled !== false);
        break;
      }
    } catch (err) {
      ultimoErro = err;
    }
  }

  let revistas = [];

  if (itens && itens.length > 0) {
    revistas = await Promise.all(itens.map((ctx) => enriquecerRevista(ctx, cfg)));
  } else if (cfg.journal) {
    // Fallback: se o token só tiver acesso à revista configurada no .env
    const coverFallback = await buscarCapaUltimaEdicao(cfg.journal, cfg);
    const urlFallback = journalUrl(cfg.publicBase, cfg.journal);
    revistas = [
      {
        id: cfg.journal,
        urlPath: cfg.journal,
        name: cfg.journal.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        acronym: "",
        description: "",
        coverImage: coverFallback,
        url: urlFallback,
        loginUrl: journalLoginUrl(urlFallback),
      },
    ];
  } else if (ultimoErro) {
    throw ultimoErro;
  }

  cacheRevistas = { at: Date.now(), data: revistas };
  return revistas;
};

const normalizarArtigo = (sub, urlPath, cfg) => {
  const pubs = sub.publications || [];
  const pub = pubs.find((p) => p.id === sub.currentPublicationId) || pubs[pubs.length - 1] || {};
  const cover = toPublicUrl(pickLocale(pub.coverImage?.url) || null, cfg);
  const authorName =
    pub.authorsStringShort ||
    pub.authorsString ||
    pickLocale(pub.authors?.[0]?.fullName) ||
    "Revista AMC";

  return {
    id: `ojs-${urlPath}-${sub.id}`,
    source: "ojs",
    title: pickLocale(pub.fullTitle) || pickLocale(pub.title) || "Sem título",
    abstract: stripHtml(pickLocale(pub.abstract)),
    keywords: "",
    coverImage: cover,
    createdAt: pub.datePublished || sub.dateSubmitted || null,
    author: { name: authorName, avatarUrl: null },
    externalUrl:
      toPublicUrl(pub.urlPublished || sub.urlPublished, cfg) ||
      `${journalUrl(cfg.publicBase, urlPath)}/article/view/${sub.id}`,
  };
};

export const buscarArtigosOjs = async () => {
  const cfg = getConfig();
  if (!cfg.base || !cfg.token) {
    throw new Error("OJS não configurado (OJS_BASE_URL, OJS_API_TOKEN)");
  }

  if (cacheArtigos.data && Date.now() - cacheArtigos.at < CACHE_MS) return cacheArtigos.data;

  // Busca artigos de todas as revistas habilitadas (ou só de OJS_JOURNAL_PATH no fallback)
  let caminhos = [];
  try {
    const revistas = await buscarRevistasOjs();
    caminhos = revistas.map((r) => r.urlPath).filter(Boolean);
  } catch {
    // usa o fallback configurado
  }
  if (caminhos.length === 0 && cfg.journal) {
    caminhos = [cfg.journal];
  }
  if (caminhos.length === 0) {
    throw new Error("Nenhuma revista configurada no OJS.");
  }

  const resultados = await Promise.allSettled(
    caminhos.map(async (urlPath) => {
      // status=3 => STATUS_PUBLISHED
      const url = `${cfg.base}/index.php/${urlPath}/api/v1/submissions?status=3&count=100`;
      const json = await fetchOjsJson(url, cfg.token);
      return (json.items || []).map((s) => normalizarArtigo(s, urlPath, cfg));
    }),
  );

  const artigos = resultados
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);

  cacheArtigos = { at: Date.now(), data: artigos };
  return artigos;
};

export const listarArtigosOjs = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    let artigos = await buscarArtigosOjs();
    if (search) {
      artigos = artigos.filter((a) =>
        `${a.title} ${a.abstract} ${a.author.name}`.toLowerCase().includes(search),
      );
    }
    return res.status(200).json({ artigos });
  } catch (error) {
    // Falha no OJS não pode derrubar o portal: devolve lista vazia
    console.error("Erro ao consultar artigos no OJS:", error.message);
    return res.status(200).json({ artigos: [], erro: "OJS indisponível" });
  }
};

export const listarRevistasOjs = async (req, res) => {
  const cfg = getConfig();
  const ojsPortalLoginUrl = cfg.publicBase ? `${cfg.publicBase}/index.php/index/login` : null;

  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    let revistas = await buscarRevistasOjs();
    if (search) {
      revistas = revistas.filter((r) =>
        `${r.name} ${r.acronym} ${r.description} ${r.urlPath}`.toLowerCase().includes(search),
      );
    }
    return res.status(200).json({ revistas, ojsPortalLoginUrl });
  } catch (error) {
    console.error("Erro ao consultar revistas no OJS:", error.message);
    return res.status(200).json({
      revistas: [],
      ojsPortalLoginUrl,
      erro: "OJS indisponível no momento.",
    });
  }
};

export const getJournalInfo = (req, res) => {
  const cfg = getConfig();
  if (!cfg.base || !cfg.journal) {
    return res.status(503).json({ error: "OJS não configurado" });
  }
  return res.status(200).json({ url: journalUrl(cfg.publicBase, cfg.journal) });
};
