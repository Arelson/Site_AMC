import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  LogIn,
  ExternalLink,
  RefreshCw,
  Globe,
  X,
  AlertCircle,
} from 'lucide-react';
import './GestaoRevista.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const limitarTexto = (texto, maxLength = 130) => {
  if (!texto) {
    return 'Clique para acessar a área editorial e fazer login nesta revista no portal PKP OJS.';
  }
  return texto.length > maxLength ? `${texto.substring(0, maxLength)}...` : texto;
};

const resolverLoginUrl = (revista) => {
  if (revista.loginUrl) return revista.loginUrl;
  if (!revista.url) return '#';
  return `${revista.url.replace(/\/+$/, '')}/login`;
};

function RevistaAdminCard({ revista }) {
  const [capaFalhou, setCapaFalhou] = useState(false);
  const mostrarCapa = Boolean(revista.coverImage) && !capaFalhou;
  const loginUrl = resolverLoginUrl(revista);

  return (
    <article className="gestao-revista-card">
      {/* Área principal clicável: redireciona direto para o login da revista no OJS */}
      <a
        href={loginUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="gestao-revista-card-link"
        aria-label={`Acessar página de login da revista ${revista.name}`}
      >
        <div className={`gestao-revista-capa ${mostrarCapa ? 'com-imagem' : 'sem-imagem'}`}>
          {mostrarCapa ? (
            <img
              src={revista.coverImage}
              alt={`Capa da revista ${revista.name}`}
              className="gestao-revista-capa-img"
              loading="lazy"
              onError={() => setCapaFalhou(true)}
            />
          ) : (
            <div className="gestao-revista-placeholder">
              <BookOpen size={36} className="gestao-revista-placeholder-icone" />
              <span>{revista.acronym || 'REVISTA AMC'}</span>
            </div>
          )}

          <div className="gestao-revista-badges">
            <span className="gestao-revista-badge sigla">
              {revista.acronym || 'OJS'}
            </span>
            <span className="gestao-revista-badge publicada">Publicada</span>
          </div>
        </div>

        <div className="gestao-revista-corpo">
          <h3 className="gestao-revista-nome">{revista.name}</h3>

          {revista.urlPath && (
            <span className="gestao-revista-slug">/{revista.urlPath}</span>
          )}

          <p className="gestao-revista-desc">{limitarTexto(revista.description)}</p>
        </div>
      </a>

      {/* Rodapé com ação principal (Login da Revista) e atalho secundário (Página Pública) */}
      <div className="gestao-revista-rodape">
        <a
          href={loginUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-login-revista"
        >
          <LogIn size={15} />
          <span>Acessar Login</span>
        </a>

        {revista.url && (
          <a
            href={revista.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-publica-revista"
            title="Abrir página pública da revista"
            aria-label={`Abrir página pública da revista ${revista.name}`}
          >
            <ExternalLink size={16} />
          </a>
        )}
      </div>
    </article>
  );
}

export default function GestaoRevista() {
  const [revistas, setRevistas] = useState([]);
  const [ojsPortalLoginUrl, setOjsPortalLoginUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [recarregarKey, setRecarregarKey] = useState(0);

  useEffect(() => {
    let ativo = true;

    const carregarRevistas = async () => {
      try {
        const response = await fetch(`${apiURL}/api/ojs/journals`);
        const data = await response.json().catch(() => ({}));

        if (!ativo) return;

        if (response.ok && Array.isArray(data.revistas)) {
          setRevistas(data.revistas);
          setOjsPortalLoginUrl(data.ojsPortalLoginUrl || null);
          setErro(data.erro || '');
        } else {
          setRevistas([]);
          setErro('Não foi possível carregar as revistas do PKP OJS.');
        }
      } catch (error) {
        if (!ativo) return;
        console.error('Erro ao buscar revistas no painel admin:', error);
        setRevistas([]);
        setErro('Erro de conexão ao consultar o servidor de revistas.');
      } finally {
        if (ativo) setLoading(false);
      }
    };

    carregarRevistas();
    return () => {
      ativo = false;
    };
  }, [recarregarKey]);

  const handleAtualizar = () => {
    setLoading(true);
    setErro('');
    setRecarregarKey((k) => k + 1);
  };

  const termo = busca.trim().toLowerCase();
  const revistasFiltradas = termo
    ? revistas.filter((r) =>
        `${r.name} ${r.acronym} ${r.description} ${r.urlPath}`
          .toLowerCase()
          .includes(termo),
      )
    : revistas;

  return (
    <section className="gestao-revista-container">
      {/* Cabeçalho */}
      <div className="gestao-revista-header">
        <div>
          <h2 className="gestao-revista-titulo">Gestão de Revistas (PKP OJS)</h2>
          <p className="gestao-revista-subtitulo">
            Clique em qualquer revista publicada para ser redirecionado diretamente à página de
            login editorial do PKP OJS.
          </p>
        </div>

        <div className="gestao-revista-header-acoes">
          <button
            type="button"
            className="btn-revista-secundario"
            onClick={handleAtualizar}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'girando' : ''} />
            <span>Atualizar</span>
          </button>

          {ojsPortalLoginUrl && (
            <a
              href={ojsPortalLoginUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-revista-primario"
            >
              <Globe size={16} />
              <span>Login Geral do OJS</span>
            </a>
          )}
        </div>
      </div>

      {/* Barra de busca + contador */}
      <div className="gestao-revista-toolbar">
        <div className="gestao-revista-busca">
          <Search size={18} className="gestao-revista-busca-icone" />
          <input
            type="text"
            placeholder="Filtrar revistas por nome, sigla ou caminho..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Filtrar revistas publicadas"
          />
          {busca && (
            <button
              type="button"
              className="gestao-revista-busca-limpar"
              onClick={() => setBusca('')}
              aria-label="Limpar busca"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {!loading && (
          <span className="gestao-revista-contador">
            {revistasFiltradas.length}{' '}
            {revistasFiltradas.length === 1 ? 'revista publicada' : 'revistas publicadas'}
          </span>
        )}
      </div>

      {erro && (
        <div className="gestao-revista-alerta" role="alert">
          <AlertCircle size={17} />
          <span>{erro}</span>
        </div>
      )}

      {/* Conteúdo */}
      {loading ? (
        <div className="gestao-revista-grid">
          {[1, 2, 3].map((item) => (
            <div key={item} className="gestao-revista-skeleton">
              <div className="gestao-revista-skeleton-capa" />
              <div className="gestao-revista-skeleton-corpo">
                <div className="gestao-revista-skeleton-linha titulo" />
                <div className="gestao-revista-skeleton-linha" />
                <div className="gestao-revista-skeleton-linha curta" />
              </div>
            </div>
          ))}
        </div>
      ) : revistasFiltradas.length === 0 ? (
        <div className="gestao-revista-vazio">
          <BookOpen size={42} className="gestao-revista-vazio-icone" />
          <h3>
            {termo
              ? 'Nenhuma revista encontrada para este filtro'
              : 'Nenhuma revista publicada encontrada no OJS'}
          </h3>
          <p>
            {termo
              ? 'Tente pesquisar por outro nome ou limpe o campo de busca.'
              : 'Verifique se o PKP OJS está online e se há periódicos habilitados na instalação configurada.'}
          </p>
          <div className="gestao-revista-vazio-acoes">
            {termo && (
              <button
                type="button"
                className="btn-revista-primario"
                onClick={() => setBusca('')}
              >
                Limpar busca
              </button>
            )}
            <button
              type="button"
              className="btn-revista-secundario"
              onClick={handleAtualizar}
            >
              <RefreshCw size={15} /> Tentar novamente
            </button>
          </div>
        </div>
      ) : (
        <div className="gestao-revista-grid">
          {revistasFiltradas.map((revista) => (
            <RevistaAdminCard key={revista.id ?? revista.urlPath} revista={revista} />
          ))}
        </div>
      )}
    </section>
  );
}
