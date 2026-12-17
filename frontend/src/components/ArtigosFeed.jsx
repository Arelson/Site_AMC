import React, { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, FileText } from 'lucide-react'; 
import { Link } from 'react-router-dom';
import './Blog.css'; // Reutilizamos o CSS do Blog para manter o padrão visual!
import BarraPesquisaFiltros from './layouts/BarraPesquisaFiltros';
import Paginacao from './layouts/Paginacao';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function ArtigosFeed() {
  const [artigos, setArtigos] = useState([]);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);

  // Estados de Busca
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');

  useEffect(() => {
    const fetchFeedArtigos = async () => {
      setLoading(true);
      try {
        // 👇 IMPORTANTE: Certifique-se de que essa rota existe no seu backend!
        const q = encodeURIComponent(buscaAplicada);
        const [respLocal, respOjs] = await Promise.allSettled([
          fetch(`${apiURL}/api/article/reader?page=${paginaAtual}&search=${q}`),
          fetch(`${apiURL}/api/ojs/articles?search=${q}`),
        ]);

        let locais = [];
        if (respLocal.status === 'fulfilled' && respLocal.value.ok) {
          const data = await respLocal.value.json();
          locais = data.articles || data.artigos || [];
          setTotalPaginas(data.totalPaginas || 1);
        }

        // Artigos publicados na revista (PKP OJS) aparecem junto, na 1ª página
        let ojs = [];
        if (paginaAtual === 1 && respOjs.status === 'fulfilled' && respOjs.value.ok) {
          const data = await respOjs.value.json();
          ojs = data.artigos || [];
        }

        const dataDe = (a) => new Date(a.createdAt || 0).getTime();
        setArtigos([...ojs, ...locais].sort((a, b) => dataDe(b) - dataDe(a)));
      } catch (error) {
        console.error("Erro ao buscar feed de artigos:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFeedArtigos();
  }, [paginaAtual, buscaAplicada]);

  // Artigos não usam HTML no resumo, então é só cortar o texto normalmente
  const limitarResumo = (texto, maxLength = 120) => {
    if (!texto) return 'Sem resumo disponível.';
    return texto.length > maxLength ? texto.substring(0, maxLength) + '...' : texto;
  };

  const formatarData = (dataString) => {
    if (!dataString) return '';
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR');
  };

  const lidarComTeclaBusca = (e) => {
    if (e.key === 'Enter') {
      setBuscaAplicada(busca);
      setPaginaAtual(1);
    }
  };

  if (loading) {
    return <div className='loading-blog'>Carregando biblioteca de artigos...</div>;
  }

  const paginaSegura = Math.min(paginaAtual, Math.max(totalPaginas, 1));

  return (
    <div className='feed-blog-container'>
      <div className='feed-blog-header'>
        <h2>Portal de Artigos Científicos</h2>
        <div className='linha-decorativa'></div>
      </div>

      <BarraPesquisaFiltros
        busca={busca}
        onBuscaChange={setBusca}
        onKeyDown={lidarComTeclaBusca}
        placeholder="Pesquisar artigos por título, autor ou palavra-chave..."
        ariaLabel='Pesquisar Artigo'

      />

      {/* Reutilizamos o grid e cards do Blog */}
      <div className='feed-blog-grid'>
        {artigos.map((artigo) => (
          <div key={artigo.id} className='blog-card'>
            <div className='blog-card-banner'>
              {/* Usa a capa gerada ou o fallback padrão */}
              <img
                src={artigo.coverImage ? (artigo.source === 'ojs' ? artigo.coverImage : `${apiURL}${artigo.coverImage}`) : 'https://placehold.co/400x220/e2e8f0/1a1a40?text=ARTIGO+CIENT%C3%8DFICO'} 
                alt={artigo.title}
                onError={(e) => {
                  e.target.onerror = null; 
                  e.target.src = 'https://placehold.co/400x220/e2e8f0/1a1a40?text=ARTIGO+CIENT%C3%8DFICO';
                }}
              />
            </div>
            
            <div className='blog-card-body'>
              <div className='blog-author-area'>
                <div className='blog-avatar-fake'>
                  {artigo.author?.avatarUrl ? (
                    <img className="autor-avatar-img" src={`${apiURL}${artigo.author?.avatarUrl}`
                } alt={artigo.author?.name } />
                  ) : ((artigo.author?.name || '?').charAt(0).toUpperCase())}
                </div>
                <div className='blog-author-info'>
                  <span className='lbl-publicado'>{artigo.source === 'ojs' ? 'REVISTA AMC' : 'PESQUISADOR'}</span>
                  <span className='blog-author-name'>{artigo.source === 'ojs' ? '' : 'Dr(a). '}{artigo.author?.name || 'Autor Desconhecido'}</span>
                </div>
              </div>

              <div className='blog-date' style={{ display: 'flex', gap: '15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Calendar size={14} />
                  <span>{formatarData(artigo.createdAt)}</span>
                </div>
                {/* Ícone extra para mostrar que é um PDF */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#0056b3' }}>
                  <FileText size={14} />
                  <span style={{ fontSize: '12px', fontWeight: 'bold' }}>PDF</span>
                </div>
              </div>

              <h3 className='blog-card-title' style={{ fontSize: '1.1rem' }}>{artigo.title}</h3>

              <p className='blog-card-excerpt'>
                {limitarResumo(artigo.abstract)}
              </p>
              
              {/* Link direcionando para a rota de Leitor de Artigo */}
              {artigo.source === 'ojs' ? (
                <a
                  href={artigo.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className='btn-ver-postagem'
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  LER NA REVISTA
                </a>
              ) : (
                <Link
                  to={`/artigo/${artigo.id}`}
                  className='btn-ver-postagem'
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  ACESSAR DOCUMENTO
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Paginação Idêntica à do Blog */}
      <Paginacao 
        paginaAtual={paginaSegura}
        totalPaginas={totalPaginas}
        onMudarPagina={setPaginaAtual}
      />
    </div>
  );
}
