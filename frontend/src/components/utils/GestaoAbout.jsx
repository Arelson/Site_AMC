import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  FileText,
  Save,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  ExternalLink
} from 'lucide-react';
import './GestaoAbout.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DIRETORIAS = [
  { key: 'DIRETORIA_EXECUTIVA', label: 'Diretoria Executiva' },
  { key: 'DIRETORIA_TECNICA', label: 'Diretoria Técnica' },
  { key: 'CONSELHO_FISCAL', label: 'Conselho Fiscal' },
  { key: 'RELACOES_INSTITUCIONAIS', label: 'Diretoria de Relações Institucionais' },
];

const extrairArray = (json) => {
  if (Array.isArray(json)) return json;
  return json?.data || json?.members || json?.membros || json?.documents || [];
};

const resolverUrl = (caminho) => {
  if (!caminho || caminho === 'default.png') return null;
  if (caminho.startsWith('http')) return caminho;
  return `${apiURL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

export default function GestaoSobre() {
  const [abaAtiva, setAbaAtiva] = useState('textos');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ texto: '', tipo: '' });

  // 1. Estados dos Textos Institucionais
  const [gestaoAtual, setGestaoAtual] = useState('');
  const [ataOrigem, setAtaOrigem] = useState('');
  const [missao, setMissao] = useState('');
  const [visao, setVisao] = useState('');
  const [valores, setValores] = useState('');
  const [salvandoTextos, setSalvandoTextos] = useState(false);

  // 2. Estados das Diretorias e Lista de Membros
  const [diretoriasLista, setDiretoriasLista] = useState([]);
  const [todosMembros, setTodosMembros] = useState([]);
  const [novoDiretoria, setNovoDiretoria] = useState('DIRETORIA_EXECUTIVA');
  const [novoMemberId, setNovoMemberId] = useState('');
  const [novoCargo, setNovoCargo] = useState('');
  const [novaOrdemMembro, setNovaOrdemMembro] = useState('1');
  const [adicionandoMembro, setAdicionandoMembro] = useState(false);

  // Edição inline de integrante da diretoria
  const [editandoMembroId, setEditandoMembroId] = useState(null);
  const [editCargo, setEditCargo] = useState('');
  const [editOrdemMembro, setEditOrdemMembro] = useState('0');

  // 3. Estados dos Documentos Vinculados e Acervo Público
  const [documentosVinculados, setDocumentosVinculados] = useState([]);
  const [todosDocumentos, setTodosDocumentos] = useState([]);
  const [novoDocId, setNovoDocId] = useState('');
  const [novoTituloExibicao, setNovoTituloExibicao] = useState('');
  const [novaOrdemDoc, setNovaOrdemDoc] = useState('1');
  const [vinculandoDoc, setVinculandoDoc] = useState(false);

  // Edição inline de documento vinculado
  const [editandoDocId, setEditandoDocId] = useState(null);
  const [editTituloDoc, setEditTituloDoc] = useState('');
  const [editOrdemDoc, setEditOrdemDoc] = useState('0');

  const mostrarFeedback = (texto, tipo = 'sucesso') => {
    setFeedback({ texto, tipo });
    setTimeout(() => {
      setFeedback((atual) => (atual.texto === texto ? { texto: '', tipo: '' } : atual));
    }, 4500);
  };

  // Carrega dados da página Sobre + Membros + Documentos Públicos em paralelo
  useEffect(() => {
    let ativo = true;

    const carregarDados = async () => {
      try {
        const [resAbout, resMembers, resDocs] = await Promise.all([
          fetch(`${apiURL}/api/about`),
          fetch(`${apiURL}/api/auth/members`),
          fetch(`${apiURL}/api/docs`),
        ]);

        if (!ativo) return;

        if (resAbout.ok) {
          const dadosAbout = await resAbout.json();
          const sobre = dadosAbout.sobre || {};
          setGestaoAtual(sobre.gestaoAtual || '');
          setAtaOrigem(sobre.ataOrigem || '');
          setMissao(sobre.missao || '');
          setVisao(sobre.visao || '');
          setValores(sobre.valores || '');
          setDiretoriasLista(Array.isArray(dadosAbout.diretorias) ? dadosAbout.diretorias : []);
          setDocumentosVinculados(Array.isArray(dadosAbout.documentos) ? dadosAbout.documentos : []);
        }

        if (resMembers.ok) {
          const dadosMembers = await resMembers.json();
          const lista = extrairArray(dadosMembers).sort((a, b) =>
            (a.name || '').localeCompare(b.name || '', 'pt-BR')
          );
          setTodosMembros(lista);
        }

        if (resDocs.ok) {
          const dadosDocs = await resDocs.json();
          setTodosDocumentos(extrairArray(dadosDocs));
        }
      } catch (error) {
        if (ativo) {
          console.error('Erro ao carregar gestão da página Sobre:', error);
          setFeedback({ texto: 'Erro de conexão ao carregar os dados.', tipo: 'erro' });
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    };

    carregarDados();

    return () => {
      ativo = false;
    };
  }, []);

  // ==========================================================================
  // HANDLERS: ABA 1 - TEXTOS INSTITUCIONAIS
  // ==========================================================================
  const handleSalvarTextos = async (e) => {
    e.preventDefault();
    if (!ataOrigem.trim() || !missao.trim() || !visao.trim() || !valores.trim()) {
      mostrarFeedback('Preencha a Ata de Origem, Missão, Visão e Valores antes de salvar.', 'erro');
      return;
    }

    setSalvandoTextos(true);
    try {
      const response = await fetch(`${apiURL}/api/about`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          gestaoAtual,
          ataOrigem,
          missao,
          visao,
          valores,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        mostrarFeedback(dados.message || 'Textos institucionais salvos com sucesso!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Não foi possível salvar as alterações.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao salvar textos:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    } finally {
      setSalvandoTextos(false);
    }
  };

  // ==========================================================================
  // HANDLERS: ABA 2 - DIRETORIAS E CONSELHO
  // ==========================================================================
  const handleAdicionarMembro = async (e) => {
    e.preventDefault();
    if (!novoMemberId || !novoCargo.trim()) {
      mostrarFeedback('Selecione o membro e informe o cargo na diretoria.', 'erro');
      return;
    }

    setAdicionandoMembro(true);
    try {
      const response = await fetch(`${apiURL}/api/about/board`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          diretoria: novoDiretoria,
          memberId: Number(novoMemberId),
          cargo: novoCargo.trim(),
          ordem: Number(novaOrdemMembro) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDiretoriasLista((prev) =>
          [...prev, dados.integrante].sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setNovoMemberId('');
        setNovoCargo('');
        setNovaOrdemMembro(String((Number(novaOrdemMembro) || 0) + 1));
        mostrarFeedback('Integrante adicionado à diretoria!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao adicionar integrante.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao adicionar integrante:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    } finally {
      setAdicionandoMembro(false);
    }
  };

  const iniciarEdicaoMembro = (item) => {
    setEditandoMembroId(item.id);
    setEditCargo(item.cargo || '');
    setEditOrdemMembro(String(item.ordem ?? 0));
  };

  const handleSalvarEdicaoMembro = async (id) => {
    if (!editCargo.trim()) {
      mostrarFeedback('O cargo não pode ficar vazio.', 'erro');
      return;
    }

    try {
      const response = await fetch(`${apiURL}/api/about/board/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          cargo: editCargo.trim(),
          ordem: Number(editOrdemMembro) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDiretoriasLista((prev) =>
          prev
            .map((item) => (item.id === id ? dados.integrante : item))
            .sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setEditandoMembroId(null);
        mostrarFeedback('Integrante atualizado!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao atualizar integrante.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao editar integrante:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  const handleRemoverMembro = async (item) => {
    const confirmou = window.confirm(
      `Remover ${item.member?.name} do cargo "${item.cargo}"? (O cadastro do membro na Academia não será apagado.)`
    );
    if (!confirmou) return;

    try {
      const response = await fetch(`${apiURL}/api/about/board/${item.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        setDiretoriasLista((prev) => prev.filter((x) => x.id !== item.id));
        mostrarFeedback('Integrante removido da diretoria.', 'sucesso');
      } else {
        const dados = await response.json().catch(() => ({}));
        mostrarFeedback(dados.error || 'Erro ao remover integrante.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao remover integrante:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  // ==========================================================================
  // HANDLERS: ABA 3 - DOCUMENTOS OFICIAIS
  // ==========================================================================
  const idsDocsVinculados = new Set(documentosVinculados.map((v) => v.documentId));

  const handleVincularDocumento = async (e) => {
    e.preventDefault();
    if (!novoDocId) {
      mostrarFeedback('Selecione um documento público para anexar.', 'erro');
      return;
    }

    setVinculandoDoc(true);
    try {
      const response = await fetch(`${apiURL}/api/about/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          documentId: Number(novoDocId),
          tituloExibicao: novoTituloExibicao.trim() || null,
          ordem: Number(novaOrdemDoc) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDocumentosVinculados((prev) =>
          [...prev, dados.documentoVinculado].sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setNovoDocId('');
        setNovoTituloExibicao('');
        setNovaOrdemDoc(String((Number(novaOrdemDoc) || 0) + 1));
        mostrarFeedback('Documento vinculado à página Sobre!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao vincular documento.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao vincular documento:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    } finally {
      setVinculandoDoc(false);
    }
  };

  const iniciarEdicaoDoc = (vinculo) => {
    setEditandoDocId(vinculo.id);
    setEditTituloDoc(vinculo.tituloExibicao || '');
    setEditOrdemDoc(String(vinculo.ordem ?? 0));
  };

  const handleSalvarEdicaoDoc = async (id) => {
    try {
      const response = await fetch(`${apiURL}/api/about/documents/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          tituloExibicao: editTituloDoc.trim() || null,
          ordem: Number(editOrdemDoc) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDocumentosVinculados((prev) =>
          prev
            .map((v) => (v.id === id ? dados.documentoVinculado : v))
            .sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setEditandoDocId(null);
        mostrarFeedback('Documento atualizado!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao atualizar documento.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao editar vínculo do documento:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  const handleDesvincularDocumento = async (vinculo) => {
    const nomeDoc = vinculo.tituloExibicao || vinculo.document?.title;
    const confirmou = window.confirm(
      `Desvincular "${nomeDoc}" da página Sobre? O arquivo PDF continuará disponível em Documentos Públicos.`
    );
    if (!confirmou) return;

    try {
      const response = await fetch(`${apiURL}/api/about/documents/${vinculo.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        setDocumentosVinculados((prev) => prev.filter((v) => v.id !== vinculo.id));
        mostrarFeedback('Documento desvinculado da página Sobre.', 'sucesso');
      } else {
        const dados = await response.json().catch(() => ({}));
        mostrarFeedback(dados.error || 'Erro ao desvincular documento.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao desvincular documento:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  if (loading) {
    return (
      <section className="gestao-sobre-container">
        <div className="gestao-sobre-loading">Carregando configurações da página Sobre...</div>
      </section>
    );
  }

  return (
    <section className="gestao-sobre-container">
      {/* Cabeçalho */}
      <header className="gestao-sobre-header">
        <div>
          <h2 className="gestao-sobre-titulo">Gestão da Página &ldquo;Sobre a Academia&rdquo;</h2>
          <p className="gestao-sobre-subtitulo">
            Edite a ata de fundação, missão, visão, composição das diretorias e documentos oficiais em destaque.
          </p>
        </div>
      </header>

      {/* Feedback */}
      {feedback.texto && (
        <div className={`gestao-sobre-alerta ${feedback.tipo}`}>
          {feedback.texto}
        </div>
      )}

      {/* Abas de Navegação */}
      <div className="gestao-sobre-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'textos'}
          className={`sobre-tab-btn ${abaAtiva === 'textos' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('textos')}
        >
          <BookOpen size={17} />
          Textos Institucionais
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'diretorias'}
          className={`sobre-tab-btn ${abaAtiva === 'diretorias' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('diretorias')}
        >
          <Users size={17} />
          Diretorias e Conselho
          <span className="sobre-tab-badge">{diretoriasLista.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'documentos'}
          className={`sobre-tab-btn ${abaAtiva === 'documentos' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('documentos')}
        >
          <FileText size={17} />
          Documentos Oficiais
          <span className="sobre-tab-badge">{documentosVinculados.length}</span>
        </button>
      </div>

      {/* ================================================================== */}
      {/* ABA 1: TEXTOS INSTITUCIONAIS                                       */}
      {/* ================================================================== */}
      {abaAtiva === 'textos' && (
        <form onSubmit={handleSalvarTextos} className="gestao-sobre-card">
          <div className="sobre-form-grupo">
            <label htmlFor="gestaoAtual">Identificação da Gestão Atual (Opcional)</label>
            <input
              id="gestaoAtual"
              type="text"
              placeholder="Ex: Gestão 2026–2028"
              value={gestaoAtual}
              onChange={(e) => setGestaoAtual(e.target.value)}
            />
          </div>

          <div className="sobre-form-grupo">
            <label htmlFor="ataOrigem">Ata de Reunião / Texto de Origem da Academia *</label>
            <textarea
              id="ataOrigem"
              rows={10}
              placeholder="Cole ou digite aqui o texto histórico da ata de fundação da Academia Maranhense de Ciências..."
              value={ataOrigem}
              onChange={(e) => setAtaOrigem(e.target.value)}
              required
            />
            <small className="sobre-dica">
              Quebras de linha e parágrafos digitados aqui serão preservados na página pública.
            </small>
          </div>

          <div className="sobre-grid-duplo">
            <div className="sobre-form-grupo">
              <label htmlFor="missao">Missão *</label>
              <textarea
                id="missao"
                rows={5}
                placeholder="Descreva a missão institucional da AMC..."
                value={missao}
                onChange={(e) => setMissao(e.target.value)}
                required
              />
            </div>

            <div className="sobre-form-grupo">
              <label htmlFor="visao">Visão *</label>
              <textarea
                id="visao"
                rows={5}
                placeholder="Descreva a visão de futuro da AMC..."
                value={visao}
                onChange={(e) => setVisao(e.target.value)}
                required
              />
            </div>

            <div className="sobre-form-grupo">
              <label htmlFor="valores">Valores *</label>
              <textarea
                id="valores"
                rows={5}
                placeholder="Descreva os valores da AMC..."
                value={valores}
                onChange={(e) => setValores(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="sobre-form-rodape">
            <button type="submit" className="btn-sobre-primario" disabled={salvandoTextos}>
              <Save size={17} />
              {salvandoTextos ? 'Salvando...' : 'Salvar Textos Institucionais'}
            </button>
          </div>
        </form>
      )}

      {/* ================================================================== */}
      {/* ABA 2: DIRETORIAS E CONSELHO FISCAL                                */}
      {/* ================================================================== */}
      {abaAtiva === 'diretorias' && (
        <div className="sobre-secao-empilhada">
          {/* Formulário para adicionar novo integrante */}
          <form onSubmit={handleAdicionarMembro} className="gestao-sobre-card">
            <h3 className="sobre-subcard-titulo">Adicionar Integrante à Diretoria</h3>

            <div className="sobre-form-linha-board">
              <div className="sobre-form-grupo">
                <label htmlFor="select-diretoria">Órgão / Diretoria *</label>
                <select
                  id="select-diretoria"
                  value={novoDiretoria}
                  onChange={(e) => setNovoDiretoria(e.target.value)}
                >
                  {DIRETORIAS.map((dir) => (
                    <option key={dir.key} value={dir.key}>
                      {dir.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sobre-form-grupo">
                <label htmlFor="select-membro">Membro da Academia *</label>
                <select
                  id="select-membro"
                  value={novoMemberId}
                  onChange={(e) => setNovoMemberId(e.target.value)}
                  required
                >
                  <option value="">Selecione um membro...</option>
                  {todosMembros.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.cadeiraOcupacao ? `(${m.cadeiraOcupacao})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sobre-form-grupo">
                <label htmlFor="input-cargo-board">Cargo nesta Diretoria *</label>
                <input
                  id="input-cargo-board"
                  type="text"
                  placeholder="Ex: Presidente, 1º Secretário, Titular..."
                  value={novoCargo}
                  onChange={(e) => setNovoCargo(e.target.value)}
                  required
                />
              </div>

              <div className="sobre-form-grupo sobre-col-ordem">
                <label htmlFor="input-ordem-board">Ordem</label>
                <input
                  id="input-ordem-board"
                  type="number"
                  min={0}
                  value={novaOrdemMembro}
                  onChange={(e) => setNovaOrdemMembro(e.target.value)}
                />
              </div>
            </div>

            <div className="sobre-form-rodape">
              <button type="submit" className="btn-sobre-primario" disabled={adicionandoMembro}>
                <Plus size={17} />
                {adicionandoMembro ? 'Adicionando...' : 'Adicionar Integrante'}
              </button>
            </div>
          </form>

          {/* Listagem dos 4 Blocos de Diretoria */}
          <div className="sobre-diretorias-grid">
            {DIRETORIAS.map((dir) => {
              const integrantes = diretoriasLista.filter((item) => item.diretoria === dir.key);

              return (
                <div key={dir.key} className="gestao-sobre-card sobre-diretoria-bloco">
                  <div className="sobre-diretoria-bloco-header">
                    <h4>{dir.label}</h4>
                    <span className="sobre-contador-pill">
                      {integrantes.length} {integrantes.length === 1 ? 'membro' : 'membros'}
                    </span>
                  </div>

                  {integrantes.length === 0 ? (
                    <p className="sobre-lista-vazia">Nenhum integrante vinculado neste órgão.</p>
                  ) : (
                    <ul className="sobre-lista-itens">
                      {integrantes.map((item) => {
                        const avatar = resolverUrl(
                          item.member?.avatarUrl || item.member?.user?.avatarUrl
                        );
                        const emEdicao = editandoMembroId === item.id;

                        return (
                          <li key={item.id} className="sobre-item-linha">
                            <div className="sobre-item-principal">
                              <span className="sobre-ordem-tag" title="Ordem de exibição">
                                #{item.ordem}
                              </span>

                              <div className="sobre-mini-avatar">
                                {avatar ? (
                                  <img src={avatar} alt={item.member?.name} />
                                ) : (
                                  <span>{(item.member?.name || 'M').charAt(0).toUpperCase()}</span>
                                )}
                              </div>

                              <div className="sobre-item-textos">
                                <strong>{item.member?.name}</strong>

                                {emEdicao ? (
                                  <div className="sobre-inline-edit">
                                    <input
                                      type="text"
                                      value={editCargo}
                                      onChange={(e) => setEditCargo(e.target.value)}
                                      placeholder="Cargo"
                                    />
                                    <input
                                      type="number"
                                      min={0}
                                      className="input-ordem-mini"
                                      value={editOrdemMembro}
                                      onChange={(e) => setEditOrdemMembro(e.target.value)}
                                      title="Ordem"
                                    />
                                  </div>
                                ) : (
                                  <span className="sobre-item-cargo">{item.cargo}</span>
                                )}
                              </div>
                            </div>

                            <div className="sobre-item-acoes">
                              {emEdicao ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre confirmar"
                                    onClick={() => handleSalvarEdicaoMembro(item.id)}
                                    title="Salvar"
                                  >
                                    <Check size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre cancelar"
                                    onClick={() => setEditandoMembroId(null)}
                                    title="Cancelar"
                                  >
                                    <X size={15} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre editar"
                                    onClick={() => iniciarEdicaoMembro(item)}
                                    title="Editar cargo ou ordem"
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre excluir"
                                    onClick={() => handleRemoverMembro(item)}
                                    title="Remover desta diretoria"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ABA 3: DOCUMENTOS OFICIAIS (ESTATUTO, REGIMENTO, ETC.)             */}
      {/* ================================================================== */}
      {abaAtiva === 'documentos' && (
        <div className="sobre-secao-empilhada">
          <form onSubmit={handleVincularDocumento} className="gestao-sobre-card">
            <h3 className="sobre-subcard-titulo">Anexar Documento Oficial na Página Sobre</h3>
            <p className="sobre-dica-bloco">
              Selecione um PDF já cadastrado na aba <strong>Documentos Públicos</strong> (ex: Estatuto, Regimento Interno). Para subir um PDF novo, publique-o primeiro na gestão de documentos.
            </p>

            <div className="sobre-form-linha-doc">
              <div className="sobre-form-grupo">
                <label htmlFor="select-documento">Documento Público *</label>
                <select
                  id="select-documento"
                  value={novoDocId}
                  onChange={(e) => setNovoDocId(e.target.value)}
                  required
                >
                  <option value="">Selecione um documento...</option>
                  {todosDocumentos.map((doc) => {
                    const jaVinculado = idsDocsVinculados.has(doc.id);
                    return (
                      <option key={doc.id} value={doc.id} disabled={jaVinculado}>
                        [{doc.category}] {doc.title} {jaVinculado ? '(já anexado)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sobre-form-grupo">
                <label htmlFor="input-titulo-exibicao">Título de Exibição (Opcional)</label>
                <input
                  id="input-titulo-exibicao"
                  type="text"
                  placeholder="Ex: Estatuto Social Vigente"
                  value={novoTituloExibicao}
                  onChange={(e) => setNovoTituloExibicao(e.target.value)}
                />
              </div>

              <div className="sobre-form-grupo sobre-col-ordem">
                <label htmlFor="input-ordem-doc">Ordem</label>
                <input
                  id="input-ordem-doc"
                  type="number"
                  min={0}
                  value={novaOrdemDoc}
                  onChange={(e) => setNovaOrdemDoc(e.target.value)}
                />
              </div>
            </div>

            <div className="sobre-form-rodape">
              <button type="submit" className="btn-sobre-primario" disabled={vinculandoDoc}>
                <Plus size={17} />
                {vinculandoDoc ? 'Anexando...' : 'Anexar Documento'}
              </button>
            </div>
          </form>

          {/* Lista de Documentos Vinculados */}
          <div className="gestao-sobre-card">
            <div className="sobre-diretoria-bloco-header">
              <h4>Documentos Anexados Atualmente</h4>
              <span className="sobre-contador-pill">
                {documentosVinculados.length}{' '}
                {documentosVinculados.length === 1 ? 'documento' : 'documentos'}
              </span>
            </div>

            {documentosVinculados.length === 0 ? (
              <p className="sobre-lista-vazia">
                Nenhum documento oficial vinculado à página Sobre no momento.
              </p>
            ) : (
              <ul className="sobre-lista-itens">
                {documentosVinculados.map((vinculo) => {
                  const pdfUrl = resolverUrl(vinculo.document?.fileUrl);
                  const emEdicao = editandoDocId === vinculo.id;

                  return (
                    <li key={vinculo.id} className="sobre-item-linha">
                      <div className="sobre-item-principal">
                        <span className="sobre-ordem-tag" title="Ordem de exibição">
                          #{vinculo.ordem}
                        </span>

                        <div className="sobre-pdf-icone">
                          <FileText size={19} />
                        </div>

                        <div className="sobre-item-textos">
                          {emEdicao ? (
                            <div className="sobre-inline-edit">
                              <input
                                type="text"
                                value={editTituloDoc}
                                onChange={(e) => setEditTituloDoc(e.target.value)}
                                placeholder={vinculo.document?.title || 'Título de exibição'}
                              />
                              <input
                                type="number"
                                min={0}
                                className="input-ordem-mini"
                                value={editOrdemDoc}
                                onChange={(e) => setEditOrdemDoc(e.target.value)}
                                title="Ordem"
                              />
                            </div>
                          ) : (
                            <>
                              <strong>{vinculo.tituloExibicao || vinculo.document?.title}</strong>
                              <span className="sobre-item-cargo">
                                {vinculo.document?.category}
                                {vinculo.tituloExibicao && vinculo.document?.title
                                  ? ` • Original: ${vinculo.document.title}`
                                  : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="sobre-item-acoes">
                        {emEdicao ? (
                          <>
                            <button
                              type="button"
                              className="btn-icone-sobre confirmar"
                              onClick={() => handleSalvarEdicaoDoc(vinculo.id)}
                              title="Salvar"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icone-sobre cancelar"
                              onClick={() => setEditandoDocId(null)}
                              title="Cancelar"
                            >
                              <X size={15} />
                            </button>
                          </>
                        ) : (
                          <>
                            {pdfUrl && (
                              <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-icone-sobre visualizar"
                                title="Abrir PDF em nova aba"
                              >
                                <ExternalLink size={15} />
                              </a>
                            )}
                            <button
                              type="button"
                              className="btn-icone-sobre editar"
                              onClick={() => iniciarEdicaoDoc(vinculo)}
                              title="Editar título de exibição ou ordem"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icone-sobre excluir"
                              onClick={() => handleDesvincularDocumento(vinculo)}
                              title="Desvincular da página Sobre"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  FileText,
  Save,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  ExternalLink
} from 'lucide-react';
import './GestaoAbout.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DIRETORIAS = [
  { key: 'DIRETORIA_EXECUTIVA', label: 'Diretoria Executiva' },
  { key: 'DIRETORIA_TECNICA', label: 'Diretoria Técnica' },
  { key: 'CONSELHO_FISCAL', label: 'Conselho Fiscal' },
  { key: 'RELACOES_INSTITUCIONAIS', label: 'Diretoria de Relações Institucionais' },
];

const extrairArray = (json) => {
  if (Array.isArray(json)) return json;
  return json?.data || json?.members || json?.membros || json?.documents || [];
};

const resolverUrl = (caminho) => {
  if (!caminho || caminho === 'default.png') return null;
  if (caminho.startsWith('http')) return caminho;
  return `${apiURL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

export default function GestaoSobre() {
  const [abaAtiva, setAbaAtiva] = useState('textos');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ texto: '', tipo: '' });

  // 1. Estados dos Textos Institucionais
  const [gestaoAtual, setGestaoAtual] = useState('');
  const [ataOrigem, setAtaOrigem] = useState('');
  const [missao, setMissao] = useState('');
  const [visao, setVisao] = useState('');
  const [valores, setValores] = useState('');
  const [salvandoTextos, setSalvandoTextos] = useState(false);

  // 2. Estados das Diretorias e Lista de Membros
  const [diretoriasLista, setDiretoriasLista] = useState([]);
  const [todosMembros, setTodosMembros] = useState([]);
  const [novoDiretoria, setNovoDiretoria] = useState('DIRETORIA_EXECUTIVA');
  const [novoMemberId, setNovoMemberId] = useState('');
  const [novoCargo, setNovoCargo] = useState('');
  const [novaOrdemMembro, setNovaOrdemMembro] = useState('1');
  const [adicionandoMembro, setAdicionandoMembro] = useState(false);

  // Edição inline de integrante da diretoria
  const [editandoMembroId, setEditandoMembroId] = useState(null);
  const [editCargo, setEditCargo] = useState('');
  const [editOrdemMembro, setEditOrdemMembro] = useState('0');

  // 3. Estados dos Documentos Vinculados e Acervo Público
  const [documentosVinculados, setDocumentosVinculados] = useState([]);
  const [todosDocumentos, setTodosDocumentos] = useState([]);
  const [novoDocId, setNovoDocId] = useState('');
  const [novoTituloExibicao, setNovoTituloExibicao] = useState('');
  const [novaOrdemDoc, setNovaOrdemDoc] = useState('1');
  const [vinculandoDoc, setVinculandoDoc] = useState(false);

  // Edição inline de documento vinculado
  const [editandoDocId, setEditandoDocId] = useState(null);
  const [editTituloDoc, setEditTituloDoc] = useState('');
  const [editOrdemDoc, setEditOrdemDoc] = useState('0');

  const mostrarFeedback = (texto, tipo = 'sucesso') => {
    setFeedback({ texto, tipo });
    setTimeout(() => {
      setFeedback((atual) => (atual.texto === texto ? { texto: '', tipo: '' } : atual));
    }, 4500);
  };

  // Carrega dados da página Sobre + Membros + Documentos Públicos em paralelo
  useEffect(() => {
    let ativo = true;

    const carregarDados = async () => {
      try {
        const [resAbout, resMembers, resDocs] = await Promise.all([
          fetch(`${apiURL}/api/about`),
          fetch(`${apiURL}/api/auth/members`),
          fetch(`${apiURL}/api/docs`),
        ]);

        if (!ativo) return;

        if (resAbout.ok) {
          const dadosAbout = await resAbout.json();
          const sobre = dadosAbout.sobre || {};
          setGestaoAtual(sobre.gestaoAtual || '');
          setAtaOrigem(sobre.ataOrigem || '');
          setMissao(sobre.missao || '');
          setVisao(sobre.visao || '');
          setValores(sobre.valores || '');
          setDiretoriasLista(Array.isArray(dadosAbout.diretorias) ? dadosAbout.diretorias : []);
          setDocumentosVinculados(Array.isArray(dadosAbout.documentos) ? dadosAbout.documentos : []);
        }

        if (resMembers.ok) {
          const dadosMembers = await resMembers.json();
          const lista = extrairArray(dadosMembers).sort((a, b) =>
            (a.name || '').localeCompare(b.name || '', 'pt-BR')
          );
          setTodosMembros(lista);
        }

        if (resDocs.ok) {
          const dadosDocs = await resDocs.json();
          setTodosDocumentos(extrairArray(dadosDocs));
        }
      } catch (error) {
        if (ativo) {
          console.error('Erro ao carregar gestão da página Sobre:', error);
          setFeedback({ texto: 'Erro de conexão ao carregar os dados.', tipo: 'erro' });
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    };

    carregarDados();

    return () => {
      ativo = false;
    };
  }, []);

  // ==========================================================================
  // HANDLERS: ABA 1 - TEXTOS INSTITUCIONAIS
  // ==========================================================================
  const handleSalvarTextos = async (e) => {
    e.preventDefault();
    if (!ataOrigem.trim() || !missao.trim() || !visao.trim() || !valores.trim()) {
      mostrarFeedback('Preencha a Ata de Origem, Missão, Visão e Valores antes de salvar.', 'erro');
      return;
    }

    setSalvandoTextos(true);
    try {
      const response = await fetch(`${apiURL}/api/about`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          gestaoAtual,
          ataOrigem,
          missao,
          visao,
          valores,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        mostrarFeedback(dados.message || 'Textos institucionais salvos com sucesso!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Não foi possível salvar as alterações.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao salvar textos:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    } finally {
      setSalvandoTextos(false);
    }
  };

  // ==========================================================================
  // HANDLERS: ABA 2 - DIRETORIAS E CONSELHO
  // ==========================================================================
  const handleAdicionarMembro = async (e) => {
    e.preventDefault();
    if (!novoMemberId || !novoCargo.trim()) {
      mostrarFeedback('Selecione o membro e informe o cargo na diretoria.', 'erro');
      return;
    }

    setAdicionandoMembro(true);
    try {
      const response = await fetch(`${apiURL}/api/about/board`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          diretoria: novoDiretoria,
          memberId: Number(novoMemberId),
          cargo: novoCargo.trim(),
          ordem: Number(novaOrdemMembro) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDiretoriasLista((prev) =>
          [...prev, dados.integrante].sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setNovoMemberId('');
        setNovoCargo('');
        setNovaOrdemMembro(String((Number(novaOrdemMembro) || 0) + 1));
        mostrarFeedback('Integrante adicionado à diretoria!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao adicionar integrante.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao adicionar integrante:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    } finally {
      setAdicionandoMembro(false);
    }
  };

  const iniciarEdicaoMembro = (item) => {
    setEditandoMembroId(item.id);
    setEditCargo(item.cargo || '');
    setEditOrdemMembro(String(item.ordem ?? 0));
  };

  const handleSalvarEdicaoMembro = async (id) => {
    if (!editCargo.trim()) {
      mostrarFeedback('O cargo não pode ficar vazio.', 'erro');
      return;
    }

    try {
      const response = await fetch(`${apiURL}/api/about/board/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          cargo: editCargo.trim(),
          ordem: Number(editOrdemMembro) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDiretoriasLista((prev) =>
          prev
            .map((item) => (item.id === id ? dados.integrante : item))
            .sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setEditandoMembroId(null);
        mostrarFeedback('Integrante atualizado!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao atualizar integrante.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao editar integrante:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  const handleRemoverMembro = async (item) => {
    const confirmou = window.confirm(
      `Remover ${item.member?.name} do cargo "${item.cargo}"? (O cadastro do membro na Academia não será apagado.)`
    );
    if (!confirmou) return;

    try {
      const response = await fetch(`${apiURL}/api/about/board/${item.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        setDiretoriasLista((prev) => prev.filter((x) => x.id !== item.id));
        mostrarFeedback('Integrante removido da diretoria.', 'sucesso');
      } else {
        const dados = await response.json().catch(() => ({}));
        mostrarFeedback(dados.error || 'Erro ao remover integrante.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao remover integrante:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  // ==========================================================================
  // HANDLERS: ABA 3 - DOCUMENTOS OFICIAIS
  // ==========================================================================
  const idsDocsVinculados = new Set(documentosVinculados.map((v) => v.documentId));

  const handleVincularDocumento = async (e) => {
    e.preventDefault();
    if (!novoDocId) {
      mostrarFeedback('Selecione um documento público para anexar.', 'erro');
      return;
    }

    setVinculandoDoc(true);
    try {
      const response = await fetch(`${apiURL}/api/about/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          documentId: Number(novoDocId),
          tituloExibicao: novoTituloExibicao.trim() || null,
          ordem: Number(novaOrdemDoc) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDocumentosVinculados((prev) =>
          [...prev, dados.documentoVinculado].sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setNovoDocId('');
        setNovoTituloExibicao('');
        setNovaOrdemDoc(String((Number(novaOrdemDoc) || 0) + 1));
        mostrarFeedback('Documento vinculado à página Sobre!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao vincular documento.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao vincular documento:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    } finally {
      setVinculandoDoc(false);
    }
  };

  const iniciarEdicaoDoc = (vinculo) => {
    setEditandoDocId(vinculo.id);
    setEditTituloDoc(vinculo.tituloExibicao || '');
    setEditOrdemDoc(String(vinculo.ordem ?? 0));
  };

  const handleSalvarEdicaoDoc = async (id) => {
    try {
      const response = await fetch(`${apiURL}/api/about/documents/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          tituloExibicao: editTituloDoc.trim() || null,
          ordem: Number(editOrdemDoc) || 0,
        }),
      });

      const dados = await response.json().catch(() => ({}));
      if (response.ok) {
        setDocumentosVinculados((prev) =>
          prev
            .map((v) => (v.id === id ? dados.documentoVinculado : v))
            .sort((a, b) => a.ordem - b.ordem || a.id - b.id)
        );
        setEditandoDocId(null);
        mostrarFeedback('Documento atualizado!', 'sucesso');
      } else {
        mostrarFeedback(dados.error || 'Erro ao atualizar documento.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao editar vínculo do documento:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  const handleDesvincularDocumento = async (vinculo) => {
    const nomeDoc = vinculo.tituloExibicao || vinculo.document?.title;
    const confirmou = window.confirm(
      `Desvincular "${nomeDoc}" da página Sobre? O arquivo PDF continuará disponível em Documentos Públicos.`
    );
    if (!confirmou) return;

    try {
      const response = await fetch(`${apiURL}/api/about/documents/${vinculo.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        setDocumentosVinculados((prev) => prev.filter((v) => v.id !== vinculo.id));
        mostrarFeedback('Documento desvinculado da página Sobre.', 'sucesso');
      } else {
        const dados = await response.json().catch(() => ({}));
        mostrarFeedback(dados.error || 'Erro ao desvincular documento.', 'erro');
      }
    } catch (error) {
      console.error('Erro ao desvincular documento:', error);
      mostrarFeedback('Erro de conexão com o servidor.', 'erro');
    }
  };

  if (loading) {
    return (
      <section className="gestao-sobre-container">
        <div className="gestao-sobre-loading">Carregando configurações da página Sobre...</div>
      </section>
    );
  }

  return (
    <section className="gestao-sobre-container">
      {/* Cabeçalho */}
      <header className="gestao-sobre-header">
        <div>
          <h2 className="gestao-sobre-titulo">Gestão da Página &ldquo;Sobre a Academia&rdquo;</h2>
          <p className="gestao-sobre-subtitulo">
            Edite a ata de fundação, missão, visão, composição das diretorias e documentos oficiais em destaque.
          </p>
        </div>
      </header>

      {/* Feedback */}
      {feedback.texto && (
        <div className={`gestao-sobre-alerta ${feedback.tipo}`}>
          {feedback.texto}
        </div>
      )}

      {/* Abas de Navegação */}
      <div className="gestao-sobre-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'textos'}
          className={`sobre-tab-btn ${abaAtiva === 'textos' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('textos')}
        >
          <BookOpen size={17} />
          Textos Institucionais
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'diretorias'}
          className={`sobre-tab-btn ${abaAtiva === 'diretorias' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('diretorias')}
        >
          <Users size={17} />
          Diretorias e Conselho
          <span className="sobre-tab-badge">{diretoriasLista.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'documentos'}
          className={`sobre-tab-btn ${abaAtiva === 'documentos' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('documentos')}
        >
          <FileText size={17} />
          Documentos Oficiais
          <span className="sobre-tab-badge">{documentosVinculados.length}</span>
        </button>
      </div>

      {/* ================================================================== */}
      {/* ABA 1: TEXTOS INSTITUCIONAIS                                       */}
      {/* ================================================================== */}
      {abaAtiva === 'textos' && (
        <form onSubmit={handleSalvarTextos} className="gestao-sobre-card">
          <div className="sobre-form-grupo">
            <label htmlFor="gestaoAtual">Identificação da Gestão Atual (Opcional)</label>
            <input
              id="gestaoAtual"
              type="text"
              placeholder="Ex: Gestão 2026–2028"
              value={gestaoAtual}
              onChange={(e) => setGestaoAtual(e.target.value)}
            />
          </div>

          <div className="sobre-form-grupo">
            <label htmlFor="ataOrigem">Ata de Reunião / Texto de Origem da Academia *</label>
            <textarea
              id="ataOrigem"
              rows={10}
              placeholder="Cole ou digite aqui o texto histórico da ata de fundação da Academia Maranhense de Ciências..."
              value={ataOrigem}
              onChange={(e) => setAtaOrigem(e.target.value)}
              required
            />
            <small className="sobre-dica">
              Quebras de linha e parágrafos digitados aqui serão preservados na página pública.
            </small>
          </div>

          <div className="sobre-grid-duplo">
            <div className="sobre-form-grupo">
              <label htmlFor="missao">Missão *</label>
              <textarea
                id="missao"
                rows={5}
                placeholder="Descreva a missão institucional da AMC..."
                value={missao}
                onChange={(e) => setMissao(e.target.value)}
                required
              />
            </div>

            <div className="sobre-form-grupo">
              <label htmlFor="visao">Visão *</label>
              <textarea
                id="visao"
                rows={5}
                placeholder="Descreva a visão de futuro da AMC..."
                value={visao}
                onChange={(e) => setVisao(e.target.value)}
                required
              />
            </div>

            <div className="sobre-form-grupo">
              <label htmlFor="valores">Valores *</label>
              <textarea
                id="valores"
                rows={5}
                placeholder="Descreva os valores da AMC..."
                value={valores}
                onChange={(e) => setValores(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="sobre-form-rodape">
            <button type="submit" className="btn-sobre-primario" disabled={salvandoTextos}>
              <Save size={17} />
              {salvandoTextos ? 'Salvando...' : 'Salvar Textos Institucionais'}
            </button>
          </div>
        </form>
      )}

      {/* ================================================================== */}
      {/* ABA 2: DIRETORIAS E CONSELHO FISCAL                                */}
      {/* ================================================================== */}
      {abaAtiva === 'diretorias' && (
        <div className="sobre-secao-empilhada">
          {/* Formulário para adicionar novo integrante */}
          <form onSubmit={handleAdicionarMembro} className="gestao-sobre-card">
            <h3 className="sobre-subcard-titulo">Adicionar Integrante à Diretoria</h3>

            <div className="sobre-form-linha-board">
              <div className="sobre-form-grupo">
                <label htmlFor="select-diretoria">Órgão / Diretoria *</label>
                <select
                  id="select-diretoria"
                  value={novoDiretoria}
                  onChange={(e) => setNovoDiretoria(e.target.value)}
                >
                  {DIRETORIAS.map((dir) => (
                    <option key={dir.key} value={dir.key}>
                      {dir.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sobre-form-grupo">
                <label htmlFor="select-membro">Membro da Academia *</label>
                <select
                  id="select-membro"
                  value={novoMemberId}
                  onChange={(e) => setNovoMemberId(e.target.value)}
                  required
                >
                  <option value="">Selecione um membro...</option>
                  {todosMembros.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.cadeiraOcupacao ? `(${m.cadeiraOcupacao})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sobre-form-grupo">
                <label htmlFor="input-cargo-board">Cargo nesta Diretoria *</label>
                <input
                  id="input-cargo-board"
                  type="text"
                  placeholder="Ex: Presidente, 1º Secretário, Titular..."
                  value={novoCargo}
                  onChange={(e) => setNovoCargo(e.target.value)}
                  required
                />
              </div>

              <div className="sobre-form-grupo sobre-col-ordem">
                <label htmlFor="input-ordem-board">Ordem</label>
                <input
                  id="input-ordem-board"
                  type="number"
                  min={0}
                  value={novaOrdemMembro}
                  onChange={(e) => setNovaOrdemMembro(e.target.value)}
                />
              </div>
            </div>

            <div className="sobre-form-rodape">
              <button type="submit" className="btn-sobre-primario" disabled={adicionandoMembro}>
                <Plus size={17} />
                {adicionandoMembro ? 'Adicionando...' : 'Adicionar Integrante'}
              </button>
            </div>
          </form>

          {/* Listagem dos 4 Blocos de Diretoria */}
          <div className="sobre-diretorias-grid">
            {DIRETORIAS.map((dir) => {
              const integrantes = diretoriasLista.filter((item) => item.diretoria === dir.key);

              return (
                <div key={dir.key} className="gestao-sobre-card sobre-diretoria-bloco">
                  <div className="sobre-diretoria-bloco-header">
                    <h4>{dir.label}</h4>
                    <span className="sobre-contador-pill">
                      {integrantes.length} {integrantes.length === 1 ? 'membro' : 'membros'}
                    </span>
                  </div>

                  {integrantes.length === 0 ? (
                    <p className="sobre-lista-vazia">Nenhum integrante vinculado neste órgão.</p>
                  ) : (
                    <ul className="sobre-lista-itens">
                      {integrantes.map((item) => {
                        const avatar = resolverUrl(
                          item.member?.avatarUrl || item.member?.user?.avatarUrl
                        );
                        const emEdicao = editandoMembroId === item.id;

                        return (
                          <li key={item.id} className="sobre-item-linha">
                            <div className="sobre-item-principal">
                              <span className="sobre-ordem-tag" title="Ordem de exibição">
                                #{item.ordem}
                              </span>

                              <div className="sobre-mini-avatar">
                                {avatar ? (
                                  <img src={avatar} alt={item.member?.name} />
                                ) : (
                                  <span>{(item.member?.name || 'M').charAt(0).toUpperCase()}</span>
                                )}
                              </div>

                              <div className="sobre-item-textos">
                                <strong>{item.member?.name}</strong>

                                {emEdicao ? (
                                  <div className="sobre-inline-edit">
                                    <input
                                      type="text"
                                      value={editCargo}
                                      onChange={(e) => setEditCargo(e.target.value)}
                                      placeholder="Cargo"
                                    />
                                    <input
                                      type="number"
                                      min={0}
                                      className="input-ordem-mini"
                                      value={editOrdemMembro}
                                      onChange={(e) => setEditOrdemMembro(e.target.value)}
                                      title="Ordem"
                                    />
                                  </div>
                                ) : (
                                  <span className="sobre-item-cargo">{item.cargo}</span>
                                )}
                              </div>
                            </div>

                            <div className="sobre-item-acoes">
                              {emEdicao ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre confirmar"
                                    onClick={() => handleSalvarEdicaoMembro(item.id)}
                                    title="Salvar"
                                  >
                                    <Check size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre cancelar"
                                    onClick={() => setEditandoMembroId(null)}
                                    title="Cancelar"
                                  >
                                    <X size={15} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre editar"
                                    onClick={() => iniciarEdicaoMembro(item)}
                                    title="Editar cargo ou ordem"
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icone-sobre excluir"
                                    onClick={() => handleRemoverMembro(item)}
                                    title="Remover desta diretoria"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ABA 3: DOCUMENTOS OFICIAIS (ESTATUTO, REGIMENTO, ETC.)             */}
      {/* ================================================================== */}
      {abaAtiva === 'documentos' && (
        <div className="sobre-secao-empilhada">
          <form onSubmit={handleVincularDocumento} className="gestao-sobre-card">
            <h3 className="sobre-subcard-titulo">Anexar Documento Oficial na Página Sobre</h3>
            <p className="sobre-dica-bloco">
              Selecione um PDF já cadastrado na aba <strong>Documentos Públicos</strong> (ex: Estatuto, Regimento Interno). Para subir um PDF novo, publique-o primeiro na gestão de documentos.
            </p>

            <div className="sobre-form-linha-doc">
              <div className="sobre-form-grupo">
                <label htmlFor="select-documento">Documento Público *</label>
                <select
                  id="select-documento"
                  value={novoDocId}
                  onChange={(e) => setNovoDocId(e.target.value)}
                  required
                >
                  <option value="">Selecione um documento...</option>
                  {todosDocumentos.map((doc) => {
                    const jaVinculado = idsDocsVinculados.has(doc.id);
                    return (
                      <option key={doc.id} value={doc.id} disabled={jaVinculado}>
                        [{doc.category}] {doc.title} {jaVinculado ? '(já anexado)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sobre-form-grupo">
                <label htmlFor="input-titulo-exibicao">Título de Exibição (Opcional)</label>
                <input
                  id="input-titulo-exibicao"
                  type="text"
                  placeholder="Ex: Estatuto Social Vigente"
                  value={novoTituloExibicao}
                  onChange={(e) => setNovoTituloExibicao(e.target.value)}
                />
              </div>

              <div className="sobre-form-grupo sobre-col-ordem">
                <label htmlFor="input-ordem-doc">Ordem</label>
                <input
                  id="input-ordem-doc"
                  type="number"
                  min={0}
                  value={novaOrdemDoc}
                  onChange={(e) => setNovaOrdemDoc(e.target.value)}
                />
              </div>
            </div>

            <div className="sobre-form-rodape">
              <button type="submit" className="btn-sobre-primario" disabled={vinculandoDoc}>
                <Plus size={17} />
                {vinculandoDoc ? 'Anexando...' : 'Anexar Documento'}
              </button>
            </div>
          </form>

          {/* Lista de Documentos Vinculados */}
          <div className="gestao-sobre-card">
            <div className="sobre-diretoria-bloco-header">
              <h4>Documentos Anexados Atualmente</h4>
              <span className="sobre-contador-pill">
                {documentosVinculados.length}{' '}
                {documentosVinculados.length === 1 ? 'documento' : 'documentos'}
              </span>
            </div>

            {documentosVinculados.length === 0 ? (
              <p className="sobre-lista-vazia">
                Nenhum documento oficial vinculado à página Sobre no momento.
              </p>
            ) : (
              <ul className="sobre-lista-itens">
                {documentosVinculados.map((vinculo) => {
                  const pdfUrl = resolverUrl(vinculo.document?.fileUrl);
                  const emEdicao = editandoDocId === vinculo.id;

                  return (
                    <li key={vinculo.id} className="sobre-item-linha">
                      <div className="sobre-item-principal">
                        <span className="sobre-ordem-tag" title="Ordem de exibição">
                          #{vinculo.ordem}
                        </span>

                        <div className="sobre-pdf-icone">
                          <FileText size={19} />
                        </div>

                        <div className="sobre-item-textos">
                          {emEdicao ? (
                            <div className="sobre-inline-edit">
                              <input
                                type="text"
                                value={editTituloDoc}
                                onChange={(e) => setEditTituloDoc(e.target.value)}
                                placeholder={vinculo.document?.title || 'Título de exibição'}
                              />
                              <input
                                type="number"
                                min={0}
                                className="input-ordem-mini"
                                value={editOrdemDoc}
                                onChange={(e) => setEditOrdemDoc(e.target.value)}
                                title="Ordem"
                              />
                            </div>
                          ) : (
                            <>
                              <strong>{vinculo.tituloExibicao || vinculo.document?.title}</strong>
                              <span className="sobre-item-cargo">
                                {vinculo.document?.category}
                                {vinculo.tituloExibicao && vinculo.document?.title
                                  ? ` • Original: ${vinculo.document.title}`
                                  : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="sobre-item-acoes">
                        {emEdicao ? (
                          <>
                            <button
                              type="button"
                              className="btn-icone-sobre confirmar"
                              onClick={() => handleSalvarEdicaoDoc(vinculo.id)}
                              title="Salvar"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icone-sobre cancelar"
                              onClick={() => setEditandoDocId(null)}
                              title="Cancelar"
                            >
                              <X size={15} />
                            </button>
                          </>
                        ) : (
                          <>
                            {pdfUrl && (
                              <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-icone-sobre visualizar"
                                title="Abrir PDF em nova aba"
                              >
                                <ExternalLink size={15} />
                              </a>
                            )}
                            <button
                              type="button"
                              className="btn-icone-sobre editar"
                              onClick={() => iniciarEdicaoDoc(vinculo)}
                              title="Editar título de exibição ou ordem"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icone-sobre excluir"
                              onClick={() => handleDesvincularDocumento(vinculo)}
                              title="Desvincular da página Sobre"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}