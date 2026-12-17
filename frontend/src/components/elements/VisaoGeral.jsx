import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Activity,
  PlusCircle,
  Pencil,
  Trash2,
  Clock,
  Sparkles,
} from 'lucide-react';
import './VisaoGeral.css';
import DashboardHeader from '../utils/DashboardHeader.jsx';
import Paginacao from '../layouts/Paginacao.jsx';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const ITENS_POR_PAGINA = 15;

const acoesTraduzidas = {
  CREATE: { texto: 'Criou', classe: 'badge-create' },
  UPDATE: { texto: 'Editou', classe: 'badge-update' },
  DELETE: { texto: 'Apagou', classe: 'badge-delete' },
  EXPORT: { texto: 'Exportou', classe: 'badge-export' },
};

const entidadesTraduzidas = {
  News: 'Notícia',
  Member: 'Membro',
  InviteCode: 'Código de Convite',
  Event: 'Evento',
  EventRegistration: 'Inscritos de Evento',
  Post: 'Postagem',
  Article: 'Artigo',
  PublicDocument: 'Documento Público',
  docs: 'Documento Público',
  SobreAcademia: 'Sobre a Academia',
  MembroDiretoria: 'Diretoria',
  DocumentoSobre: 'Documento (Sobre)',
  Settings: 'Configurações',
};

// Fallback para garantir o link mesmo em registros sem targetUrl pré-calculado
const resolverLinkLocal = (log) => {
  if (log.targetUrl !== undefined) return log.targetUrl;
  if (log.action === 'DELETE') return null;

  const id = log.entityId;
  switch (log.entity) {
    case 'News':
      return id ? `/noticia/${id}` : null;
    case 'Post':
      return id ? `/post/${id}` : null;
    case 'Article':
      return id ? `/artigo/${id}` : null;
    case 'Event':
    case 'EventRegistration':
      return id ? `/eventos/${id}` : null;
    case 'Member':
      return id ? `/members/${id}` : null;
    case 'PublicDocument':
    case 'docs':
      return '/docs/';
    case 'SobreAcademia':
    case 'MembroDiretoria':
    case 'DocumentoSobre':
      return '/sobre/';
    default:
      return null;
  }
};

// Formata mensagens novas (details.message) e garante boa leitura de logs antigos
const formatarDetalhesLog = (log) => {
  const details = log.details;
  if (!details || typeof details !== 'object') return null;

  if (details.message) return details.message;

  if (details.memberName) {
    const cargo = details.cargo ? ` (${details.cargo})` : '';
    return `${details.memberName}${cargo}`;
  }

  if (details.gestaoAtual) {
    return `Textos institucionais atualizados (${details.gestaoAtual}).`;
  }

  if (details.tituloExibicao) {
    return `Documento exibido como "${details.tituloExibicao}".`;
  }

  if (details.title) return details.title;

  return null;
};

export default function VisaoGeral() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [retencaoDias, setRetencaoDias] = useState(30);
  const [resumo, setResumo] = useState({ total: 0, CREATE: 0, UPDATE: 0, DELETE: 0, EXPORT: 0 });

  const [filtroAcao, setFiltroAcao] = useState('');
  const [filtroEntidade, setFiltroEntidade] = useState('');
  const [recarregarKey, setRecarregarKey] = useState(0);
  const [limpando, setLimpando] = useState(false);
  const [feedbackLimpeza, setFeedbackLimpeza] = useState('');

  const isAdmin = localStorage.getItem('role') === 'ADMIN';

  useEffect(() => {
    let ativo = true;

    const carregarLogs = async () => {
      try {
        const params = new URLSearchParams({
          page: String(paginaAtual),
          limit: String(ITENS_POR_PAGINA),
        });
        if (filtroAcao) params.set('action', filtroAcao);
        if (filtroEntidade) params.set('entity', filtroEntidade);

        const res = await fetch(`${apiURL}/api/logs?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });
        const data = await res.json();

        if (!ativo) return;

        if (res.ok && Array.isArray(data.logs)) {
          setLogs(data.logs);
          setTotalPaginas(data.totalPaginas || 1);
          setTotalLogs(data.totalLogs || 0);
          if (data.retencaoDias) setRetencaoDias(data.retencaoDias);
          if (data.resumo) setResumo(data.resumo);
        } else if (Array.isArray(data)) {
          setLogs(data);
          setTotalPaginas(1);
          setTotalLogs(data.length);
        } else {
          setLogs([]);
        }
      } catch (err) {
        if (!ativo) return;
        console.error('Erro ao carregar os logs:', err);
        setLogs([]);
      } finally {
        if (ativo) setLoading(false);
      }
    };

    carregarLogs();

    return () => {
      ativo = false;
    };
  }, [paginaAtual, filtroAcao, filtroEntidade, recarregarKey]);

  const handleMudarPagina = (novaPagina) => {
    setLoading(true);
    setPaginaAtual(novaPagina);
  };

  const handleMudarFiltroAcao = (e) => {
    setLoading(true);
    setFiltroAcao(e.target.value);
    setPaginaAtual(1);
  };

  const handleMudarFiltroEntidade = (e) => {
    setLoading(true);
    setFiltroEntidade(e.target.value);
    setPaginaAtual(1);
  };

  const handleLimpezaManual = async () => {
    if (limpando) return;
    setLimpando(true);
    setFeedbackLimpeza('');
    try {
      const res = await fetch(`${apiURL}/api/logs/cleanup`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      const data = await res.json();
      setFeedbackLimpeza(data.message || 'Limpeza concluída.');
      if (res.ok && data.deletedCount > 0) {
        setLoading(true);
        setPaginaAtual(1);
        setRecarregarKey((k) => k + 1);
      }
    } catch (err) {
      console.error('Erro ao limpar logs antigos:', err);
      setFeedbackLimpeza('Não foi possível executar a limpeza agora.');
    } finally {
      setLimpando(false);
    }
  };

  return (
    <div className="visao-geral">
      <DashboardHeader />

      <section className="visao-geral-generalinfo">
        <div className="card-info">
          <div className="card-info-topo">
            <span className="card-info-label">Atividades no Mês</span>
            <Activity size={18} className="card-info-icone icone-azul" />
          </div>
          <strong className="card-info-valor">{resumo.total}</strong>
          <span className="card-info-sub">Retenção de {retencaoDias} dias</span>
        </div>

        <div className="card-info">
          <div className="card-info-topo">
            <span className="card-info-label">Criações</span>
            <PlusCircle size={18} className="card-info-icone icone-verde" />
          </div>
          <strong className="card-info-valor">{resumo.CREATE}</strong>
          <span className="card-info-sub">Itens publicados ou cadastrados</span>
        </div>

        <div className="card-info">
          <div className="card-info-topo">
            <span className="card-info-label">Edições</span>
            <Pencil size={18} className="card-info-icone icone-amarelo" />
          </div>
          <strong className="card-info-valor">{resumo.UPDATE}</strong>
          <span className="card-info-sub">Alterações registradas</span>
        </div>

        <div className="card-info">
          <div className="card-info-topo">
            <span className="card-info-label">Exclusões</span>
            <Trash2 size={18} className="card-info-icone icone-roxo" />
          </div>
          <strong className="card-info-valor">{resumo.DELETE}</strong>
          <span className="card-info-sub">
            {resumo.EXPORT > 0 ? `+ ${resumo.EXPORT} exportação(ões)` : 'Itens removidos'}
          </span>
        </div>
      </section>

      <section className="visao-geral-recentactivity">
        <div className="historico-cabecalho">
          <div>
            <h1 className="historico-titulo">Histórico de Atividades</h1>
            <p className="historico-politica">
              <Clock size={14} />
              <span>
                Limpeza automática mensal: registros com mais de {retencaoDias} dias são removidos automaticamente.
              </span>
            </p>
          </div>

          <div className="historico-controles">
            <select
              className="historico-select"
              value={filtroAcao}
              onChange={handleMudarFiltroAcao}
              aria-label="Filtrar por ação"
            >
              <option value="">Todas as ações</option>
              <option value="CREATE">Criações</option>
              <option value="UPDATE">Edições</option>
              <option value="DELETE">Exclusões</option>
              <option value="EXPORT">Exportações</option>
            </select>

            <select
              className="historico-select"
              value={filtroEntidade}
              onChange={handleMudarFiltroEntidade}
              aria-label="Filtrar por tipo de item"
            >
              <option value="">Todos os itens</option>
              <option value="News">Notícias</option>
              <option value="Post">Postagens</option>
              <option value="Article">Artigos</option>
              <option value="Event">Eventos</option>
              <option value="Member">Membros</option>
              <option value="PublicDocument">Documentos Públicos</option>
              <option value="SobreAcademia">Sobre a Academia</option>
              <option value="MembroDiretoria">Diretoria</option>
              <option value="InviteCode">Convites</option>
            </select>

            {isAdmin && (
              <button
                type="button"
                className="btn-limpar-logs"
                onClick={handleLimpezaManual}
                disabled={limpando}
                title={`Remover agora registros com mais de ${retencaoDias} dias`}
              >
                <Sparkles size={15} />
                {limpando ? 'Limpando...' : 'Limpar +30 dias'}
              </button>
            )}
          </div>
        </div>

        {feedbackLimpeza && (
          <div className="historico-feedback" role="status">
            {feedbackLimpeza}
          </div>
        )}

        <div className="table-container">
          <table className="historico-table">
            <thead>
              <tr>
                <th>Data e Hora</th>
                <th>Usuário Responsável</th>
                <th>Ação</th>
                <th>Item Afetado</th>
                <th>Detalhes da Alteração</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="table-empty">
                    Carregando histórico...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="table-empty">
                    Nenhuma atividade encontrada para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const nomeUsuario = log.user?.name || 'Usuário Desconhecido';
                  const entidadeLabel = entidadesTraduzidas[log.entity] || log.entity || 'Item';
                  const linkDestino = resolverLinkLocal(log);
                  const detalheTexto = formatarDetalhesLog(log);

                  return (
                    <tr key={log.id}>
                      <td className="col-data">
                        {new Date(log.createdAt).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="col-usuario">
                        <div className="usuario-info">
                          <div className="avatar">
                            {log.user?.avatarUrl ? (
                              <img
                                className="avatar"
                                src={`${apiURL}${log.user.avatarUrl}`}
                                alt={nomeUsuario}
                              />
                            ) : (
                              nomeUsuario.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="usuario-textos">
                            <span className="usuario-nome">{nomeUsuario}</span>
                            <span className="usuario-cargo">
                              {log.user?.role === 'ADMIN' ? 'Administrador' : 'Membro da Equipe'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="col-acao">
                        <span
                          className={`badge ${acoesTraduzidas[log.action]?.classe || 'badge-default'}`}
                        >
                          {acoesTraduzidas[log.action]?.texto || log.action}
                        </span>
                      </td>

                      <td className="col-item">
                        {linkDestino ? (
                          <Link
                            to={linkDestino}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="item-link"
                            title={`Abrir ${entidadeLabel}${log.entityId ? ` #${log.entityId}` : ''} em nova aba`}
                          >
                            <span className="item-nome">{entidadeLabel}</span>
                            {log.entityId !== null && log.entityId !== undefined && (
                              <span className="item-id">#{log.entityId}</span>
                            )}
                            <ExternalLink size={13} className="item-link-icone" />
                          </Link>
                        ) : (
                          <div className="item-estatico">
                            <span className="item-nome">{entidadeLabel}</span>
                            {log.entityId !== null && log.entityId !== undefined && (
                              <span className="item-id">#{log.entityId}</span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="col-detalhes">
                        {detalheTexto ? (
                          <span className="detalhe-texto">{detalheTexto}</span>
                        ) : (
                          <span className="detalhe-vazio">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && totalLogs > 0 && (
          <div className="historico-rodape">
            <span className="historico-contagem">
              Mostrando {logs.length} de {totalLogs} registro(s) — Página {paginaAtual} de{' '}
              {totalPaginas}
            </span>
            <Paginacao
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              onMudarPagina={handleMudarPagina}
            />
          </div>
        )}
      </section>
    </div>
  );
}
