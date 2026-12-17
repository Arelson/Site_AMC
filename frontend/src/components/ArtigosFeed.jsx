import React, { useEffect, useState } from 'react';
import { Calendar, FileText, ArrowRight, ExternalLink, BookMarked } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Blog.css';
import BarraPesquisaFiltros from './layouts/BarraPesquisaFiltros';
import Paginacao from './layouts/Paginacao';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const FILTROS_ORIGEM = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'AMC', label: 'Portal AMC' },
  { value: 'OJS', label: 'Revista OJS' },
];

const limitarResumo = (texto, maxLength = 135) => {
  if (!texto) return 'Acesse o artigo completo para conferir o resumo e o conteúdo científico.';
  return texto.length > maxLength ? `${texto.substring(0, maxLength)}...` : texto;
};

const formatarData = (dataString) => {
  if (!dataString) return '';
  const data = new Date(dataString);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

function ArtigoCard({ artigo }) {
  const [capaErro, setCapaErro] = useState(false);
  const [avatarErro, setAvatarErro] = useState(false);

  const ehOjs = artigo.source === 'ojs';
  const coverUrl = artigo.coverImage
    ? ehOjs || artigo.coverImage.startsWith('http')
      ? artigo.coverImage
      : `${apiURL}${artigo.coverImage}`
    : '';
  const avatarUrl = artigo.author?.avatarUrl
    ? artigo.author.avatarUrl.startsWith('http')
      ? artigo.author.avatarUrl
      : `${apiURL}${artigo.author.avatarUrl}`
    : '';
  const nomeAutor = artigo.author?.name || 'Autor Desconhecido';
  const dataFormatada = formatarData(artigo.createdAt);

  return (
    <article className="blog-card">
      <div className="blog-card-banner">
        {coverUrl && !capaErro ? (
          <img
            src={coverUrl}
            alt={artigo.title}
            loading="lazy"
            onError={() => setCapaErro(true)}
          />
        ) : (
          <div className="feed-banner-placeholder">
            {ehOjs ? <BookMarked size={34} /> : <FileText size={34} />}
            <span>{ehOjs ? 'Revista OJS' : 'Artigo Científico'}</span>
          </div>
        )}

        <span className={`feed-card-badge ${ehOjs ? 'ojs' : 'pdf'}`}>
          {ehOjs ? 'Revista OJS' : 'Artigo AMC'}
        </span>
      </div>

      <div className="blog-card-body">
        <div className="blog-author-area">
          <div className="blog-avatar-fake">
            {avatarUrl && !avatarErro ? (
              <img
                className="autor-avatar-img"
                src={avatarUrl}
                alt={nomeAutor}
                onError={() => setAvatarErro(true)}
              />
            ) : (
              nomeAutor.charAt(0).toUpperCase()
            )}
          </div>
          <div className="blog-author-info">
            <span className="lbl-publicado">{ehOjs ? 'Revista AMC' : 'Pesquisador'}</span>
            <span className="blog-author-name">
              {ehOjs ? nomeAutor : `Dr(a). ${nomeAutor}`}
            </span>
          </div>
        </div>

        <div className="blog-meta-row">
          {dataFormatada && (
            <span className="blog-date">
              <Calendar size={14} />
              {dataFormatada}
            </span>
          )}
          <span className={`blog-meta-tag ${ehOjs ? 'ojs' : ''}`}>
            <FileText size={13} />
            {ehOjs ? 'OJS' : 'PDF'}
          </span>
        </div>

        <h3 className="blog-card-title">{artigo.title}</h3>

        <p className="blog-card-excerpt">{limitarResumo(artigo.abstract)}</p>

        {ehOjs ? (
          <a
            href={artigo.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ver-postagem"
          >
            LER NA REVISTA <ExternalLink size={14} />
          </a>
        ) : (
          <Link to={`/artigo/${artigo.id}`} className="btn-ver-postagem">
            ACESSAR DOCUMENTO <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </article>
  );
}

export default function ArtigosFeed() {
  const [artigos, setArtigos] = useState([]);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);

  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [origemFiltro, setOrigemFiltro] = useState('TODOS');

  useEffect(() => {
    let ativo = true;

    const fetchFeedArtigos = async () => {
      try {
        const q = encodeURIComponent(buscaAplicada.trim());
        const [respLocal, respOjs] = await Promise.allSettled([
          fetch(`${apiURL}/api/article/reader?page=${paginaAtual}&search=${q}`),
          fetch(`${apiURL}/api/ojs/articles?search=${q}`),
        ]);

        if (!ativo) return;

        let locais = [];
        if (respLocal.status === 'fulfilled' && respLocal.value.ok) {
          const data = await respLocal.value.json();
          locais = data.articles || data.artigos || [];
          setTotalPaginas(data.totalPaginas || 1);
        }

        let ojs = [];
        if (paginaAtual === 1 && respOjs.status === 'fulfilled' && respOjs.value.ok) {
          const data = await respOjs.value.json();
          ojs = data.artigos || [];
        }

        const dataDe = (a) => new Date(a.createdAt || 0).getTime();
        setArtigos([...ojs, ...locais].sort((a, b) => dataDe(b) - dataDe(a)));
      } catch (error) {
        if (!ativo) return;
        console.error('Erro ao buscar feed de artigos:', error);
        setArtigos([]);
      } finally {
        if (ativo) setLoading(false);
      }
    };

    fetchFeedArtigos();
    return () => {
      ativo = false;
    };
  }, [paginaAtual, buscaAplicada]);

  const lidarComTeclaBusca = (e) => {
    if (e.key === 'Enter') {
      setLoading(true);
      setBuscaAplicada(busca);
      setPaginaAtual(1);
    }
  };

  const handleLimparBusca = () => {
    setBusca('');
    if (buscaAplicada) {
      setLoading(true);
      setBuscaAplicada('');
      setPaginaAtual(1);
    }
  };

  const handleMudarPagina = (novaPagina) => {
    setLoading(true);
    setPaginaAtual(novaPagina);
  };

  const artigosVisiveis = artigos.filter((a) => {
    if (origemFiltro === 'OJS') return a.source === 'ojs';
    if (origemFiltro === 'AMC') return a.source !== 'ojs';
    return true;
  });

  const paginaSegura = Math.min(paginaAtual, Math.max(totalPaginas, 1));

  return (
    <div className="feed-blog-container">
      <div className="feed-blog-header">
        <div className="feed-header-topo">
          <div>
            <h2>Portal de Artigos Científicos</h2>
            <p className="feed-subtitulo">
              Produções científicas em PDF da Academia e artigos publicados nas revistas PKP OJS.
            </p>
          </div>
          {!loading && (
            <span className="feed-contador-pill">
              {artigosVisiveis.length}{' '}
              {artigosVisiveis.length === 1 ? 'artigo exibido' : 'artigos exibidos'}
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
        placeholder="Pesquisar artigos por título, autor ou palavra-chave e pressionar Enter..."
        ariaLabel="Pesquisar Artigo"
        categorias={FILTROS_ORIGEM}
        categoriaAtiva={origemFiltro}
        onCategoriaChange={setOrigemFiltro}
      />

      {loading ? (
        <div className="feed-blog-grid">
          {[1, 2, 3].map((item) => (
            <div key={item} className="feed-skeleton-card">
              <div className="feed-skeleton-banner" />
              <div className="feed-skeleton-body">
                <div className="feed-skeleton-line curta" />
                <div className="feed-skeleton-line titulo" />
                <div className="feed-skeleton-line" />
              </div>
            </div>
          ))}
        </div>
      ) : artigosVisiveis.length === 0 ? (
        <div className="feed-estado-vazio">
          <FileText size={42} className="feed-vazio-icone" />
          <h3>
            {buscaAplicada || origemFiltro !== 'TODOS'
              ? 'Nenhum artigo encontrado para os filtros aplicados'
              : 'Nenhum artigo científico publicado no momento'}
          </h3>
          <p>
            {buscaAplicada || origemFiltro !== 'TODOS'
              ? 'Tente outro termo de pesquisa ou selecione "Todos" no filtro de origem.'
              : 'Os artigos enviados pelos pesquisadores e publicados no OJS aparecerão aqui.'}
          </p>
          {(buscaAplicada || origemFiltro !== 'TODOS') && (
            <div className="feed-vazio-acoes">
              <button
                type="button"
                className="feed-btn-acao"
                onClick={() => {
                  setOrigemFiltro('TODOS');
                  handleLimparBusca();
                }}
              >
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="feed-blog-grid">
            {artigosVisiveis.map((artigo) => (
              <ArtigoCard key={artigo.id} artigo={artigo} />
            ))}
          </div>

          <Paginacao
            paginaAtual={paginaSegura}
            totalPaginas={totalPaginas}
            onMudarPagina={handleMudarPagina}
            scrollToTop={true}
          />
        </>
      )}
    </div>
  );
}
