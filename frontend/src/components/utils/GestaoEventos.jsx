import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Download,
  Users,
  FileText,
  ArrowLeft,
  Calendar,
  MapPin,
  Search,
  Mail,
  Phone,
} from 'lucide-react';
import CriarEvento from './CriarEvento.jsx';
import EditarEvento from './EditarEvento.jsx';
import './GestaoNoticias.css';
import './GestaoEventos.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function GestaoEventos() {
  const [eventos, setEventos] = useState([]);
  const [telaAtual, setTelaAtual] = useState('listar'); // 'listar' | 'criar' | 'editar' | 'inscritos'
  const [idSelecionado, setIdSelecionado] = useState(null);

  // Estados da tela de inscritos
  const [eventoInscritos, setEventoInscritos] = useState(null);
  const [inscritos, setInscritos] = useState([]);
  const [carregandoInscritos, setCarregandoInscritos] = useState(false);
  const [erroInscritos, setErroInscritos] = useState('');
  const [buscaInscrito, setBuscaInscrito] = useState('');
  const [exportando, setExportando] = useState('');

  const voltarParaLista = useCallback(() => {
    setTelaAtual('listar');
  }, []);

  useEffect(() => {
    if (telaAtual !== 'listar') return;
    let ativo = true;

    const carregarEventos = async () => {
      try {
        const response = await fetch(`${apiURL}/api/events`);
        if (!ativo) return;
        if (response.ok) {
          const dados = await response.json();
          setEventos(Array.isArray(dados) ? dados : []);
        }
      } catch (error) {
        console.error('Erro ao buscar lista de eventos:', error);
      }
    };

    carregarEventos();
    return () => {
      ativo = false;
    };
  }, [telaAtual]);

  const handleVerInscritos = async (evento) => {
    setIdSelecionado(evento.id);
    setEventoInscritos(evento);
    setInscritos([]);
    setErroInscritos('');
    setBuscaInscrito('');
    setCarregandoInscritos(true);
    setTelaAtual('inscritos');

    try {
      const response = await fetch(`${apiURL}/api/events/${evento.id}/registrations`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        if (data.evento) setEventoInscritos(data.evento);
        setInscritos(Array.isArray(data.inscritos) ? data.inscritos : []);
      } else {
        setErroInscritos(data.error || 'Não foi possível carregar os inscritos deste evento.');
      }
    } catch (error) {
      console.error('Erro ao buscar inscritos:', error);
      setErroInscritos('Erro de conexão ao buscar os inscritos.');
    } finally {
      setCarregandoInscritos(false);
    }
  };

  const handleDeletarEvento = async (id) => {
    if (!window.confirm('Tem certeza de que deseja excluir permanentemente este evento?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiURL}/api/events/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setEventos((prev) => prev.filter((item) => item.id !== id));
      } else {
        alert('Erro ao tentar excluir o evento.');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const baixarArquivoInscritos = async (id, formato) => {
    const ehPdf = formato === 'pdf';
    const endpoint = ehPdf
      ? `${apiURL}/api/events/${id}/export/pdf`
      : `${apiURL}/api/events/${id}/export`;
    const nomeArquivo = `inscritos_evento_${id}.${ehPdf ? 'pdf' : 'csv'}`;

    setExportando(`${id}-${formato}`);
    try {
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) {
        alert(`Não foi possível gerar o ${ehPdf ? 'PDF' : 'CSV'} de inscritos.`);
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = nomeArquivo;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Erro ao exportar ${formato}:`, error);
      alert('Erro de conexão ao baixar o arquivo.');
    } finally {
      setExportando('');
    }
  };

  if (telaAtual === 'criar') {
    return <CriarEvento voltarParaLista={voltarParaLista} />;
  }

  if (telaAtual === 'editar') {
    return <EditarEvento eventoId={idSelecionado} voltarParaLista={voltarParaLista} />;
  }

  if (telaAtual === 'inscritos') {
    const termo = buscaInscrito.trim().toLowerCase();
    const inscritosFiltrados = termo
      ? inscritos.filter((p) =>
          `${p.nome} ${p.email} ${p.telefone}`.toLowerCase().includes(termo),
        )
      : inscritos;

    return (
      <div className="inscritos-painel">
        <div className="inscritos-topo">
          <div className="inscritos-topo-esquerda">
            <button type="button" className="btn-voltar-eventos" onClick={voltarParaLista}>
              <ArrowLeft size={16} /> Voltar para Eventos
            </button>
            <h2 className="inscritos-evento-titulo">
              Inscritos — {eventoInscritos?.title || `Evento #${idSelecionado}`}
            </h2>
            {eventoInscritos && (
              <div className="inscritos-evento-meta">
                {eventoInscritos.date && (
                  <span>
                    <Calendar size={14} />
                    {new Date(eventoInscritos.date).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
                {eventoInscritos.location && (
                  <span>
                    <MapPin size={14} />
                    {eventoInscritos.location}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="inscritos-acoes-export">
            <button
              type="button"
              className="btn-export-pdf"
              onClick={() => baixarArquivoInscritos(idSelecionado, 'pdf')}
              disabled={exportando === `${idSelecionado}-pdf`}
            >
              <FileText size={16} />
              {exportando === `${idSelecionado}-pdf` ? 'Gerando PDF...' : 'Baixar Planilha (PDF)'}
            </button>

            <button
              type="button"
              className="btn-export-csv"
              onClick={() => baixarArquivoInscritos(idSelecionado, 'csv')}
              disabled={exportando === `${idSelecionado}-csv`}
            >
              <Download size={16} />
              {exportando === `${idSelecionado}-csv` ? 'Baixando...' : 'Baixar CSV (Excel)'}
            </button>
          </div>
        </div>

        <div className="inscritos-barra-busca">
          <div className="inscritos-busca-input-box">
            <Search size={17} color="#64748b" />
            <input
              type="text"
              placeholder="Buscar inscrito por nome, e-mail ou telefone..."
              value={buscaInscrito}
              onChange={(e) => setBuscaInscrito(e.target.value)}
            />
          </div>
          <span className="inscritos-contador-badge">
            {inscritosFiltrados.length} de {inscritos.length} inscrito(s)
          </span>
        </div>

        {erroInscritos && (
          <div style={{ padding: '12px 16px', borderRadius: '10px', backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}>
            {erroInscritos}
          </div>
        )}

        <div className="inscritos-tabela-wrapper">
          <table className="gestao-table">
            <thead>
              <tr>
                <th style={{ width: '56px' }}>#</th>
                <th>NOME</th>
                <th>E-MAIL</th>
                <th>TELEFONE</th>
                <th>INSCRIÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {carregandoInscritos ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                    Carregando lista de inscritos...
                  </td>
                </tr>
              ) : inscritosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                    {termo
                      ? 'Nenhum inscrito encontrado para a busca informada.'
                      : 'Nenhum participante inscrito neste evento ainda.'}
                  </td>
                </tr>
              ) : (
                inscritosFiltrados.map((pessoa, idx) => (
                  <tr key={pessoa.id}>
                    <td>{idx + 1}</td>
                    <td className="table-titulo">{pessoa.nome}</td>
                    <td>
                      {pessoa.email ? (
                        <a href={`mailto:${pessoa.email}`} className="inscritos-email-link">
                          <Mail size={13} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                          {pessoa.email}
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      <Phone size={13} style={{ marginRight: '6px', verticalAlign: '-2px', color: '#64748b' }} />
                      {pessoa.telefone || '-'}
                    </td>
                    <td>
                      {pessoa.createdAt
                        ? new Date(pessoa.createdAt).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="gestao-container">
      <div className="gestao-header">
        <h2>GESTÃO DE EVENTOS (AMC)</h2>
        <button type="button" className="btn-novo-registro" onClick={() => setTelaAtual('criar')}>
          <Plus size={16} /> Novo Evento
        </button>
      </div>

      <table className="gestao-table">
        <thead>
          <tr>
            <th>TÍTULO DO EVENTO</th>
            <th>DATA DO EVENTO</th>
            <th>LOCAL</th>
            <th>INSCRITOS</th>
            <th style={{ textAlign: 'center' }}>AÇÕES</th>
          </tr>
        </thead>
        <tbody>
          {eventos.length === 0 ? (
            <tr>
              <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                Nenhum evento registrado ainda.
              </td>
            </tr>
          ) : (
            eventos.map((item) => {
              const qtdInscritos = item._count?.registrations ?? 0;

              return (
                <tr key={item.id}>
                  <td>
                    <span
                      className="eventos-titulo-cell"
                      onClick={() => window.open(`/eventos/${item.id}`, '_blank')}
                      title="Visualizar página pública do evento"
                    >
                      {item.title}
                      <ExternalLink size={14} color="#64748b" />
                    </span>
                  </td>

                  <td>
                    {new Date(item.date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>

                  <td>{item.location}</td>

                  <td>
                    <button
                      type="button"
                      className="btn-inscritos-pill"
                      onClick={() => handleVerInscritos(item)}
                      title="Visualizar inscritos deste evento"
                    >
                      <Users size={14} />
                      <span>
                        {qtdInscritos} {qtdInscritos === 1 ? 'inscrito' : 'inscritos'}
                      </span>
                    </button>
                  </td>

                  <td className="table-acoes">
                    <button
                      type="button"
                      className="btn-acao-inscritos"
                      title="Ver lista de inscritos"
                      onClick={() => handleVerInscritos(item)}
                    >
                      <Users size={17} />
                    </button>
                    <button
                      type="button"
                      className="btn-acao-pdf"
                      title="Baixar Planilha de Inscritos (PDF)"
                      onClick={() => baixarArquivoInscritos(item.id, 'pdf')}
                      disabled={exportando === `${item.id}-pdf`}
                    >
                      <FileText size={17} />
                    </button>
                    <button
                      type="button"
                      className="btn-acao-download"
                      title="Baixar Lista de Inscritos (CSV / Excel)"
                      onClick={() => baixarArquivoInscritos(item.id, 'csv')}
                      disabled={exportando === `${item.id}-csv`}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      type="button"
                      className="btn-acao-edit"
                      title="Editar Evento"
                      onClick={() => {
                        setIdSelecionado(item.id);
                        setTelaAtual('editar');
                      }}
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      type="button"
                      className="btn-acao-delete"
                      title="Excluir Evento"
                      onClick={() => handleDeletarEvento(item.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
