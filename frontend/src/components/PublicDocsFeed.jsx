import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Search,
  Calendar,
  ExternalLink,
  Download,
  FolderOpen,
  X
} from 'lucide-react';
import './PublicDocsFeed.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const CATEGORIAS = [
  'Todos',
  'Estatuto',
  'Regimento Interno',
  'Edital',
  'Ata',
  'Resolução',
  'Portaria',
  'Relatório',
  'Outros',
];

const formatarData = (dataStr) => {
  if (!dataStr) return '';
  const data = new Date(dataStr);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

const resolverUrlArquivo = (fileUrl) => {
  if (!fileUrl) return '#';
  if (fileUrl.startsWith('http')) return fileUrl;
  return `${apiURL}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
};

export default function DocumentosPage() {
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');

  const carregarDocumentos = useCallback(async () => {
    setLoading(true);
    setErro('');

    try {
      const params = new URLSearchParams();
      if (categoriaAtiva && categoriaAtiva !== 'Todos') {
        params.append('category', categoriaAtiva);
      }
      if (busca.trim()) {
        params.append('search', busca.trim());
      }

      const query = params.toString();
      const response = await fetch(
        `${apiURL}/api/docs${query ? `?${query}` : ''}`
      );

      if (response.ok) {
        const dados = await response.json();
        setDocumentos(Array.isArray(dados) ? dados : []);
      } else {
        setErro('Não foi possível carregar os documentos no momento.');
      }
    } catch (error) {
      console.error('Erro ao buscar documentos públicos:', error);
      setErro('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  }, [categoriaAtiva, busca]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      carregarDocumentos();
    }, 250);

    return () => clearTimeout(debounce);
  }, [carregarDocumentos]);

  const limparFiltros = () => {
    setBusca('');
    setCategoriaAtiva('Todos');
  };

  return (
    <div className="docs-page-wrapper">

      <main className="docs-conteudo-principal">
        <div className="docs-container">
          {/* Barra de Busca e Filtros por Categoria */}
          <section className="docs-filtros-bloco">
            <div className="docs-busca-box">
              <Search size={19} className="docs-busca-icone" />
              <input
                type="text"
                placeholder="Pesquisar documento por título ou assunto..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                aria-label="Pesquisar documentos"
              />
              {busca && (
                <button
                  type="button"
                  className="docs-busca-limpar"
                  onClick={() => setBusca('')}
                  aria-label="Limpar busca"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="docs-categorias-bar" role="tablist" aria-label="Filtrar por categoria">
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={categoriaAtiva === cat}
                  className={`docs-cat-pill ${categoriaAtiva === cat ? 'ativa' : ''}`}
                  onClick={() => setCategoriaAtiva(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Alerta de Erro */}
          {erro && <div className="docs-alerta-erro">{erro}</div>}

          {/* Feed em Grid (padrão visual do Blog) */}
          {loading ? (
            <div className="feed-docs-grid">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="doc-card-skeleton">
                  <div className="doc-skeleton-topo" />
                  <div className="doc-skeleton-linha" />
                  <div className="doc-skeleton-linha media" />
                  <div className="doc-skeleton-linha curta" />
                </div>
              ))}
            </div>
          ) : documentos.length === 0 ? (
            <div className="docs-vazio">
              <FolderOpen size={44} className="docs-vazio-icone" />
              <h3>Nenhum documento encontrado</h3>
              <p>
                {busca || categoriaAtiva !== 'Todos'
                  ? 'Não encontramos documentos com os filtros selecionados.'
                  : 'Ainda não há documentos públicos cadastrados.'}
              </p>
              {(busca || categoriaAtiva !== 'Todos') && (
                <button
                  type="button"
                  className="docs-btn-limpar"
                  onClick={limparFiltros}
                >
                  Mostrar todos os documentos
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="docs-contador">
                Exibindo <strong>{documentos.length}</strong>{' '}
                {documentos.length === 1 ? 'documento' : 'documentos'}
                {categoriaAtiva !== 'Todos' && (
                  <>
                    {' '}
                    em <strong>{categoriaAtiva}</strong>
                  </>
                )}
              </div>

              <div className="feed-docs-grid">
                {documentos.map((doc) => {
                  const pdfUrl = resolverUrlArquivo(doc.fileUrl);

                  return (
                    <article key={doc.id} className="doc-card">
                      {/* Topo visual do Card (equivalente ao banner do artigo) */}
                      <div className="doc-card-banner">
                        <span className="doc-card-categoria">{doc.category}</span>
                        <div className="doc-card-pdf-emblema">
                          <FileText size={38} />
                          <span>PDF</span>
                        </div>
                      </div>

                      {/* Corpo do Card */}
                      <div className="doc-card-corpo">
                        {doc.createdAt && (
                          <span className="doc-card-data">
                            <Calendar size={14} />
                            {formatarData(doc.createdAt)}
                          </span>
                        )}

                        <h2 className="doc-card-titulo">{doc.title}</h2>

                        {doc.description ? (
                          <p className="doc-card-descricao">{doc.description}</p>
                        ) : (
                          <p className="doc-card-descricao doc-card-sem-desc">
                            Documento oficial disponível para consulta e download em formato PDF.
                          </p>
                        )}

                        {doc.fileName && (
                          <span className="doc-card-arquivo" title={doc.fileName}>
                            {doc.fileName}
                          </span>
                        )}

                        {/* Rodapé com Ações */}
                        <div className="doc-card-acoes">
                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="doc-btn-visualizar"
                          >
                            <ExternalLink size={15} /> Visualizar
                          </a>

                          <a
                            href={pdfUrl}
                            download={doc.fileName || `${doc.title}.pdf`}
                            className="doc-btn-baixar"
                          >
                            <Download size={15} /> Baixar PDF
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}