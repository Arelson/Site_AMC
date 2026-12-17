// Integração com o PKP OJS (Open Journal Systems) via REST API v1.

const CACHE_MS = 5 * 60 * 1000;
let cache = { at: 0, data: null };

// "teste-revista/pt_BR" -> "teste-revista" (o locale não faz parte do contexto da API)
const getConfig = () => {
  const base = (process.env.OJS_BASE_URL || "").replace(/\/+$/, "");
  const journal = (process.env.OJS_JOURNAL_PATH || "").split("/").filter(Boolean)[0] || "";
  const token = process.env.OJS_API_TOKEN || "";
  // URL pública da revista (pode diferir da URL interna usada pela API)
  const publicBase = (process.env.OJS_PUBLIC_URL || base).replace(/\/+$/, "");
  return { base, journal, token, publicBase };
};

const journalUrl = ({ publicBase, journal }) => `${publicBase}/index.php/${journal}`;

// Campos localizados do OJS vêm como { pt_BR: "...", en: "..." }
const pickLocale = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value.pt_BR || value.pt || value.en || value.en_US || Object.values(value).find(Boolean) || "";
};

const stripHtml = (html) =>
  String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

const normalizar = (sub, cfg) => {
  const pubs = sub.publications || [];
  const pub = pubs.find((p) => p.id === sub.currentPublicationId) || pubs[pubs.length - 1] || {};
  const cover = pickLocale(pub.coverImage?.url) || null;
  const authorName =
    pub.authorsStringShort || pub.authorsString || pickLocale(pub.authors?.[0]?.fullName) || "Revista AMC";

  return {
    id: `ojs-${sub.id}`,
    source: "ojs",
    title: pickLocale(pub.fullTitle) || pickLocale(pub.title) || "Sem título",
    abstract: stripHtml(pickLocale(pub.abstract)),
    keywords: "",
    coverImage: cover,
    createdAt: pub.datePublished || sub.dateSubmitted || null,
    author: { name: authorName, avatarUrl: null },
    externalUrl: pub.urlPublished || sub.urlPublished || `${journalUrl(cfg)}/article/view/${sub.id}`,
  };
};

export const buscarArtigosOjs = async () => {
  const cfg = getConfig();
  if (!cfg.base || !cfg.journal || !cfg.token) {
    throw new Error("OJS não configurado (OJS_BASE_URL, OJS_JOURNAL_PATH, OJS_API_TOKEN)");
  }

  if (cache.data && Date.now() - cache.at < CACHE_MS) return cache.data;

  // status=3 => STATUS_PUBLISHED
  const url = `${cfg.base}/index.php/${cfg.journal}/api/v1/submissions?status=3&count=100`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) throw new Error(`OJS respondeu ${resp.status}`);

  const json = await resp.json();
  const artigos = (json.items || []).map((s) => normalizar(s, cfg));
  cache = { at: Date.now(), data: artigos };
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
    console.error("Erro ao consultar o OJS:", error.message);
    return res.status(200).json({ artigos: [], erro: "OJS indisponível" });
  }
};

export const getJournalInfo = (req, res) => {
  const cfg = getConfig();
  if (!cfg.base || !cfg.journal) {
    return res.status(503).json({ error: "OJS não configurado" });
  }
  return res.status(200).json({ url: journalUrl(cfg) });
};
