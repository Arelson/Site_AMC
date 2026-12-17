import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, RefreshCw } from 'lucide-react';
import BarraPesquisaFiltros from './layouts/BarraPesquisaFiltros';
import './Blog.css';
import './RevistasFeed.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const limitarDescricao = (texto, maxLength = 140) => {
  if (!texto) {
    return 'Acesse a página oficial da revista para consultar edições publicadas, diretrizes e submissões.';
  }
  return texto.length > maxLength ? `${texto.substring(0, maxLength)}...` : texto;
};

function RevistaCard({ revista }) {
  const [capaFalhou, setCapaFalhou] = useState(false);
  const mostrarCapa = Boolean(revista.coverImage) && !capaFalhou;

  return (
    <a
      href={revista.url}
      target="_blank"
      rel="noopener noreferrer"
      className="revista-card"
      aria-label={`Acessar a revista ${revista.name}`}
    >
      <div className={`revista-capa-box ${mostrarCapa ? 'com-imagem' : 'sem-imagem'}`}>
        {mostrarCapa ? (
          <img
            src={revista.coverImage}
            alt={`Capa da revista ${revista.name}`}
            className="revista-capa-img"
            loading="lazy"
            onError={() => setCapaFalhou(true)}
          />
        ) : (
          <div className="revista-capa-placeholder">
            <BookOpen size={40} className="revista-capa-icone" />
            <span className="revista-capa-sigla">{revista.acronym || 'Revista AMC'}</span>
          </div>
        )}
        <span className="feed-card-badge ojs">{revista.acronym || 'Periódico OJS'}</span>
      </div>

      <div className="revista-card-body">
        <h3 className="blog-card-title">{revista.name}</h3>
        <p className="blog-card-excerpt">{limitarDescricao(revista.description)}</p>
        <span className="btn-ver-postagem">
          ACESSAR REVISTA <ExternalLink size={14} />
        </span>
      </div>
    </a>
  );
}

export default function RevistasFeed() {
  const [revistas, setRevistas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [avisoErro, setAvisoErro] = useState('');
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [recarregarKey, setRecarregarKey] = useState(0);

  useEffect(() => {
    let ativo = true;

    const carregarRevistas = async () => {
      try {
        const q = encodeURIComponent(buscaAplicada.trim());
        const response = await fetch(`${apiURL}/api/ojs/journals?search=${q}`);
        const data = await response.json().catch(() => ({}));

        if (!ativo) return;

        if (response.ok && Array.isArray(data.revistas)) {
          setRevistas(data.revistas);
          setAvisoErro(data.erro || '');
        } else {
          setRevistas([]);
          setAvisoErro('Não foi possível carregar as revistas no momento.');
        }
      } catch (error) {
        if (!ativo) return;
        console.error('Erro ao carregar revistas do OJS:', error);
        setRevistas([]);
        setAvisoErro('Não foi possível conectar ao servidor de revistas.');
      } finally {
        if (ativo) setLoading(false);
      }
    };

    carregarRevistas();
    return () => {
      ativo = false;
    };
  }, [buscaAplicada, recarregarKey]);

  const lidarComTeclaBusca = (e) => {
    if (e.key === 'Enter') {
      setLoading(true);
      setBuscaAplicada(busca);
    }
  };

  const handleLimparBusca = () => {
    setBusca('');
    if (buscaAplicada) {
      setLoading(true);
      setBuscaAplicada('');
    }
  };

  const handleTentarNovamente = () => {
    setLoading(true);
    setRecarregarKey((k) => k + 1);
  };

  return (
    <div className="feed-blog-container">
      <div className="feed-blog-header">
        <div className="feed-header-topo">
          <div>
            <h2>Revistas Científicas</h2>
            <p className="feed-subtitulo">
              Selecione uma revista abaixo para acessar sua página oficial no portal PKP OJS.
            </p>
          </div>
          {!loading && (
            <span className="feed-contador-pill">
              {revistas.length}{' '}
              {revistas.length === 1 ? 'revista disponível' : 'revistas disponíveis'}
            </span>
          )}
        </div>
        <div className="linha-decorativa" />
      </div>

      <BarraPesquisaFiltros
        busca={busca}
        onBuscaChange={setBusca}
        onKeyDown={lidarComTeclaBusca}
        onLimparBusca={handleLimparBusca}
        placeholder="Pesquisar revistas por nome, sigla ou tema e pressionar Enter..."
        ariaLabel="Pesquisar Revistas"
      />

      {loading ? (
        <div className="revistas-grid">
          {[1, 2, 3].map((item) => (
            <div key={item} className="feed-skeleton-card">
              <div className="revista-skeleton-capa" />
              <div className="feed-skeleton-body">
                <div className="feed-skeleton-line titulo" />
                <div className="feed-skeleton-line" />
                <div className="feed-skeleton-line curta" />
              </div>
            </div>
          ))}
        </div>
      ) : revistas.length === 0 ? (
        <div className="feed-estado-vazio">
          <BookOpen size={42} className="feed-vazio-icone" />
          <h3>
            {buscaAplicada
              ? 'Nenhuma revista encontrada para essa busca'
              : 'Nenhuma revista disponível no momento'}
          </h3>
          <p>
            {avisoErro ||
              (buscaAplicada
                ? 'Tente outro termo ou limpe o campo de pesquisa.'
                : 'As revistas cadastradas no portal PKP OJS aparecerão automaticamente aqui.')}
          </p>
          <div className="feed-vazio-acoes">
            {buscaAplicada && (
              <button type="button" className="feed-btn-acao" onClick={handleLimparBusca}>
                Limpar busca
              </button>
            )}
            <button
              type="button"
              className="feed-btn-acao secundario"
              onClick={handleTentarNovamente}
            >
              <RefreshCw size={15} /> Atualizar lista
            </button>
          </div>
        </div>
      ) : (
        <div className="revistas-grid">
          {revistas.map((revista) => (
            <RevistaCard key={revista.id ?? revista.urlPath} revista={revista} />
          ))}
        </div>
      )}
    </div>
  );
}
