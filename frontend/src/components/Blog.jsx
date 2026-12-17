import React, { useEffect, useState } from 'react';
import { Calendar, BookOpen, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Blog.css';
import BarraPesquisa from './layouts/BarraPesquisaFiltros';
import Paginacao from './layouts/Paginacao';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const removerHtmlParaResumo = (html, maxLength = 135) => {
  if (!html) return 'Acesse a postagem completa para ler este conteúdo.';
  const textoPuro = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!textoPuro) return 'Acesse a postagem completa para ler este conteúdo.';
  return textoPuro.length > maxLength ? `${textoPuro.substring(0, maxLength)}...` : textoPuro;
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

const resolverMidia = (caminho) => {
  if (!caminho) return '';
  if (caminho.startsWith('http') || caminho.startsWith('data:image')) return caminho;
  return `${apiURL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

function BlogCard({ post }) {
  const [bannerErro, setBannerErro] = useState(false);
  const [avatarErro, setAvatarErro] = useState(false);

  const bannerUrl = resolverMidia(post.banner);
  const avatarUrl = resolverMidia(post.author?.avatarUrl);
  const nomeAutor = post.author?.name || 'Autor Desconhecido';
  const dataFormatada = formatarData(post.createdAt);

  return (
    <article className="blog-card">
      <div className="blog-card-banner">
        {bannerUrl && !bannerErro ? (
          <img
            src={bannerUrl}
            alt={post.title}
            loading="lazy"
            onError={() => setBannerErro(true)}
          />
        ) : (
          <div className="feed-banner-placeholder">
            <BookOpen size={34} />
            <span>Blog AMC</span>
          </div>
        )}
        <span className="feed-card-badge">Blog</span>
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
            <span className="lbl-publicado">Publicado por</span>
            <span className="blog-author-name">{nomeAutor}</span>
          </div>
        </div>

        {dataFormatada && (
          <div className="blog-meta-row">
            <span className="blog-date">
              <Calendar size={14} />
              {dataFormatada}
            </span>
          </div>
        )}

        <h3 className="blog-card-title">{post.title}</h3>

        <p className="blog-card-excerpt">{removerHtmlParaResumo(post.content)}</p>

        <Link to={`/post/${post.id}`} className="btn-ver-postagem">
          LER POSTAGEM <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);

  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');

  useEffect(() => {
    let ativo = true;

    const fetchFeed = async () => {
      try {
        const q = encodeURIComponent(buscaAplicada.trim());
        const response = await fetch(`${apiURL}/api/posts/feed?page=${paginaAtual}&search=${q}`);
        if (!ativo) return;

        if (response.ok) {
          const data = await response.json();
          setPosts(Array.isArray(data.posts) ? data.posts : []);
          setTotalPaginas(data.totalPaginas || 1);
        } else {
          setPosts([]);
        }
      } catch (error) {
        if (!ativo) return;
        console.error('Erro ao buscar feed do blog:', error);
        setPosts([]);
      } finally {
        if (ativo) setLoading(false);
      }
    };

    fetchFeed();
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

  const paginaSegura = Math.min(paginaAtual, Math.max(totalPaginas, 1));

  return (
    <div className="feed-blog-container">
      <div className="feed-blog-header">
        <div className="feed-header-topo">
          <div>
            <h2>Blog dos Acadêmicos</h2>
            <p className="feed-subtitulo">
              Ensaios, reflexões e textos de divulgação científica publicados pelos membros da AMC.
            </p>
          </div>
          {!loading && (
            <span className="feed-contador-pill">
              {posts.length} {posts.length === 1 ? 'postagem nesta página' : 'postagens nesta página'}
            </span>
          )}
        </div>
        <div className="linha-decorativa" />
      </div>

      <BarraPesquisa
        busca={busca}
        onBuscaChange={setBusca}
        onKeyDown={lidarComTeclaBusca}
        onLimparBusca={handleLimparBusca}
        placeholder="Pesquisar postagens por título, assunto ou palavra-chave e pressionar Enter..."
        ariaLabel="Pesquisar postagens do blog"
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
      ) : posts.length === 0 ? (
        <div className="feed-estado-vazio">
          <BookOpen size={42} className="feed-vazio-icone" />
          <h3>
            {buscaAplicada
              ? 'Nenhuma postagem encontrada para essa busca'
              : 'Nenhuma postagem publicada no momento'}
          </h3>
          <p>
            {buscaAplicada
              ? 'Tente pesquisar com outras palavras-chave ou limpe o filtro.'
              : 'Em breve os acadêmicos da AMC publicarão novos conteúdos por aqui.'}
          </p>
          {buscaAplicada && (
            <div className="feed-vazio-acoes">
              <button type="button" className="feed-btn-acao" onClick={handleLimparBusca}>
                Limpar busca
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="feed-blog-grid">
            {posts.map((post) => (
              <BlogCard key={post.id} post={post} />
            ))}
          </div>

          <Paginacao
            totalPaginas={totalPaginas}
            paginaAtual={paginaSegura}
            onMudarPagina={handleMudarPagina}
            scrollToTop={true}
          />
        </>
      )}
    </div>
  );
}
