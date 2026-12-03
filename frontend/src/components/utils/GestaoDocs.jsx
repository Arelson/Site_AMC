import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  ExternalLink,
  Download,
  Search,
  Filter
} from 'lucide-react';
import CriarDocumento from '../elements/CriarDocs.jsx';
import './GestaoDocs.css';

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
  if (!dataStr) return '-';
  const data = new Date(dataStr);
  if (Number.isNaN(data.getTime())) return '-';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export default function GestaoDocumentos() {
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todos');
  const [modoCriar, setModoCriar] = useState(false);
  const [deletandoId, setDeletandoId] = useState(null);

  const carregarDocumentos = useCallback(async () => {
    setLoading(true);
    setErro('');

    try {
      const params = new URLSearchParams();
      if (categoriaFiltro && categoriaFiltro !== 'Todos') {
        params.append('category', categoriaFiltro);
      }
      if (busca.trim()) {
        params.append('search', busca.trim());
      }

      const queryString = params.toString();
      const url = `${apiURL}/api/docs${queryString ? `?${queryString}` : ''}`;

      const response = await fetch(url);

      if (response.ok) {
        const dados = await response.json();
        setDocumentos(Array.isArray(dados) ? dados : []);
      } else {
        setErro('Não foi possível carregar os documentos públicos.');
      }
    } catch (error) {
      console.error('Erro ao carregar documentos:', error);
      setErro('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  }, [categoriaFiltro, busca]);

  useEffect(() => {
    if (!modoCriar) {
      const debounce = setTimeout(() => {
        carregarDocumentos();
      }, 250);
      return () => clearTimeout(debounce);
    }
  }, [carregarDocumentos, modoCriar]);

  const handleDeletar = async (doc) => {
    const confirmou = window.confirm(
      `Tem certeza que deseja excluir o documento "${doc.title}"? O arquivo PDF também será removido do servidor.`
    );
    if (!confirmou) return;

    setDeletandoId(doc.id);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiURL}/api/docs/${doc.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setDocumentos((prev) => prev.filter((item) => item.id !== doc.id));
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(`Erro: ${errorData.error || 'Não foi possível excluir o documento.'}`);
      }
    } catch (error) {
      console.error('Erro ao excluir documento:', error);
      alert('Erro de conexão com o servidor.');
    } finally {
      setDeletandoId(null);
    }
  };

  // Alterna para a tela de criação e recarrega a lista ao voltar
  if (modoCriar) {
    return (
      <CriarDocumento
        voltarParaLista={(e) => {
          if (e && e.preventDefault) e.preventDefault();
          setModoCriar(false);
        }}
      />
    );
  }

  return (
    <section className="gestao-doc-container">
      {/* Cabeçalho */}
      <div className="gestao-doc-header">
        <div>
          <h2 className="gestao-doc-titulo">Gestão de Documentos Públicos</h2>
          <p className="gestao-doc-subtitulo">
            Publique, consulte e gerencie editais, atas, estatutos e arquivos oficiais da AMC.
          </p>
        </div>

        <button
          type="button"
          className="btn-novo-documento"
          onClick={() => setModoCriar(true)}
        >
          <Plus size={18} /> Novo Documento
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="gestao-doc-filtros">
        <div className="gestao-doc-busca">
          <Search size={18} className="gestao-doc-icone-input" />
          <input
            type="text"
            placeholder="Buscar por título ou descrição..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div className="gestao-doc-select-box">
          <Filter size={16} className="gestao-doc-icone-input" />
          <select
            value={categoriaFiltro}
            onChange={(e) => setCategoriaFiltro(e.target.value)}
            aria-label="Filtrar por categoria"
          >
            {CATEGORIAS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'Todos' ? 'Todas as categorias' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mensagem de erro */}
      {erro && <div className="gestao-doc-alerta-erro">{erro}</div>}

      {/* Lista / Tabela */}
      <div className="gestao-doc-card-tabela">
        {loading ? (
          <div className="gestao-doc-estado">Carregando documentos...</div>
        ) : documentos.length === 0 ? (
          <div className="gestao-doc-estado">
            <FileText size={36} className="gestao-doc-icone-vazio" />
            <p>Nenhum documento encontrado.</p>
            {(busca || categoriaFiltro !== 'Todos') && (
              <button
                type="button"
                className="btn-limpar-filtros"
                onClick={() => {
                  setBusca('');
                  setCategoriaFiltro('Todos');
                }}
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="gestao-doc-tabela-scroll">
            <table className="gestao-doc-tabela">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Categoria</th>
                  <th>Publicação</th>
                  <th className="col-acoes">Ações</th>
                </tr>
              </thead>
              <tbody>
                {documentos.map((doc) => {
                  const pdfUrl = doc.fileUrl?.startsWith('http')
                    ? doc.fileUrl
                    : `${apiURL}${doc.fileUrl}`;

                  return (
                    <tr key={doc.id}>
                      <td>
                        <div className="doc-celula-info">
                          <div className="doc-pdf-mini-icone">
                            <FileText size={20} />
                          </div>
                          <div className="doc-celula-textos">
                            <strong className="doc-item-titulo">{doc.title}</strong>
                            {doc.description && (
                              <span className="doc-item-descricao">{doc.description}</span>
                            )}
                            {doc.fileName && (
                              <span className="doc-item-arquivo">{doc.fileName}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="doc-badge-categoria">{doc.category}</span>
                      </td>

                      <td className="doc-celula-data">{formatarData(doc.createdAt)}</td>

                      <td className="col-acoes">
                        <div className="doc-acoes-grupo">
                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-acao-doc visualizar"
                            title="Visualizar PDF em nova aba"
                          >
                            <ExternalLink size={16} />
                          </a>

                          <a
                            href={pdfUrl}
                            download={doc.fileName || `${doc.title}.pdf`}
                            className="btn-acao-doc baixar"
                            title="Baixar PDF"
                          >
                            <Download size={16} />
                          </a>

                          <button
                            type="button"
                            className="btn-acao-doc excluir"
                            onClick={() => handleDeletar(doc)}
                            disabled={deletandoId === doc.id}
                            title="Excluir documento"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}